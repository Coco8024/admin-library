import express from 'express'
import multer from 'multer'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import db, { UPLOAD_DIR, getPermissions, isExpired, canManageFile, isAdminUser, getSettings, setSettings } from './db.js'
import { docxToHtml } from './docxPreview.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))

const DIST = path.join(__dirname, '..', 'dist')
const PORT = process.env.PORT || 3210

// ---------- auth helpers ----------
function parseCookies(req) {
  const out = {}
  const h = req.headers.cookie
  if (!h) return out
  for (const part of h.split(';')) {
    const idx = part.indexOf('=')
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim())
  }
  return out
}

function currentUser(req) {
  const token = parseCookies(req).xz_token
  if (!token) return null
  const sess = db.prepare("SELECT * FROM sessions WHERE token = ? AND expires_at > datetime('now','localtime')").get(token)
  if (!sess) return null
  return db.prepare('SELECT * FROM users WHERE id = ?').get(sess.user_id) || null
}

function requireAuth(req, res, next) {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: '请先登录' })
  if (user.status !== 'active') return res.status(403).json({ error: '账号已被停用，请联系管理员' })
  req.user = user
  next()
}

function requireActive(req, res, next) {
  if (isExpired(req.user)) return res.status(403).json({ error: '您的会员有效期已到期，请联系管理员续费' })
  next()
}

function requireAdmin(req, res, next) {
  if (!isAdminUser(req.user)) return res.status(403).json({ error: '无管理员权限' })
  next()
}

function requirePerm(key) {
  return (req, res, next) => {
    const p = getPermissions(req.user)
    if (!p.super && !p[key]) return res.status(403).json({ error: '无此操作权限' })
    next()
  }
}

function publicUser(user) {
  if (!user) return null
  const role = db.prepare('SELECT name FROM roles WHERE id = ?').get(user.role_id)
  return {
    id: user.id, phone: user.phone, name: user.name, role_id: user.role_id,
    role_name: role?.name || '未知', expire_at: user.expire_at, status: user.status,
    permissions: getPermissions(user), is_admin: isAdminUser(user), is_expired: isExpired(user)
  }
}

function setSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + 7 * 24 * 3600 * 1000)
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)').run(token, userId, expires.toISOString().slice(0, 19).replace('T', ' '))
  res.setHeader('Set-Cookie', `xz_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}`)
}

const api = express.Router()

// ---------- auth ----------
api.post('/auth/login', (req, res) => {
  const { phone, password } = req.body || {}
  if (!phone || !password) return res.status(400).json({ error: '请输入手机号和密码' })
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(String(phone).trim())
  if (!user) return res.status(401).json({ error: '该手机号不在白名单中，请联系管理员开通' })
  if (!bcrypt.compareSync(String(password), user.password_hash)) return res.status(401).json({ error: '密码错误（初始密码为手机号后四位）' })
  if (user.status !== 'active') return res.status(403).json({ error: '账号已被停用，请联系管理员' })
  if (isExpired(user)) return res.status(403).json({ error: '登录有效期已到期，请联系管理员续费' })
  setSession(res, user.id)
  res.json({ user: publicUser(user) })
})

api.post('/auth/logout', (req, res) => {
  const token = parseCookies(req).xz_token
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
  res.setHeader('Set-Cookie', 'xz_token=; Path=/; Max-Age=0')
  res.json({ ok: true })
})

api.get('/auth/me', (req, res) => {
  res.json({ user: publicUser(currentUser(req)) })
})

api.post('/auth/password', requireAuth, (req, res) => {
  const { old_password, new_password } = req.body || {}
  if (!bcrypt.compareSync(String(old_password || ''), req.user.password_hash)) return res.status(400).json({ error: '原密码错误' })
  if (!new_password || String(new_password).length < 4) return res.status(400).json({ error: '新密码至少 4 位' })
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(String(new_password), 10), req.user.id)
  res.json({ ok: true })
})

