import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, fmtSize, EXT_META } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Search, Download, MessageSquare, FileQuestion } from 'lucide-react'

export default function Library() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const category = params.get('category') || ''
  const [search, setSearch] = useState(params.get('search') || '')
  const [categories, setCategories] = useState<any[]>([])
  const [files, setFiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const q = new URLSearchParams()
    if (search) q.set('search', search)
    if (category) q.set('category', category)
    api(`/files?${q}`).then(r => setFiles(r.files)).catch(() => setFiles([])).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [category])
  useEffect(() => { api('/categories').then(r => setCategories(r.categories)).catch(() => {}) }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = new URLSearchParams()
    if (search) q.set('search', search)
    if (category) q.set('category', category)
    navigate(`/library?${q}`)
    setTimeout(load, 0)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">资料库</h1>
          <p className="text-sm text-slate-500 mt-0.5">支持 Word / Excel / PPT / PDF 等格式在线预览与下载</p>
        </div>
        <form onSubmit={submit} className="md:ml-auto flex gap-2 w-full md:w-96">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="按文件名称模糊搜索…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button type="submit">搜索</Button>
        </form>
      </div>

      <div className="flex gap-2 flex-wrap mb-5">
        <button onClick={() => { setSearch(''); setParams(search ? new URLSearchParams({ search }) : new URLSearchParams()) }}
          className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${!category ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:border-primary'}`}>
          全部
        </button>
        {categories.map(c => (
          <button key={c.id} onClick={() => setParams(new URLSearchParams(category ? { category: String(c.id), ...(search ? { search } : {}) } : { ...(search ? { search } : {}), category: String(c.id) }))}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${String(c.id) === category ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:border-primary'}`}>
            {c.name} <span className={String(c.id) === category ? 'text-blue-100' : 'text-slate-400'}>{c.file_count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">加载中…</div>
      ) : files.length === 0 ? (
        <Card className="border-dashed"><CardContent className="py-20 flex flex-col items-center gap-3 text-slate-400">
          <FileQuestion className="w-12 h-12" />
          <div>没有找到匹配的文件，换个关键词试试</div>
        </CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {files.map(f => (
            <Link key={f.id} to={`/library/${f.id}`}>
              <Card className="border-slate-200 hover:border-primary hover:shadow-md transition-all h-full group">
                <CardContent className="p-5 flex gap-4">
                  <div className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 font-bold ${EXT_META[f.ext]?.className || 'bg-slate-100 text-slate-600'}`}>
                    <span className="text-[11px] leading-none">{EXT_META[f.ext]?.label || f.ext.toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 group-hover:text-primary transition-colors truncate">{f.name}</div>
                    <div className="text-xs text-slate-400 mt-1">{f.category_name} · {fmtSize(f.size)} · {f.created_at?.slice(0, 10)}</div>
                    <div className="flex gap-3 mt-2.5 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Download className="w-3.5 h-3.5" />{f.downloads} 次下载</span>
                      <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" />{f.comment_count} 评论</span>
                    </div>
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
