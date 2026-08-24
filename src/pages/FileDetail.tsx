import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, fmtSize, EXT_META } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Download, Eye, MessageSquare, Send, Trash2 } from 'lucide-react'

export default function FileDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [file, setFile] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [preview, setPreview] = useState<any>(null)
  const [content, setContent] = useState('')
  const [error, setError] = useState('')

  const load = () => {
    api(`/files/${id}`).then(r => {
      setFile(r.file)
      setComments(r.comments)
    }).catch(e => setError(e.message))
    api(`/files/${id}/preview`).then(setPreview).catch(() => setPreview({ type: 'none' }))
  }
  useEffect(() => { load() }, [id])

  const download = () => {
    window.open(`/api/files/${id}/download`, '_blank')
    setTimeout(load, 800)
  }

  const submitComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return
    try {
      await api(`/files/${id}/comments`, { method: 'POST', body: { content } })
      setContent('')
      load()
    } catch (err: any) { setError(err.message) }
  }

  const delComment = async (cid: number) => {
    if (!confirm('确定删除该评论？')) return
    await api(`/comments/${cid}`, { method: 'DELETE' }).catch(() => {})
    load()
  }

  if (error) return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500">{error}</div>
  if (!file) return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-400">加载中…</div>

  const canPreview = preview?.type === 'html' || preview?.type === 'image'

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <Button variant="ghost" size="sm" className="mb-4 gap-2 text-slate-500" onClick={() => navigate(-1)}>
        <ArrowLeft className="w-4 h-4" /> 返回列表
      </Button>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-5">
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-sm font-bold shrink-0 ${EXT_META[file.ext]?.className || 'bg-slate-100 text-slate-600'}`}>
              {EXT_META[file.ext]?.label || file.ext.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-slate-900">{file.name}.{file.ext}</h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 mt-2">
                <Badge variant="secondary">{file.category_name}</Badge>
                <span>大小 {fmtSize(file.size)}</span>
                <span>上传 {file.created_at?.slice(0, 10)}</span>
                <span className="flex items-center gap-1"><Download className="w-3.5 h-3.5" />{file.downloads}</span>
              </div>
              <div className="mt-4 flex gap-3">
                <Button onClick={download} className="gap-2"><Download className="w-4 h-4" /> 下载文件</Button>
                {canPreview && (
                  <Button variant="outline" className="gap-2" onClick={() => document.getElementById('preview-area')?.scrollIntoView({ behavior: 'smooth' })}>
                    <Eye className="w-4 h-4" /> 在线预览
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {canPreview && (
        <Card className="border-0 shadow-sm mt-6" id="preview-area">
          <CardHeader className="pb-3"><CardTitle className="text-base">在线预览</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-lg border border-slate-200 max-h-[480px] overflow-auto p-6 bg-white">
              {preview.type === 'image'
                ? <img src={preview.src} alt={file.name} className="max-w-full" />
                : <div className="preview-html text-sm leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: preview.html }} />}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm mt-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" /> 用户评论 <span className="text-slate-400 font-normal">({comments.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitComment} className="flex gap-3 mb-6">
            <Textarea placeholder="说说这份资料的使用感受…" value={content} onChange={e => setContent(e.target.value)} rows={2} className="flex-1" />
            <Button type="submit" className="gap-2 self-end"><Send className="w-4 h-4" /> 发表</Button>
          </form>
          {comments.length === 0 && <div className="text-sm text-slate-400 py-4 text-center">还没有评论，来抢沙发～</div>}
          <div className="space-y-5">
            {comments.map(c => (
              <div key={c.id} className="flex gap-3">
                <Avatar className="w-9 h-9"><AvatarFallback className="bg-blue-100 text-primary text-xs">{(c.user_name || '用')[0]}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-800">{c.user_name || '匿名用户'}</span>
                    <span className="text-xs text-slate-400">{c.user_phone}</span>
                    <span className="text-xs text-slate-400 ml-auto">{c.created_at?.slice(0, 16)}</span>
                    {(user?.permissions?.super || user?.permissions?.manage_forum || c.user_id === user?.id) && (
                      <button onClick={() => delComment(c.id)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{c.content}</p>
                </div>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <p className="text-xs text-slate-400">评论请友善交流，管理员有权删除违规评论 · <Link to="/support" className="text-primary hover:underline">举报问题</Link></p>
        </CardContent>
      </Card>
    </div>
  )
}
