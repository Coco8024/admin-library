import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function NewPost() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tag, setTag] = useState('综合')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const r = await api('/posts', { method: 'POST', body: { title, content, tag } })
      navigate(`/forum/${r.id}`)
    } catch (err: any) { setError(err.message) }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-slate-900 mb-6">发布新帖</h1>
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label>帖子标签</Label>
              <Select value={tag} onValueChange={setTag}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="综合">综合</SelectItem>
                  <SelectItem value="求助">求助</SelectItem>
                  <SelectItem value="分享">分享</SelectItem>
                  <SelectItem value="交流">交流</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">标题</Label>
              <Input id="title" placeholder="一句话说清你的问题或主题" value={title} onChange={e => setTitle(e.target.value)} required maxLength={80} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">正文</Label>
              <Textarea id="content" rows={10} placeholder="详细描述你的问题或经验分享…" value={content} onChange={e => setContent(e.target.value)} required />
            </div>
            {error && <div className="text-sm text-red-600">{error}</div>}
            <div className="flex gap-3">
              <Button type="submit">发布</Button>
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>取消</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