// ---------- categories ----------
api.get('/categories', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT c.*, (SELECT COUNT(*) FROM files f WHERE f.category_id = c.id) AS file_count FROM categories c ORDER BY c.sort, c.id').all()
  res.json({ categories: rows })
})
api.post('/categories', requireAuth, requirePerm('manage_files'), (req, res) => {
  const { name, description = '', sort = 0 } = req.body || {}
  if (!name) return res.status(400).json({ error: '请填写分类名称' })
  const r = db.prepare('INSERT INTO categories (name, description, sort) VALUES (?,?,?)').run(name, description, Number(sort) || 0)
  res.json({ id: r.lastInsertRowid })
})
api.put('/categories/:id', requireAuth, requirePerm('manage_files'), (req, res) => {
  const { name, description, sort } = req.body || {}
  db.prepare('UPDATE categories SET name = COALESCE(?, name), description = COALESCE(?, description), sort = COALESCE(?, sort) WHERE id = ?')
    .run(name ?? null, description ?? null, sort ?? null, req.params.id)
  res.json({ ok: true })
})
api.delete('/categories/:id', requireAuth, requirePerm('manage_roles'), (req, res) => {
  const c = db.prepare('SELECT COUNT(*) AS c FROM files WHERE category_id = ?').get(req.params.id).c
  if (c > 0) return res.status(400).json({ error: '该分类下仍有文件，请先移除文件' })
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ---------- files ----------
const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`)
  }
})
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.pdf', '.txt', '.zip', '.rar', '.png', '.jpg', '.jpeg']
    cb(null, ok.includes(path.extname(file.originalname).toLowerCase()))
  }
})

api.get('/files', requireAuth, requireActive, (req, res) => {
  const { search = '', category = '' } = req.query
  let sql = `SELECT f.*, c.name AS category_name, u.name AS uploader_name,
             (SELECT COUNT(*) FROM comments cm WHERE cm.file_id = f.id) AS comment_count
             FROM files f LEFT JOIN categories c ON c.id = f.category_id LEFT JOIN users u ON u.id = f.uploaded_by WHERE 1=1`
  const args = []
  if (search) { sql += ' AND f.name LIKE ?'; args.push(`%${search}%`) }
  if (category) { sql += ' AND f.category_id = ?'; args.push(Number(category)) }
  sql += ' ORDER BY f.created_at DESC, f.id DESC'
  res.json({ files: db.prepare(sql).all(...args) })
})

api.get('/files/latest', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT f.*, c.name AS category_name FROM files f LEFT JOIN categories c ON c.id = f.category_id ORDER BY f.id DESC LIMIT ?`).all(Number(req.query.limit) || 5)
  res.json({ files: rows })
})

api.get('/files/:id', requireAuth, requireActive, (req, res) => {
  const f = db.prepare(`SELECT f.*, c.name AS category_name, u.name AS uploader_name FROM files f
    LEFT JOIN categories c ON c.id = f.category_id LEFT JOIN users u ON u.id = f.uploaded_by WHERE f.id = ?`).get(req.params.id)
  if (!f) return res.status(404).json({ error: '文件不存在' })
  const comments = db.prepare(`SELECT cm.*, u.name AS user_name, u.phone AS user_phone FROM comments cm LEFT JOIN users u ON u.id = cm.user_id WHERE cm.file_id = ? ORDER BY cm.id DESC`).all(f.id)
  for (const c of comments) c.user_phone = c.user_phone ? c.user_phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : ''
  res.json({ file: f, comments })
})

api.get('/files/:id/download', requireAuth, requireActive, (req, res) => {
  const f = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id)
  if (!f) return res.status(404).json({ error: '文件不存在' })
  const fp = path.join(UPLOAD_DIR, f.stored_name)
  if (!fs.existsSync(fp)) return res.status(404).json({ error: '文件已丢失' })
  db.prepare('UPDATE files SET downloads = downloads + 1 WHERE id = ?').run(f.id)
  res.download(fp, `${f.name}.${f.ext}`)
})

