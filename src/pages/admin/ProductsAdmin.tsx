import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Package, Pencil, Trash2 } from 'lucide-react'

const EMOJIS = ['📦', '👑', '📚', '📊', '💼', '🎓', '🗂️', '✏️', '💡', '🛒']
const EMPTY = { name: '', description: '', price: '', link: '', emoji: '📦' }

export default function ProductsAdmin() {
  const [products, setProducts] = useState<any[]>([])
  const [form, setForm] = useState({ ...EMPTY })
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<any>(null)

  const load = () => { api('/products').then(r => setProducts(r.products)).catch(() => {}) }
  useEffect(() => { load() }, [])

  const add = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    try {
      await api('/products', { method: 'POST', body: form })
      setForm({ ...EMPTY }); load()
    } catch (err: any) { setError(err.message) }
  }

  const saveEdit = async () => {
    try {
      await api(`/products/${editing.id}`, { method: 'PUT', body: editing })
      setEditing(null); load()
    } catch (err: any) { alert(err.message) }
  }

  const remove = async (p: any) => {
    if (!confirm(`确定删除产品「${p.name}」？`)) return
    await api(`/products/${p.id}`, { method: 'DELETE' }).catch(() => {})
    load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">产品管理</h1>
      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Package className="w-4 h-4 text-primary" /> 新增产品</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={add} className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5">
              <Label>名称 *</Label>
              <Input className="w-52" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>价格</Label>
              <Input className="w-32" placeholder="¥199/年" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>链接</Label>
              <Input className="w-56" placeholder="https://…" value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>图标</Label>
              <select className="flex h-10 w-24 rounded-md border border-input bg-background px-3 text-sm" value={form.emoji}
                onChange={e => setForm({ ...form, emoji: e.target.value })}>
                {EMOJIS.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
            <div className="space-y-1.5 flex-1 min-w-56">
              <Label>简介</Label>
              <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <Button type="submit">添加</Button>
            {error && <div className="text-sm text-red-600 w-full">{error}</div>}
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base">产品列表（{products.length}）</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>产品</TableHead><TableHead>价格</TableHead><TableHead>链接</TableHead><TableHead className="text-right">操作</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {products.map(p => (
                <TableRow key={p.id}>
                  <TableCell><span className="mr-2">{p.emoji}</span><span className="font-medium">{p.name}</span>
                    <div className="text-xs text-slate-400 mt-0.5 max-w-96 truncate">{p.description}</div>
                  </TableCell>
                  <TableCell className="text-red-600 font-semibold whitespace-nowrap">{p.price}</TableCell>
                  <TableCell className="text-xs text-slate-500 max-w-48 truncate">{p.link || '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(p)}><Pencil className="w-4 h-4" /></Button>
                      <Button size="sm" variant="ghost" className="text-red-500" onClick={() => remove(p)}><Trash2 className="w-4 h-4" /></Button>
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
          <DialogHeader><DialogTitle>编辑产品</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-1.5"><Label>名称</Label>
                <Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>简介</Label>
                <Input value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>价格</Label>
                  <Input value={editing.price} onChange={e => setEditing({ ...editing, price: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>图标</Label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={editing.emoji}
                    onChange={e => setEditing({ ...editing, emoji: e.target.value })}>
                    {EMOJIS.map(e => <option key={e} value={e}>{e}</option>)}
                  </select></div>
              </div>
              <div className="space-y-1.5"><Label>链接</Label>
                <Input value={editing.link} onChange={e => setEditing({ ...editing, link: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>取消</Button>
            <Button onClick={saveEdit}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
