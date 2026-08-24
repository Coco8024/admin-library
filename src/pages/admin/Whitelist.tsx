import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { UserPlus, Search, KeyRound, Trash2, Pencil } from 'lucide-react'

const DURATIONS = [
  { label: '1 个月', months: 1 }, { label: '3 个月', months: 3 },
  { label: '6 个月', months: 6 }, { label: '1 年', months: 12 },
  { label: '2 年', months: 24 }, { label: '永久', months: 0 },
]

function addMonths(months: number): string {
  const d = new Date()
  if (!months) return '2099-12-31 23:59'
  d.setMonth(d.getMonth() + months)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} 23:59`
}

export default function Whitelist() {
  const [users, setUsers] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  // form
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [roleId, setRoleId] = useState('3')
  const [duration, setDuration] = useState('12')
  // edit dialog
  const [editing, setEditing] = useState<any>(null)
  const [eName, setEName] = useState('')
  const [eRole, setERole] = useState('3')
  const [eExpire, setEExpire] = useState('')

  const load = (q = '') => {
    api(`/admin/users${q ? `?search=${encodeURIComponent(q)}` : ''}`).then(r => setUsers(r.users)).catch(() => {})
  }
  useEffect(() => { load(); api('/roles').then(r => setRoles(r.roles)).catch(() => {}) }, [])

  const add = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setOk('')
    try {
      const r = await api('/admin/whitelist', {
        method: 'POST',
        body: { phone, name, role_id: Number(roleId), expire_at: addMonths(Number(duration)) },
      })
      setOk(`已添加 ${phone}，初始密码：${r.initial_password}（手机号后四位）`)
      setPhone(''); setName('')
      load(search)
    } catch (err: any) { setError(err.message) }
  }

  const saveEdit = async () => {
    try {
      await api(`/admin/users/${editing.id}`, { method: 'PUT', body: { name: eName, role_id: Number(eRole), expire_at: eExpire || null } })
      setEditing(null)
      load(search)
    } catch (err: any) { alert(err.message) }
  }

  const resetPw = async (u: any) => {
    if (!confirm(`确定将 ${u.phone} 的密码重置为手机号后四位？`)) return
    await api(`/admin/users/${u.id}`, { method: 'PUT', body: { reset_password: true } })
    alert('密码已重置为手机号后四位')
  }

  const remove = async (u: any) => {
    if (!confirm(`确定从白名单中删除 ${u.phone}（${u.name || '未命名'}）？`)) return
    try {
      await api(`/admin/users/${u.id}`, { method: 'DELETE' })
      load(search)
    } catch (err: any) { alert(err.message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-slate-900">白名单管理</h1>
        <Badge variant="secondary">登录有效期由录入时设定</Badge>
      </div>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><UserPlus className="w-4 h-4 text-primary" /> 录入白名单</CardTitle>
          <CardDescription>录入后该手机号即可登录，初始密码为手机号后四位</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={add} className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5">
              <Label>手机号 *</Label>
              <Input className="w-44" placeholder="11 位手机号" maxLength={11} value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} required />
            </div>
            <div className="space-y-1.5">
              <Label>姓名 / 备注</Label>
              <Input className="w-36" placeholder="选填" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>角色</Label>
              <Select value={roleId} onValueChange={setRoleId}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {roles.map(r => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>登录有效期</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DURATIONS.map(d => <SelectItem key={d.months} value={String(d.months)}>{d.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">添加</Button>
          </form>
          {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
          {ok && <div className="mt-3 text-sm text-green-600">{ok}</div>}
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">白名单列表（{users.length}）</CardTitle>
          <form onSubmit={e => { e.preventDefault(); load(search) }} className="flex gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input className="pl-9 w-56" placeholder="搜索手机号 / 姓名" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Button type="submit" variant="outline">搜索</Button>
          </form>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>手机号</TableHead><TableHead>姓名</TableHead><TableHead>角色</TableHead>
                <TableHead>有效期至</TableHead><TableHead>状态</TableHead><TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono">{u.phone}</TableCell>
                  <TableCell>{u.name || '-'}</TableCell>
                  <TableCell><Badge variant={u.role_id === 1 ? 'default' : u.role_id === 2 ? 'secondary' : 'outline'}>{u.role_name}</Badge></TableCell>
                  <TableCell>{u.expire_at?.slice(0, 10) || '永久'}</TableCell>
                  <TableCell>
                    {u.status !== 'active' ? <Badge variant="destructive">已停用</Badge>
                      : u.expired ? <Badge className="bg-red-100 text-red-600">已到期</Badge>
                      : <Badge className="bg-green-100 text-green-600">生效中</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(u)}><Pencil className="w-4 h-4" /></Button>
                      <Button size="sm" variant="ghost" title="重置密码为手机后四位" onClick={() => resetPw(u)}><KeyRound className="w-4 h-4" /></Button>
                      <Button size="sm" variant="ghost" className="text-red-500" disabled={u.role_id === 1} onClick={() => remove(u)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑用户 {editing?.phone}</DialogTitle>
            <DialogDescription>修改后该用户的登录状态将失效，需重新登录</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>姓名 / 备注</Label>
              <Input value={eName} onChange={e => setEName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>角色</Label>
              <Select value={eRole} onValueChange={setERole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{roles.map(r => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>有效期至（格式 2026-12-31 23:59，留空为永久）</Label>
              <Input value={eExpire} onChange={e => setEExpire(e.target.value)} placeholder="YYYY-MM-DD HH:mm" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>取消</Button>
            <Button onClick={saveEdit}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {editing && (eName !== editing.name || true) && (
        <EditInit init={editing} onName={setEName} onRole={setERole} onExpire={setEExpire} />
      )}
    </div>
  )
}

function EditInit({ init, onName, onRole, onExpire }: { init: any; onName: any; onRole: any; onExpire: any }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (done) return
    setDone(true)
    onName(init.name || '')
    onRole(String(init.role_id))
    onExpire(init.expire_at || '')
  }, [init])
  return null
}