api.get('/files/:id/preview', requireAuth, requireActive, async (req, res) => {
  const f = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id)
  if (!f) return res.status(404).json({ error: '文件不存在' })
  const fp = path.join(UPLOAD_DIR, f.stored_name)
  if (!fs.existsSync(fp)) return res.status(404).json({ error: '文件已丢失' })
  if (f.ext === 'docx' || f.ext === 'doc') {
    try {
      let html
      if (f.ext === 'docx') {
        // 自研渲染器：保留表格边框/合并单元格、文字高亮、字体颜色等富文本样式
        try { html = await docxToHtml(fp, fs) }
        catch { const mammoth = await import('mammoth'); html = (await mammoth.convertToHtml({ path: fp })).value }
      } else {
        // .doc（Word 97-2003 老格式）：优先 LibreOffice 转 docx 后走高保真渲染；兜底 textutil
        try {
          const { docToDocx, hasLibreOffice } = await import('./doc2docx.js')
          if (hasLibreOffice()) html = await docxToHtml(await docToDocx(fp), fs)
        } catch {
          const { execFile } = await import('child_process')
          const raw = await new Promise((resolve, reject) => {
            execFile('textutil', ['-convert', 'html', '-stdout', fp], { maxBuffer: 20 * 1024 * 1024 }, (err, stdout) => err ? reject(err) : resolve(stdout))
          })
          const style = raw.match(/<style[^>]*>([\s\S]*?)<\/style>/i)
          const body = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
          html = (style ? `<style>${style[1]}</style>` : '') + (body ? body[1] : raw)
        }
      }
      if (html && html.trim()) return res.json({ type: 'html', html })
      return res.json({ type: 'none' })
    } catch { return res.json({ type: 'none' }) }
  }
  if (f.ext === 'txt') {
    return res.json({ type: 'html', html: `<pre style="white-space:pre-wrap">${fs.readFileSync(fp, 'utf8').replace(/</g, '&lt;')}</pre>` })
  }
  if (['png', 'jpg', 'jpeg'].includes(f.ext)) {
    const b64 = fs.readFileSync(fp).toString('base64')
    return res.json({ type: 'image', src: `data:image/${f.ext === 'jpg' ? 'jpeg' : f.ext};base64,${b64}` })
  }
  res.json({ type: 'none' })
})

api.post('/files/upload', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || '上传失败' })
    const { name, category_id } = req.body || {}
    if (!req.file) return res.status(400).json({ error: '请选择文件（支持 Word/Excel/PPT/PDF/TXT/图片/压缩包）' })
    if (!category_id) { fs.unlinkSync(req.file.path); return res.status(400).json({ error: '请选择文件分类' }) }
    if (!canManageFile(req.user, Number(category_id))) { fs.unlinkSync(req.file.path); return res.status(403).json({ error: '您没有该分类的管理权限' }) }
    const displayName = (name && name.trim()) || req.file.originalname.replace(/\.[^.]+$/, '')
    // 修复部分浏览器/客户端上传时中文文件名被按 Latin-1 解码导致的乱码
    const fixEncoding = (s) => {
      if (!s || !/[\u0080-\u00ff]/.test(s)) return s
      try { const d = Buffer.from(s, 'latin1').toString('utf8'); if (!d.includes('\uFFFD')) return d } catch {}
      return s
    }
    const originalName = fixEncoding(req.file.originalname)
    const r = db.prepare('INSERT INTO files (name, category_id, stored_name, original_name, ext, size, uploaded_by) VALUES (?,?,?,?,?,?,?)')
      .run(displayName, Number(category_id), req.file.filename, originalName, path.extname(originalName).slice(1).toLowerCase() || path.extname(req.file.originalname).slice(1).toLowerCase(), req.file.size, req.user.id)
    // 自动推送：资料上新通知
    const cat = db.prepare('SELECT name FROM categories WHERE id = ?').get(Number(category_id))
    db.prepare('INSERT INTO notifications (title, content, type, ref_id) VALUES (?,?,?,?)')
      .run(`资料上新：${displayName}`, `新资料《${displayName}》已上传至「${cat?.name || '未分类'}」分类，可在线预览或下载。`, 'file', r.lastInsertRowid)
    res.json({ id: r.lastInsertRowid })
  })
})

