import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Trash2, ExternalLink } from 'lucide-react'

export default function ForumAdmin() {
  const [posts, setPosts] = useState<any[]>([])
  const [search, setSearch] = useState('')

  const load = (q = '') => {
    api(`/posts${q ? `?search=${encodeURIComponent(q)}` : ''}`).then(r => setPosts(r.posts)).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const remove = async (p: any) => {
    if (!confirm(`确定删除帖子「${p.title}」？`)) return
    await api(`/posts/${p.id}`, { method: 'DELETE' }).catch(() => {})
    load(search)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">社区管理</h1>
      <Card className="border-slate-200">
        <CardHeader className="flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-base">帖子列表（{posts.length}）</CardTitle>
          <div className="flex gap-2">
            <input className="flex h-10 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="搜索帖子" value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && load(search)} />
            <Button variant="outline" onClick={() => load(search)}>搜索</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>标题</TableHead><TableHead>标签</TableHead><TableHead>作者</TableHead><TableHead>回复</TableHead><TableHead>浏览</TableHead><TableHead>发布时间</TableHead><TableHead className="text-right">操作</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {posts.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium max-w-72 truncate">
                    <Link to={`/forum/${p.id}`} className="hover:text-primary">{p.title}</Link>
                  </TableCell>
                  <TableCell><Badge variant="outline">{p.tag}</Badge></TableCell>
                  <TableCell className="text-sm">{p.user_name || '匿名'}</TableCell>
                  <TableCell>{p.reply_count}</TableCell>
                  <TableCell>{p.views}</TableCell>
                  <TableCell className="text-xs text-slate-500">{p.created_at?.slice(0, 16)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Link to={`/forum/${p.id}`}><Button size="sm" variant="ghost"><ExternalLink className="w-4 h-4" /></Button></Link>
                      <Button size="sm" variant="ghost" className="text-red-500" onClick={() => remove(p)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {posts.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-400 py-8">暂无帖子</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
