import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Search, MessageSquareText, Eye, PenSquare } from 'lucide-react'

const TAG_STYLE: Record<string, string> = {
  求助: 'bg-red-50 text-red-600 border-red-200',
  分享: 'bg-green-50 text-green-600 border-green-200',
  交流: 'bg-blue-50 text-blue-600 border-blue-200',
  综合: 'bg-slate-100 text-slate-600 border-slate-200',
}

export default function Forum() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [search, setSearch] = useState(params.get('search') || '')
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = (q: string) => {
    setLoading(true)
    api(`/posts?${q ? `search=${encodeURIComponent(q)}` : ''}`)
      .then(r => setPosts(r.posts)).catch(() => setPosts([])).finally(() => setLoading(false))
  }
  useEffect(() => { load(params.get('search') || '') }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(search ? `/forum?search=${encodeURIComponent(search)}` : '/forum')
    load(search)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">交流社区</h1>
          <p className="text-sm text-slate-500 mt-0.5">提问、分享、互助——行政人的经验交流圈</p>
        </div>
        <form onSubmit={submit} className="md:ml-auto flex gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="搜索帖子…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button type="submit" variant="outline">搜索</Button>
        </form>
        <Button onClick={() => navigate('/forum/new')} className="gap-2"><PenSquare className="w-4 h-4" /> 发帖</Button>
      </div>

      {loading ? <div className="py-20 text-center text-slate-400">加载中…</div> : posts.length === 0 ? (
        <Card className="border-dashed"><CardContent className="py-16 text-center text-slate-400">还没有相关帖子</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {posts.map(p => (
            <Link key={p.id} to={`/forum/${p.id}`}>
              <Card className="border-slate-200 hover:border-primary hover:shadow-md transition-all">
                <CardContent className="p-5 flex items-center gap-4">
                  <Avatar className="w-11 h-11 hidden sm:flex">
                    <AvatarFallback className="bg-blue-100 text-primary">{(p.user_name || '匿')[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={TAG_STYLE[p.tag] || TAG_STYLE['综合']}>{p.tag}</Badge>
                      <span className="font-semibold text-slate-800 truncate hover:text-primary">{p.title}</span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1.5 line-clamp-1">{p.content}</p>
                    <div className="text-xs text-slate-400 mt-1.5 flex gap-3">
                      <span>{p.user_name || '匿名'}</span><span>{p.created_at?.slice(0, 16)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1 text-xs text-slate-400 shrink-0">
                    <span className="flex items-center gap-1"><MessageSquareText className="w-3.5 h-3.5" />{p.reply_count}</span>
                    <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{p.views}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