api.put('/files/:id', requireAuth, (req, res) => {
  const f = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id)
  if (!f) return res.status(404).json({ error: '文件不存在' })
  const { name, category_id } = req.body || {}
  const newCat = category_id ? Number(category_id) : f.category_id
  if (!canManageFile(req.user, newCat) || !canManageFile(req.user, f.category_id)) return res.status(403).json({ error: '您没有该分类的管理权限' })
  db.prepare('UPDATE files SET name = COALESCE(?, name), category_id = ? WHERE id = ?').run(name ?? null, newCat, f.id)
  res.json({ ok: true })
})

api.delete('/files/:id', requireAuth, (req, res) => {
  const f = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id)
  if (!f) return res.status(404).json({ error: '文件不存在' })
  if (!canManageFile(req.user, f.category_id)) return res.status(403).json({ error: '您没有该分类的管理权限' })
  db.prepare('DELETE FROM comments WHERE file_id = ?').run(f.id)
  db.prepare('DELETE FROM files WHERE id = ?').run(f.id)
  db.prepare(`DELETE FROM notifications WHERE type = 'file' AND ref_id = ?`).run(f.id) // 联动删除对应上新推送
  try { fs.unlinkSync(path.join(UPLOAD_DIR, f.stored_name)) } catch {}
  res.json({ ok: true })
})

// ---------- comments ----------
api.post('/files/:id/comments', requireAuth, requireActive, (req, res) => {
  const content = (req.body?.content || '').trim()
  if (!content) return res.status(400).json({ error: '评论内容不能为空' })
  db.prepare('INSERT INTO comments (file_id, user_id, content) VALUES (?,?,?)').run(Number(req.params.id), req.user.id, content)
  res.json({ ok: true })
})
api.delete('/comments/:id', requireAuth, (req, res) => {
  const cm = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id)
  if (!cm) return res.status(404).json({ error: '评论不存在' })
  const p = getPermissions(req.user)
  if (!p.super && !p.manage_forum && cm.user_id !== req.user.id) return res.status(403).json({ error: '无权删除该评论' })
  db.prepare('DELETE FROM comments WHERE id = ?').run(cm.id)
  res.json({ ok: true })
})

// ---------- forum ----------
api.get('/posts', requireAuth, requireActive, (req, res) => {
  const { search = '' } = req.query
  let sql = `SELECT p.*, u.name AS user_name,
    (SELECT COUNT(*) FROM replies r WHERE r.post_id = p.id) AS reply_count
    FROM posts p LEFT JOIN users u ON u.id = p.user_id WHERE 1=1`
  const args = []
  if (search) { sql += ' AND (p.title LIKE ? OR p.content LIKE ?)'; args.push(`%${search}%`, `%${search}%`) }
  sql += ' ORDER BY p.id DESC'
  res.json({ posts: db.prepare(sql).all(...args) })
})

api.post('/posts', requireAuth, requireActive, (req, res) => {
  const { title, content, tag = '综合' } = req.body || {}
  if (!title?.trim() || !content?.trim()) return res.status(400).json({ error: '标题和内容不能为空' })
  const r = db.prepare('INSERT INTO posts (user_id, title, content, tag) VALUES (?,?,?,?)').run(req.user.id, title.trim(), content.trim(), tag)
  res.json({ id: r.lastInsertRowid })
})

