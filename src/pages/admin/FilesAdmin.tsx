import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api, fmtSize, EXT_META } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Upload, Trash2, Pencil, LoaderCircle } from 'lucide-react'

export default function FilesAdmin() {
  const { user } = useAuth()
  const perms = user?.permissions || {}
  const allowedCats: (string | number)[] = perms.file_categories || []
  const canCat = (id: number) => perms.super || allowedCats.includes('all') || allowedCats.includes(id)

  const [files, setFiles] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const [editing, setEditing] = useState<any>(null)
  const [eName, setEName] = useState('')
  const [eCat, setECat] = useState('')

  const load = () => {
    const q = new URLSearchParams()
    if (filter !== 'all') q.set('category', filter)
    if (search) q.set('search', search)
    api(`/files?${q}`).then(r => setFiles(r.files.filter((f: any) => canCat(f.category_id)))).catch(() => {})
  }
  useEffect(() => { load() }, [filter])
  useEffect(() => { api('/categories').then(r => setCategories(r.categories)).catch(() => {}) }, [user])

  const upload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setBusy(true); setError(''); setMsg('')
    try {
      await api('/files/upload', { method: 'POST', body: fd })
      setMsg('上传成功')
      formRef.current?.reset()
      load()
      api('/categories').then(r => setCategories(r.categories))
    } catch (err: any) { setError(err.message) } finally { setBusy(false) }
  }

  const saveEdit = async () => {
    try {
      await api(`/files/${editing.id}`, { method: 'PUT', body: { name: eName, category_id: Number(eCat) } })
      setEditing(null); load()
    } catch (err: any) { alert(err.message) }
  }

  const remove = async (f: any) => {
    if (!confirm(`确定删除文件「${f.name}」？该操作不可恢复。`)) return
    try { await api(`/files/${f.id}`, { method: 'DELETE' }); load() } catch (err: any) { alert(err.message) }
  }

  const myCategories = categories.filter(c => canCat(c.id))

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">文件管理</h1>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Upload className="w-4 h-4 text-primary" /> 上传文件</CardTitle>
        </CardHeader>
        <CardContent>
          <form ref={formRef} onSubmit={upload} className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5">
              <Label>选择文件 *</Label>
              <Input type="file" name="file" required className="w-72"
                accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,.txt,.zip,.rar,.png,.jpg,.jpeg" />
            </div>
            <div className="space-y-1.5">
              <Label>显示名称</Label>
              <Input name="name" placeholder="留空则使用原文件名" className="w-56" />
            </div>
            <div className="space-y-1.5">
              <Label>所属分类 *</Label>
              <select name="category_id" required className="flex h-10 w-44 rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">请选择</option>
                {myCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Button type="submit" disabled={busy}>{busy && <LoaderCircle className="w-4 h-4 animate-spin" />} 上传</Button>
          </form>
          {!perms.super && !allowedCats.includes('all') && (
            <div className="mt-3 text-xs text-amber-600">您只能管理以下分类的文件：{myCategories.map(c => c.name).join('、') || '（无）'}</div>
          )}
          {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
          {msg && <div className="mt-3 text-sm text-green-600">{msg}</div>}
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-base">文件列表（{files.length}）</CardTitle>
          <div className="flex gap-2">
            <Input placeholder="按名称搜索" className="w-52" value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && load()} />
            <Button variant="outline" onClick={load}>搜索</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap mb-4">
            <button onClick={() => setFilter('all')} className={`px-3 py-1 rounded-full text-xs font-medium border ${filter === 'all' ? 'bg-primary text-white border-primary' : 'bg-white border-slate-200'}`}>全部</button>
            {myCategories.map(c => (
              <button key={c.id} onClick={() => setFilter(String(c.id))}
                className={`px-3 py-1 rounded-full text-xs font-medium border ${filter === String(c.id) ? 'bg-primary text-white border-primary' : 'bg-white border-slate-200'}`}>{c.name}</button>
            ))}
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>文件</TableHead><TableHead>分类</TableHead><TableHead>大小</TableHead>
                <TableHead>下载</TableHead><TableHead>上传时间</TableHead><TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map(f => (
                <TableRow key={f.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${EXT_META[f.ext]?.className || 'bg-slate-100 text-slate-600'}`}>
                        {EXT_META[f.ext]?.label || f.ext.toUpperCase()}
                      </span>
                      <span className="font-medium text-slate-800">{f.name}</span>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{f.category_name}</Badge></TableCell>
                  <TableCell className="text-slate-500 text-xs">{fmtSize(f.size)}</TableCell>
                  <TableCell>{f.downloads}</TableCell>
                  <TableCell className="text-slate-500 text-xs">{f.created_at?.slice(0, 16)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(f); setEName(f.name); setECat(String(f.category_id)) }}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-500" onClick={() => remove(f)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {files.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-slate-400 py-8">暂无文件</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>编辑文件信息</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>显示名称</Label>
              <Input value={eName} onChange={e => setEName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>所属分类</Label>
              <Select value={eCat} onValueChange={setECat}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{myCategories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>取消</Button>
            <Button onClick={saveEdit}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
