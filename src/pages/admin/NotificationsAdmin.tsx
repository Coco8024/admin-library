import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Megaphone, Trash2 } from 'lucide-react'

const TYPE_STYLE: Record<string, { label: string; className: string }> = {
  file: { label: '资料上新', className: 'bg-blue-100 text-blue-700' },
  product: { label: '产品上新', className: 'bg-amber-100 text-amber-700' },
  notice: { label: '公告', className: 'bg-slate-200 text-slate-700' },
}

export default function NotificationsAdmin() {
  const [list, setList] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState('notice')
  const [error, setError] = useState('')

  const load = () => { api('/notifications?limit=50').then(r => setList(r.notifications)).catch(() => {}) }
  useEffect(() => { load() }, [])

  const add = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    try {
      await api('/notifications', { method: 'POST', body: { title, content, type } })
      setTitle(''); setContent(''); load()
    } catch (err: any) { setError(err.message) }
  }

  const remove = async (n: any) => {
    if (!confirm(`确定删除推送「${n.title}」？`)) return
    await api(`/notifications/${n.id}`, { method: 'DELETE' }).catch(() => {})
    load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">推送公告</h1>
      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Megaphone className="w-4 h-4 text-primary" /> 发布推送</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={add} className="space-y-4 max-w-xl">
            <div className="flex gap-3 items-end">
              <div className="space-y-1.5 flex-1">
                <Label>标题 *</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} required placeholder="如：上新：员工手册模板" />
              </div>
              <div className="space-y-1.5">
                <Label>类型</Label>
                <select className="flex h-10 w-32 rounded-md border border-input bg-background px-3 text-sm" value={type} onChange={e => setType(e.target.value)}>
                  <option value="notice">公告</option>
                  <option value="file">资料上新</option>
                  <option value="product">产品上新</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>内容</Label>
              <Textarea rows={3} value={content} onChange={e => setContent(e.target.value)} placeholder="展示在首页「最新推送」板块" />
            </div>
            {error && <div className="text-sm text-red-600">{error}</div>}
            <Button type="submit">发布</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base">推送列表（{list.length}）</CardTitle></CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100">
            {list.map(n => (
              <div key={n.id} className="flex items-start gap-3 py-3">
                <Badge variant="outline" className={TYPE_STYLE[n.type]?.className}>{TYPE_STYLE[n.type]?.label}</Badge>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-800 text-sm">{n.title}</div>
                  <p className="text-xs text-slate-500 mt-1">{n.content}</p>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">{n.created_at?.slice(0, 16)}</span>
                <button onClick={() => remove(n)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            {list.length === 0 && <div className="py-8 text-center text-slate-400 text-sm">暂无推送</div>}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