api.get('/posts/:id', requireAuth, requireActive, (req, res) => {
  const p = db.prepare(`SELECT p.*, u.name AS user_name FROM posts p LEFT JOIN users u ON u.id = p.user_id WHERE p.id = ?`).get(req.params.id)
  if (!p) return res.status(404).json({ error: '帖子不存在' })
  db.prepare('UPDATE posts SET views = views + 1 WHERE id = ?').run(p.id)
  const replies = db.prepare(`SELECT r.*, u.name AS user_name FROM replies r LEFT JOIN users u ON u.id = r.user_id WHERE r.post_id = ? ORDER BY r.id`).all(p.id)
  res.json({ post: p, replies })
})

api.post('/posts/:id/replies', requireAuth, requireActive, (req, res) => {
  const content = (req.body?.content || '').trim()
  if (!content) return res.status(400).json({ error: '回复内容不能为空' })
  db.prepare('INSERT INTO replies (post_id, user_id, content) VALUES (?,?,?)').run(Number(req.params.id), req.user.id, content)
  res.json({ ok: true })
})

api.delete('/posts/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id)
  if (!p) return res.status(404).json({ error: '帖子不存在' })
  const perms = getPermissions(req.user)
  if (!perms.super && !perms.manage_forum && p.user_id !== req.user.id) return res.status(403).json({ error: '无权删除该帖子' })
  db.prepare('DELETE FROM replies WHERE post_id = ?').run(p.id)
  db.prepare('DELETE FROM posts WHERE id = ?').run(p.id)
  res.json({ ok: true })
})
api.delete('/replies/:id', requireAuth, (req, res) => {
  const r = db.prepare('SELECT * FROM replies WHERE id = ?').get(req.params.id)
  if (!r) return res.status(404).json({ error: '回复不存在' })
  const perms = getPermissions(req.user)
  if (!perms.super && !perms.manage_forum && r.user_id !== req.user.id) return res.status(403).json({ error: '无权删除该回复' })
  db.prepare('DELETE FROM replies WHERE id = ?').run(r.id)
  res.json({ ok: true })
})

// ---------- products ----------
api.get('/products', requireAuth, (req, res) => {
  res.json({ products: db.prepare('SELECT * FROM products ORDER BY id DESC').all() })
})
api.post('/products', requireAuth, requirePerm('manage_products'), (req, res) => {
  const { name, description = '', price = '', link = '', emoji = '📦' } = req.body || {}
  if (!name) return res.status(400).json({ error: '请填写产品名称' })
  const r = db.prepare('INSERT INTO products (name, description, price, link, emoji) VALUES (?,?,?,?,?)').run(name, description, price, link, emoji)
  // 自动推送：产品上新通知
  db.prepare('INSERT INTO notifications (title, content, type, ref_id) VALUES (?,?,?,?)')
    .run(`产品上新：${name}`, `新产品《${name}》已上架${price ? `，价格：${price}` : ''}，欢迎前往产品板块了解。`, 'product', r.lastInsertRowid)
  res.json({ ok: true })
})
api.put('/products/:id', requireAuth, requirePerm('manage_products'), (req, res) => {
  const { name, description, price, link, emoji } = req.body || {}
  db.prepare('UPDATE products SET name=COALESCE(?,name), description=COALESCE(?,description), price=COALESCE(?,price), link=COALESCE(?,link), emoji=COALESCE(?,emoji) WHERE id=?')
    .run(name ?? null, description ?? null, price ?? null, link ?? null, emoji ?? null, req.params.id)
  res.json({ ok: true })
})
api.delete('/products/:id', requireAuth, requirePerm('manage_products'), (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id)
  db.prepare(`DELETE FROM notifications WHERE type = 'product' AND ref_id = ?`).run(req.params.id) // 联动删除对应上新推送
  res.json({ ok: true })
})

