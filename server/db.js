import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = path.join(__dirname, '..', 'data')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const db = new Database(path.join(DATA_DIR, 'xzlibrary.db'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  is_system INTEGER DEFAULT 0,
  permissions TEXT DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT DEFAULT '',
  role_id INTEGER NOT NULL DEFAULT 3,
  expire_at TEXT,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  stored_name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  ext TEXT NOT NULL,
  size INTEGER DEFAULT 0,
  uploaded_by INTEGER,
  downloads INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tag TEXT DEFAULT '综合',
  views INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price TEXT DEFAULT '',
  link TEXT DEFAULT '',
  emoji TEXT DEFAULT '📦',
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  type TEXT DEFAULT 'notice',
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  name TEXT DEFAULT '',
  contact TEXT DEFAULT '',
  content TEXT NOT NULL,
  reply TEXT DEFAULT '',
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT DEFAULT ''
);
`)

// ---------- 站点设置（后台可配置，全部运营信息不落代码） ----------
export const DEFAULT_SETTINGS = {
  site_name: '行政资料库',
  site_tagline: '行政人的专业资料社群',
  service_wechat: 'xzservice666',
  service_email: 'service@xzlibrary.com',
  service_hours: '工作日 9:00 - 18:00',
  hero_badge: '付费会员制资料社群',
  hero_title: '行政人的\n一站式资料宝库',
  hero_subtitle: '制度模板、合同范本、办公表格、流程 SOP、培训课件持续上新。加入社群，与数千行政人一起交流成长。',
  hero_stats: '📄 制度模板 500+\n📑 合同范本 300+\n📊 办公表格 200+\n🎓 培训课件 100+',
  footer_about: '面向行政人员的付费资料社群，制度模板、合同范本、办公表格持续上新，陪伴每一位行政人成长。',
  footer_copyright: '© 2026 行政资料库 · 会员制资料社群',
}

export function getSettings() {
  const rows = db.prepare('SELECT key, value FROM site_settings').all()
  const merged = { ...DEFAULT_SETTINGS }
  for (const r of rows) {
    if (r.value !== '' && r.value != null) merged[r.key] = r.value
  }
  return merged
}

export function setSettings(obj) {
  const upsert = db.prepare('INSERT INTO site_settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
  const tx = db.transaction((entries) => {
    for (const [k, v] of entries) upsert.run(k, String(v ?? ''))
  })
  tx(Object.entries(obj))
}

// 轻量迁移：notifications 增加 ref_id（关联文件/产品 id），旧库自动补列
try { db.exec(`ALTER TABLE notifications ADD COLUMN ref_id INTEGER`) } catch {}

export function getPermissions(user) {
  if (!user) return {}
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(user.role_id)
  let perms = {}
  try { perms = JSON.parse(role?.permissions || '{}') } catch { perms = {} }
  if (role?.id === 1) {
    return { super: true, manage_whitelist: true, manage_roles: true, manage_files: true, file_categories: ['all'], manage_products: true, manage_notifications: true, manage_forum: true, view_messages: true }
  }
  return perms
}

export function isExpired(user) {
  if (!user?.expire_at) return false
  return new Date(user.expire_at.replace(' ', 'T')) < new Date()
}

export function canManageFile(user, categoryId) {
  const p = getPermissions(user)
  if (p.super) return true
  if (!p.manage_files) return false
  const cats = p.file_categories || []
  return cats.includes('all') || cats.includes(categoryId)
}

export function isAdminUser(user) {
  const p = getPermissions(user)
  return !!(p.super || p.manage_whitelist || p.manage_roles || p.manage_files || p.manage_products || p.manage_notifications || p.manage_forum || p.view_messages)
}

// ---------- seed ----------
function seed() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM roles').get().c
  if (count > 0) return

  const hash = (pw) => bcrypt.hashSync(pw, 10)
  db.prepare(`INSERT INTO roles (id,name,description,is_system,permissions) VALUES
    (1,'超级管理员','拥有后台全部管理与编辑权限，可自定义角色并分配权限',1,'{"super":true}'),
    (2,'管理员','管理指定类别的文件',1,'{"manage_files":true,"file_categories":["all"]}'),
    (3,'普通用户','可阅读、下载文件并参与社区，不可上传或管理文件',1,'{}')`).run()

  const insUser = db.prepare('INSERT INTO users (phone,password_hash,name,role_id,expire_at,status) VALUES (?,?,?,?,?,?)')
  insUser.run('13800000001', hash('0001'), '超级管理员', 1, '2030-12-31 23:59', 'active')
  insUser.run('13800000002', hash('0002'), '资料管理员小张', 2, '2030-12-31 23:59', 'active')
  insUser.run('13800000003', hash('0003'), '行政小王', 3, '2026-12-31 23:59', 'active')
  insUser.run('13900001234', hash('1234'), '李同学', 3, '2026-08-20 23:59', 'active')

  const insCat = db.prepare('INSERT INTO categories (name,description,sort) VALUES (?,?,?)')
  insCat.run('制度模板', '公司规章制度、管理办法等参考模板', 1)
  insCat.run('合同范本', '劳动合同、租赁合同等常用合同模板', 2)
  insCat.run('办公表格', '考勤、报销、物品领用等日常表格', 3)
  insCat.run('流程SOP', '各类行政标准操作流程', 4)
  insCat.run('培训课件', '行政技能培训 PPT 课件', 5)

  // register seed files if they exist on disk (generated by scripts/make_seed_files.py)
  const seedFiles = [
    ['员工手册模板（完整版）.docx', 1, 'seed_employee_handbook.docx'],
    ['考勤管理制度模板.docx', 1, 'seed_attendance_policy.docx'],
    ['劳动合同范本（标准版）.docx', 2, 'seed_labor_contract.docx'],
    ['月度考勤统计表.xlsx', 3, 'seed_attendance_sheet.xlsx'],
    ['费用报销登记表.xlsx', 3, 'seed_expense_form.xlsx'],
    ['新员工入职培训课件.pptx', 5, 'seed_onboarding_training.pptx'],
    ['会议室预约管理SOP.docx', 4, 'seed_meeting_room_sop.docx'],
  ]
  const insFile = db.prepare('INSERT INTO files (name,category_id,stored_name,original_name,ext,size,uploaded_by,downloads) VALUES (?,?,?,?,?,?,?,?)')
  for (const [name, cat, stored] of seedFiles) {
    const fp = path.join(UPLOAD_DIR, stored)
    if (fs.existsSync(fp)) {
      insFile.run(name, cat, stored, stored, path.extname(stored).slice(1).toLowerCase(), fs.statSync(fp).size, 2, Math.floor(Math.random() * 50))
    }
  }

  const insPost = db.prepare('INSERT INTO posts (user_id,title,content,tag,views) VALUES (?,?,?,?,?)')
  insPost.run(3, '求一份最新的公章使用登记表模板', '公司最近要规范公章管理，哪位老师有现成的公章使用登记表？求分享，感谢！', '求助', 156)
  insPost.run(4, '分享：固定资产盘点全流程经验', '上周刚做完年度资产盘点，把流程和踩过的坑整理了一下：1. 提前一周发通知…', '分享', 302)
  insPost.run(2, '行政年度预算怎么做？三个关键点', '做行政预算时建议按固定费用、变动费用、突发费用三条线拆分，历史数据取近三年平均…', '交流', 89)

  const insReply = db.prepare('INSERT INTO replies (post_id,user_id,content) VALUES (?,?,?)')
  insReply.run(1, 2, '资料库「办公表格」分类里刚上传了一份，可以直接下载使用～')
  insReply.run(1, 3, '太感谢了，马上去看！')
  insReply.run(3, 4, '很实用，突发费用这条线我们之前老是漏，学到了')

  const insProd = db.prepare('INSERT INTO products (name,description,price,link,emoji) VALUES (?,?,?,?,?)')
  insProd.run('行政资料库·年度会员', '全站资料不限次下载 + 社区全部权限 + 每周上新推送', '¥199/年', 'https://example.com/member', '👑')
  insProd.run('HR 制度合集（500+文档）', '涵盖人事、行政、财务三大模块的制度模板合集 U 盘', '¥299', 'https://example.com/hr-pack', '📚')
  insProd.run('Excel 行政函数实战课', '20 节视频课，行政高频场景函数从入门到精通', '¥99', 'https://example.com/excel', '📊')
  insProd.run('企业行政外包咨询', '资深行政总监 1v1 咨询，搭建企业行政体系', '¥500/次', 'https://example.com/consult', '💼')

  const insNtf = db.prepare('INSERT INTO notifications (title,content,type) VALUES (?,?,?)')
  insNtf.run('上新：员工手册模板（完整版）', '涵盖入职、考勤、薪酬、离职全流程，Word 格式可直接编辑，已上传至「制度模板」分类。', 'file')
  insNtf.run('上新：Excel 行政函数实战课', '新课上线！前 50 名下单立减 30 元，点击产品板块了解详情。', 'product')
  insNtf.run('欢迎加入行政资料库', '本站为付费会员制社群，资料持续每周更新，有任何问题可在社区提问或联系客服。', 'notice')

  const insMsg = db.prepare('INSERT INTO messages (user_id,name,contact,content) VALUES (?,?,?,?)')
  insMsg.run(null, '刘女士', '微信 liu-admin', '想咨询年度会员是否可以开发票？')
}

seed()
export default db
