import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ShieldCheck, Plus, Pencil, Trash2 } from 'lucide-react'

const PERM_ITEMS = [
  { key: 'manage_whitelist', label: '白名单管理', desc: '录入/编辑用户及登录有效期' },
  { key: 'manage_files', label: '文件管理', desc: '上传、编辑、删除指定分类文件' },
  { key: 'manage_products', label: '产品管理', desc: '增删改产品信息' },
  { key: 'manage_notifications', label: '推送公告', desc: '发布上新/公告推送' },
  { key: 'manage_forum', label: '社区管理', desc: '删除违规帖子和评论' },
  { key: 'view_messages', label: '客服留言', desc: '查看并回复用户留言' },
]

interface Role { id: number; name: string; description: string; is_system: number; permissions: any; user_count: number }

export default function RolesAdmin() {
  const [roles, setRoles] = useState<Role[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [error, setError] = useState('')
  // dialog state
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Role | null>(null)
  const [dName, setDName] = useState('')
  const [dDesc, setDDesc] = useState('')
  const [perms, setPerms] = useState<Record<string, boolean>>({})
  const [allCats, setAllCats] = useState(true)
  const [cats, setCats] = useState<number[]>([])

  const load = () => { api('/roles').then(r => setRoles(r.roles)).catch(() => {}) }
  useEffect(() => { load(); api('/categories').then(r => setCategories(r.categories)).catch(() => {}) }, [])

  const openDialog = (role?: Role) => {
    setError('')
    setEditing(role || null)
    const p: Record<string, boolean> = {}
    for (const item of PERM_ITEMS) p[item.key] = !!(role?.permissions?.[item.key])
    setPerms(p)
    const fc = role?.permissions?.file_categories || []
    setAllCats(!role || fc.includes('all'))
    setCats(Array.isArray(fc) ? fc.filter((c: any) => c !== 'all') : [])
    setDName(role?.name || '')
    setDDesc(role?.description || '')
    setOpen(true)
  }

  const save = async () => {
    setError('')
    if (!dName.trim()) return setError('请填写角色名称')
    const permissions: any = {}
    for (const item of PERM_ITEMS) if (perms[item.key]) permissions[item.key] = true
    if (perms.manage_files) permissions.file_categories = allCats ? ['all'] : cats
    if (perms.manage_files && !allCats && cats.length === 0) return setError('请至少勾选一个可管理的分类')
    try {
      if (editing && !editing.is_system) {
        await api(`/roles/${editing.id}`, { method: 'PUT', body: { name: dName, description: dDesc, permissions } })
      } else {
        await api('/roles', { method: 'POST', body: { name: dName, description: dDesc, permissions } })
      }
      setOpen(false); load()
    } catch (err: any) { setError(err.message) }
  }

  const remove = async (r: Role) => {
    if (!confirm(`确定删除角色「${r.name}」？`)) return
    try { await api(`/roles/${r.id}`, { method: 'DELETE' }); load() } catch (err: any) { alert(err.message) }
  }

  const permSummary = (r: Role) => {
    const keys = Object.keys(r.permissions || {}).filter(k => k !== 'file_categories' && k !== 'super' && r.permissions[k])
    if (r.id === 1) return '全部权限'
    if (keys.length === 0) return '无后台权限'
    const labels = PERM_ITEMS.filter(i => keys.includes(i.key)).map(i => i.label)
    const fc = r.permissions.file_categories
    if (keys.includes('manage_files')) {
      labels[labels.indexOf('文件管理')] = fc?.includes?.('all') || fc === 'all' ? '文件管理(全部分类)' : `文件管理(${(fc || []).length}个分类)`
    }
    return labels.join('、')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">角色与权限</h1>
        <Button onClick={() => openDialog()} className="gap-2"><Plus className="w-4 h-4" /> 新增角色</Button>
      </div>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> 角色列表</CardTitle>
          <CardDescription>超级管理员为系统内置角色，拥有全部权限且不可修改；其余角色可自定义权限组合</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>角色</TableHead><TableHead>说明</TableHead><TableHead>权限</TableHead><TableHead>用户数</TableHead><TableHead className="text-right">操作</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {roles.map(r => (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{r.name}</span>
                      {r.is_system ? <Badge variant="secondary">系统内置</Badge> : <Badge variant="outline">自定义</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm max-w-64">{r.description || '-'}</TableCell>
                  <TableCell className="text-sm text-slate-600 max-w-72">{permSummary(r)}</TableCell>
                  <TableCell>{r.user_count}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" disabled={r.id === 1} onClick={() => openDialog(r)} title={r.id === 1 ? '超级管理员不可修改' : r.is_system ? '系统角色仅可改说明' : ''}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-500" disabled={!!r.is_system} onClick={() => remove(r)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `编辑角色：${editing.name}` : '新增自定义角色'}</DialogTitle>
            <DialogDescription>勾选该角色可使用的后台权限</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-auto">
            <div className="space-y-1.5">
              <Label>角色名称 *</Label>
              <Input value={dName} onChange={e => setDName(e.target.value)} disabled={!!editing?.is_system} placeholder="如：合同组管理员" />
            </div>
            <div className="space-y-1.5">
              <Label>角色说明</Label>
              <Input value={dDesc} onChange={e => setDDesc(e.target.value)} placeholder="选填" />
            </div>
            <div className="space-y-3 rounded-lg border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-700">权限分配</div>
              {PERM_ITEMS.map(item => (
                <div key={item.key} className="flex items-start gap-3">
                  <Checkbox id={`p-${item.key}`} checked={!!perms[item.key]}
                    onCheckedChange={v => setPerms(p => ({ ...p, [item.key]: !!v }))} className="mt-0.5" />
                  <label htmlFor={`p-${item.key}`} className="text-sm cursor-pointer">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="text-slate-400 ml-2 text-xs">{item.desc}</span>
                  </label>
                </div>
              ))}
              {perms.manage_files && (
                <div className="ml-7 rounded-md bg-slate-50 p-3 space-y-2">
                  <div className="text-xs font-semibold text-slate-600">可管理的文件分类</div>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={allCats} onCheckedChange={v => setAllCats(!!v)} />
                    全部分类
                  </label>
                  {!allCats && (
                    <div className="flex flex-wrap gap-3">
                      {categories.map(c => (
                        <label key={c.id} className="flex items-center gap-1.5 text-sm cursor-pointer">
                          <Checkbox checked={cats.includes(c.id)}
                            onCheckedChange={v => setCats(list => v ? [...list, c.id] : list.filter(x => x !== c.id))} />
                          {c.name}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            {error && <div className="text-sm text-red-600">{error}</div>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>取消</Button>
            <Button onClick={save}>{editing ? '保存' : '创建'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