// ---------- notifications ----------
api.get('/notifications', requireAuth, (req, res) => {
  res.json({ notifications: db.prepare('SELECT * FROM notifications ORDER BY id DESC LIMIT ?').all(Number(req.query.limit) || 10) })
})
api.post('/notifications', requireAuth, requirePerm('manage_notifications'), (req, res) => {
  const { title, content = '', type = 'notice' } = req.body || {}
  if (!title) return res.status(400).json({ error: '请填写标题' })
  db.prepare('INSERT INTO notifications (title, content, type) VALUES (?,?,?)').run(title, content, type)
  res.json({ ok: true })
})
api.delete('/notifications/:id', requireAuth, requirePerm('manage_notifications'), (req, res) => {
  db.prepare('DELETE FROM notifications WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ---------- site settings（站点设置：公开读取，超管保存） ----------
api.get('/settings', (req, res) => {
  res.json({ settings: getSettings() })
})
api.put('/settings', requireAuth, (req, res) => {
  const p = getPermissions(req.user)
  if (!p.super) return res.status(403).json({ error: '仅超级管理员可修改站点设置' })
  const body = req.body || {}
  if (typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length === 0) {
    return res.status(400).json({ error: '请填写要保存的设置项' })
  }
  setSettings(body)
  res.json({ ok: true, settings: getSettings() })
})

// ---------- support ----------
api.post('/support', (req, res) => {  const { name = '', contact = '', content } = req.body || {}
  if (!content?.trim()) return res.status(400).json({ error: '请填写留言内容' })
  const user = currentUser(req)
  db.prepare('INSERT INTO messages (user_id, name, contact, content) VALUES (?,?,?,?)').run(user?.id ?? null, name || user?.name || '', contact, content.trim())
  res.json({ ok: true })
})
api.get('/support', requireAuth, requirePerm('view_messages'), (req, res) => {
  res.json({ messages: db.prepare('SELECT * FROM messages ORDER BY id DESC').all() })
})
api.put('/support/:id/reply', requireAuth, requirePerm('view_messages'), (req, res) => {
  db.prepare("UPDATE messages SET reply = ?, status = 'replied' WHERE id = ?").run(req.body?.reply || '', req.params.id)
  res.json({ ok: true })
})

// ---------- admin: whitelist & users ----------
api.get('/admin/users', requireAuth, requirePerm('manage_whitelist'), (req, res) => {
  const { search = '' } = req.query
  let sql = `SELECT u.id, u.phone, u.name, u.role_id, u.expire_at, u.status, u.created_at, r.name AS role_name,
    r.is_system FROM users u LEFT JOIN roles r ON r.id = u.role_id WHERE 1=1`
  const args = []
  if (search) { sql += ' AND (u.phone LIKE ? OR u.name LIKE ?)'; args.push(`%${search}%`, `%${search}%`) }
  sql += ' ORDER BY u.id'
  const rows = db.prepare(sql).all(...args)
  for (const u of rows) u.expired = isExpired(u)
  res.json({ users: rows })
})

api.post('/admin/whitelist', requireAuth, requirePerm('manage_whitelist'), (req, res) => {
  const { phone, name = '', role_id = 3, expire_at = '' } = req.body || {}
  if (!/^1\d{10}$/.test(String(phone || ''))) return res.status(400).json({ error: '请输入正确的 11 位手机号' })
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(phone)) return res.status(400).json({ error: '该手机号已在白名单中' })
  const initial = String(phone).slice(-4) // 初始密码：手机后四位
  const r = db.prepare('INSERT INTO users (phone, password_hash, name, role_id, expire_at) VALUES (?,?,?,?,?)')
    .run(phone, bcrypt.hashSync(initial, 10), name, Number(role_id) || 3, expire_at || null)
  res.json({ id: r.lastInsertRowid, initial_password: initial })
})

api.put('/admin/users/:id', requireAuth, requirePerm('manage_whitelist'), (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id)
  if (!u) return res.status(404).json({ error: '用户不存在' })
  const { name, role_id, expire_at, status, reset_password } = req.body || {}
  if (reset_password) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(u.phone.slice(-4), 10), u.id)
  }
  db.prepare('UPDATE users SET name=COALESCE(?,name), role_id=COALESCE(?,role_id), expire_at=?, status=COALESCE(?,status) WHERE id=?')
    .run(name ?? null, role_id ?? null, expire_at === undefined ? u.expire_at : (expire_at || null), status ?? null, u.id)
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id)
  res.json({ ok: true })
})

