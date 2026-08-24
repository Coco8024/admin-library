import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tags, Trash2 } from 'lucide-react'

export default function CategoriesAdmin() {
  const { user } = useAuth()
  const [categories, setCategories] = useState<any[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const load = () => { api('/categories').then(r => setCategories(r.categories)).catch(() => {}) }
  useEffect(() => { load() }, [])

  const add = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    try {
      await api('/categories', { method: 'POST', body: { name, description, sort: categories.length + 1 } })
      setName(''); setDescription(''); load()
    } catch (err: any) { setError(err.message) }
  }

  const remove = async (c: any) => {
    if (!confirm(`确定删除分类「${c.name}」？`)) return
    try { await api(`/categories/${c.id}`, { method: 'DELETE' }); load() } catch (err: any) { alert(err.message) }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">分类管理</h1>

      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Tags className="w-4 h-4 text-primary" /> 新增分类</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={add} className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5">
              <Label>分类名称 *</Label>
              <Input className="w-48" value={name} onChange={e => setName(e.target.value)} required maxLength={20} />
            </div>
            <div className="space-y-1.5">
              <Label>分类说明</Label>
              <Input className="w-72" value={description} onChange={e => setDescription(e.target.value)} placeholder="选填" />
            </div>
            <Button type="submit">添加</Button>
            {error && <div className="text-sm text-red-600 w-full">{error}</div>}
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base">分类列表（{categories.length}）</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>排序</TableHead><TableHead>名称</TableHead><TableHead>说明</TableHead><TableHead>文件数</TableHead><TableHead className="text-right">操作</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {categories.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="text-slate-400">{c.sort}</TableCell>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-slate-500 text-sm">{c.description || '-'}</TableCell>
                  <TableCell><Badge variant="secondary">{c.file_count}</Badge></TableCell>
                  <TableCell className="text-right">
                    {user?.permissions?.super ? (
                      <Button size="sm" variant="ghost" className="text-red-500" disabled={c.file_count > 0}
                        title={c.file_count > 0 ? '分类下有文件，无法删除' : ''} onClick={() => remove(c)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    ) : <span className="text-xs text-slate-400">仅超管可删除</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
