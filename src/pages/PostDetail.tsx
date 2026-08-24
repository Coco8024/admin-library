import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ArrowLeft, Eye, Send, Trash2, MessageSquareText } from 'lucide-react'

export default function PostDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [post, setPost] = useState<any>(null)
  const [replies, setReplies] = useState<any[]>([])
  const [content, setContent] = useState('')
  const [error, setError] = useState('')

  const load = () => {
    api(`/posts/${id}`).then(r => { setPost(r.post); setReplies(r.replies) }).catch(e => setError(e.message))
  }
  useEffect(() => { load() }, [id])

  const reply = async (e: FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return
    try {
      await api(`/posts/${id}/replies`, { method: 'POST', body: { content } })
      setContent('')
      load()
    } catch (err: any) { setError(err.message) }
  }

  const del = async () => {
    if (!confirm('确定删除该帖子？')) return
    await api(`/posts/${id}`, { method: 'DELETE' }).catch(() => {})
    navigate('/forum')
  }
  const delReply = async (rid: number) => {
    if (!confirm('确定删除该回复？')) return
    await api(`/replies/${rid}`, { method: 'DELETE' }).catch(() => {})
    load()
  }

  if (error) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-500">{error}</div>
  if (!post) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-400">加载中…</div>

  const canDelete = user?.permissions?.super || user?.permissions?.manage_forum || post.user_id === user?.id

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Button variant="ghost" size="sm" className="mb-4 gap-2 text-slate-500" onClick={() => navigate('/forum')}>
        <ArrowLeft className="w-4 h-4" /> 返回社区
      </Button>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <Badge>{post.tag}</Badge>
            <span className="text-xs text-slate-400 flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{post.views} 次浏览</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">{post.title}</h1>
          <div className="flex items-center gap-2 mt-3 text-sm text-slate-500">
            <Avatar className="w-7 h-7"><AvatarFallback className="bg-blue-100 text-primary text-xs">{(post.user_name || '匿')[0]}</AvatarFallback></Avatar>
            <span className="font-medium text-slate-700">{post.user_name || '匿名用户'}</span>
            <span className="text-xs text-slate-400">{post.created_at?.slice(0, 16)}</span>
            {canDelete && (
              <button onClick={del} className="ml-auto text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
            )}
          </div>
          <div className="mt-5 text-slate-700 leading-relaxed whitespace-pre-wrap text-[15px]">{post.content}</div>
        </CardContent>
      </Card>

      <div className="mt-6 mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <MessageSquareText className="w-4 h-4 text-primary" /> 全部回复（{replies.length}）
      </div>
      <div className="space-y-3">
        {replies.map((r, i) => (
          <Card key={r.id} className="border-slate-200">
            <CardContent className="p-4 flex gap-3">
              <Avatar className="w-8 h-8 shrink-0"><AvatarFallback className="bg-blue-100 text-primary text-xs">{(r.user_name || '匿')[0]}</AvatarFallback></Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-slate-700">{r.user_name || '匿名'}</span>
                  {r.user_id === post.user_id && <Badge variant="secondary" className="text-[10px]">楼主</Badge>}
                  <span className="text-xs text-slate-400">{i + 1}楼 · {r.created_at?.slice(0, 16)}</span>
                  {(user?.permissions?.super || user?.permissions?.manage_forum || r.user_id === user?.id) && (
                    <button onClick={() => delReply(r.id)} className="ml-auto text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed whitespace-pre-wrap">{r.content}</p>
              </div>
            </CardContent>
          </Card>
        ))}
        {replies.length === 0 && <div className="text-sm text-slate-400 text-center py-6">暂无回复，来发表你的看法～</div>}
      </div>

      <Card className="border-0 shadow-sm mt-6">
        <CardContent className="p-5">
          <form onSubmit={reply} className="flex gap-3">
            <Textarea placeholder="友善回复，理性交流…" rows={3} value={content} onChange={e => setContent(e.target.value)} className="flex-1" />
            <Button type="submit" className="gap-2 self-end"><Send className="w-4 h-4" /> 回复</Button>
          </form>
          {error && <div className="text-sm text-red-600 mt-2">{error}</div>}
        </CardContent>
      </Card>
    </div>
  )
}