api.delete('/admin/users/:id', requireAuth, requirePerm('manage_whitelist'), (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id)
  if (!u) return res.status(404).json({ error: '用户不存在' })
  if (u.id === req.user.id) return res.status(400).json({ error: '不能删除自己的账号' })
  if (u.role_id === 1) return res.status(400).json({ error: '不能删除超级管理员账号' })
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id)
  db.prepare('DELETE FROM users WHERE id = ?').run(u.id)
  res.json({ ok: true })
})

// ---------- admin: roles ----------
api.get('/roles', requireAuth, requireAdmin, (req, res) => {
  const roles = db.prepare('SELECT * FROM roles ORDER BY id').all().map(r => ({ ...r, permissions: JSON.parse(r.permissions || '{}'), user_count: db.prepare('SELECT COUNT(*) AS c FROM users WHERE role_id = ?').get(r.id).c }))
  res.json({ roles })
})
api.post('/roles', requireAuth, requirePerm('manage_roles'), (req, res) => {
  const { name, description = '', permissions = {} } = req.body || {}
  if (!name?.trim()) return res.status(400).json({ error: '请填写角色名称' })
  if (db.prepare('SELECT id FROM roles WHERE name = ?').get(name.trim())) return res.status(400).json({ error: '角色名称已存在' })
  const r = db.prepare('INSERT INTO roles (name, description, permissions) VALUES (?,?,?)').run(name.trim(), description, JSON.stringify(permissions))
  res.json({ id: r.lastInsertRowid })
})
api.put('/roles/:id', requireAuth, requirePerm('manage_roles'), (req, res) => {
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(req.params.id)
  if (!role) return res.status(404).json({ error: '角色不存在' })
  if (role.is_system && (req.body?.name || req.body?.permissions)) return res.status(400).json({ error: '系统内置角色的名称与权限不可修改' })
  const { name, description, permissions } = req.body || {}
  db.prepare('UPDATE roles SET name=COALESCE(?,name), description=COALESCE(?,description), permissions=? WHERE id=?')
    .run(name ?? null, description ?? null, JSON.stringify(permissions ?? JSON.parse(role.permissions)), role.id)
  res.json({ ok: true })
})
api.delete('/roles/:id', requireAuth, requirePerm('manage_roles'), (req, res) => {
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(req.params.id)
  if (!role) return res.status(404).json({ error: '角色不存在' })
  if (role.is_system) return res.status(400).json({ error: '系统内置角色不可删除' })
  const c = db.prepare('SELECT COUNT(*) AS c FROM users WHERE role_id = ?').get(role.id).c
  if (c > 0) return res.status(400).json({ error: '该角色下仍有用户，请先调整用户角色' })
  db.prepare('DELETE FROM roles WHERE id = ?').run(role.id)
  res.json({ ok: true })
})

// ---------- admin: stats ----------
api.get('/admin/stats', requireAuth, requireAdmin, (req, res) => {
  res.json({
    users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    files: db.prepare('SELECT COUNT(*) c FROM files').get().c,
    downloads: db.prepare('SELECT COALESCE(SUM(downloads),0) c FROM files').get().c,
    posts: db.prepare('SELECT COUNT(*) c FROM posts').get().c,
    products: db.prepare('SELECT COUNT(*) c FROM products').get().c,
    pending_messages: db.prepare("SELECT COUNT(*) c FROM messages WHERE status='pending'").get().c,
    recent_files: db.prepare('SELECT f.*, c.name AS category_name FROM files f LEFT JOIN categories c ON c.id=f.category_id ORDER BY f.id DESC LIMIT 5').all(),
  })
})

app.use('/api', api)
app.use('/api', (req, res) => res.status(404).json({ error: '接口不存在' }))

// static frontend
app.use(express.static(DIST))
app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(DIST, 'index.html')))

app.listen(PORT, () => console.log(`行政资料库 server running at http://localhost:${PORT}`))
