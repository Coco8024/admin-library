import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Headset, Reply } from 'lucide-react'

export default function MessagesAdmin() {
  const [messages, setMessages] = useState<any[]>([])
  const [replying, setReplying] = useState<number | null>(null)
  const [reply, setReply] = useState('')

  const load = () => { api('/support').then(r => setMessages(r.messages)).catch(() => {}) }
  useEffect(() => { load() }, [])

  const sendReply = async (id: number) => {
    if (!reply.trim()) return
    await api(`/support/${id}/reply`, { method: 'PUT', body: { reply } }).catch(() => {})
    setReplying(null); setReply(''); load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">客服留言</h1>
      <Card className="border-slate-200">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Headset className="w-4 h-4 text-primary" /> 留言列表（{messages.length}）</CardTitle></CardHeader>
        <CardContent>
          {messages.length === 0 && <div className="py-8 text-center text-slate-400 text-sm">暂无留言</div>}
          <div className="divide-y divide-slate-100">
            {messages.map(m => (
              <div key={m.id} className="py-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-slate-800 text-sm">{m.name || '匿名用户'}</span>
                  {m.contact && <span className="text-xs text-slate-400">{m.contact}</span>}
                  <Badge variant={m.status === 'replied' ? 'secondary' : 'default'}
                    className={m.status === 'replied' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}>
                    {m.status === 'replied' ? '已回复' : '待处理'}
                  </Badge>
                  <span className="text-xs text-slate-400 ml-auto">{m.created_at?.slice(0, 16)}</span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{m.content}</p>
                {m.reply && (
                  <div className="mt-2 rounded-md bg-green-50 border border-green-100 px-3 py-2 text-sm text-green-800">
                    <Reply className="w-3.5 h-3.5 inline mr-1" />{m.reply}
                  </div>
                )}
                {replying === m.id ? (
                  <div className="mt-3 flex gap-2">
                    <Textarea rows={2} className="flex-1" placeholder="回复内容（站内记录）" value={reply} onChange={e => setReply(e.target.value)} />
                    <div className="flex flex-col gap-2">
                      <Button size="sm" onClick={() => sendReply(m.id)}>发送</Button>
                      <Button size="sm" variant="outline" onClick={() => setReplying(null)}>取消</Button>
                    </div>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => { setReplying(m.id); setReply(m.reply || '') }}>
                    {m.status === 'replied' ? '修改回复' : '回复'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
