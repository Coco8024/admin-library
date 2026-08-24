import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, fmtSize, EXT_META } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useSettings'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FolderOpen, Download, Megaphone, Package, ArrowRight, Sparkles, FileText } from 'lucide-react'

const NTF_STYLE: Record<string, { label: string; className: string }> = {
  file: { label: '资料上新', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  product: { label: '产品上新', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  notice: { label: '公告', className: 'bg-slate-100 text-slate-600 border-slate-200' },
}

const CAT_STYLES = [
  { bg: 'bg-blue-50', text: 'text-blue-600' },
  { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  { bg: 'bg-amber-50', text: 'text-amber-600' },
  { bg: 'bg-violet-50', text: 'text-violet-600' },
  { bg: 'bg-rose-50', text: 'text-rose-600' },
]

export default function Home() {
  const { user, loading } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<any[]>([])
  const [latestFiles, setLatestFiles] = useState<any[]>([])
  const [stats, setStats] = useState<any>({})

  useEffect(() => {
    if (!user) return
    const load = () => {
      api('/notifications?limit=15').then(r => setNotifications(r.notifications)).catch(() => {})
      api('/files/latest?limit=10').then(r => setLatestFiles(r.files)).catch(() => {})
      api('/categories').then(r => setStats(r.categories || [])).catch(() => {})
    }
    load()
    const timer = setInterval(load, 60000) // 推送自动化：定时刷新最新推送与上新
    return () => clearInterval(timer)
  }, [user])

  if (loading) return null
  if (!user) {
    return (
      <div className="bg-gradient-to-br from-blue-50 via-white to-blue-100">
        <div className="max-w-7xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Badge className="mb-4 gap-1"><Sparkles className="w-3 h-3" /> {settings.hero_badge}</Badge>
            <h1 className="text-4xl font-bold text-slate-900 leading-tight whitespace-pre-line">{settings.hero_title}</h1>
            <p className="mt-4 text-slate-600 leading-relaxed">{settings.hero_subtitle}</p>
            <div className="mt-8 flex gap-3">
              <Button size="lg" onClick={() => navigate('/login')}>立即登录</Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/products')}>了解会员权益</Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {settings.hero_stats.split('\n').map(t => t.trim()).filter(Boolean).map(t => (
              <Card key={t} className="border-0 shadow-lg shadow-blue-100/60"><CardContent className="p-6 text-center font-medium text-slate-700">{t}</CardContent></Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* 宣传横幅 */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white p-8 relative overflow-hidden">
        <FileText className="w-40 h-40 text-white/10 absolute -right-6 -top-8" />
        <div className="relative">
          <div className="text-lg font-semibold">{user.name || user.phone}，欢迎回来 👋</div>
          <p className="mt-1.5 text-blue-100 text-sm">
            会员有效期至 <span className="font-semibold text-white">{user.expire_at?.slice(0, 10) || '长期'}</span>
            {user.is_expired && <span className="ml-2 text-red-200">（已到期，请联系管理员续费）</span>}
          </p>
          <div className="mt-5 flex gap-3">
            <Button variant="secondary" onClick={() => navigate('/library')} className="gap-2">
              <FolderOpen className="w-4 h-4" /> 进入资料库
            </Button>
            <Button variant="outline" className="text-white border-white/40 hover:bg-white/10 bg-transparent hover:text-white" onClick={() => navigate('/forum')}>
              去社区交流 <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* 资料分类（核心模块，前置展示） */}
      <Card className="border-0 shadow-md shadow-blue-100/50">
        <CardHeader className="pb-3 flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2"><FolderOpen className="w-4 h-4 text-primary" /> 资料分类</CardTitle>
          <Link to="/library" className="text-sm text-primary hover:underline flex items-center gap-1">进入资料库 <ArrowRight className="w-3.5 h-3.5" /></Link>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {(stats as any[]).map?.((c, i) => (
              <Link key={c.id} to={`/library?category=${c.id}`} className="rounded-xl border border-slate-200 p-4 hover:border-primary hover:shadow-md hover:-translate-y-0.5 transition-all group">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${CAT_STYLES[i % CAT_STYLES.length].bg}`}>
                  <FolderOpen className={`w-5 h-5 ${CAT_STYLES[i % CAT_STYLES.length].text}`} />
                </div>
                <div className="font-medium text-slate-800 group-hover:text-primary truncate">{c.name}</div>
                <div className="text-xs text-slate-400 mt-1">{c.file_count} 份资料</div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* 消息推送（限高滚动） */}
        <Card className="lg:col-span-1 border-0 shadow-sm">
          <CardHeader className="pb-3 flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><Megaphone className="w-4 h-4 text-primary" /> 最新推送</CardTitle>
            <span className="text-xs text-slate-400">{notifications.length} 条</span>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 && <div className="text-sm text-slate-400">暂无推送</div>}
            <div className="max-h-[360px] overflow-y-auto pr-1 home-scroll">
              <div className="space-y-4">
              {notifications.map(n => {
              const target = n.type === 'file' && n.ref_id ? `/library/${n.ref_id}` : n.type === 'product' && n.ref_id ? '/products' : null
              const Wrapper: any = target ? Link : 'div'
              return (
                <Wrapper key={n.id} to={target} className="block border-b border-slate-100 pb-3 last:border-0 last:pb-0 group cursor-pointer">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className={NTF_STYLE[n.type]?.className || ''}>{NTF_STYLE[n.type]?.label || '通知'}</Badge>
                    <span className="text-xs text-slate-400">{n.created_at?.slice(0, 10)}</span>
                  </div>
                  <div className="font-medium text-slate-800 text-sm group-hover:text-primary transition-colors">{n.title}</div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{n.content}</p>
                </Wrapper>
              )
            })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 上新文件（限高滚动） */}
        <Card className="lg:col-span-2 border-0 shadow-sm">
          <CardHeader className="pb-3 flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-500" /> 最近上新</CardTitle>
            <Link to="/library" className="text-sm text-primary hover:underline flex items-center gap-1">全部资料 <ArrowRight className="w-3.5 h-3.5" /></Link>
          </CardHeader>
          <CardContent>
            {latestFiles.length === 0 && <div className="text-sm text-slate-400">暂无文件，等待管理员上传</div>}
            <div className="max-h-[360px] overflow-y-auto pr-1 home-scroll">
              <div className="divide-y divide-slate-100">
              {latestFiles.map(f => (
                <Link key={f.id} to={`/library/${f.id}`} className="flex items-center gap-3 py-3 group">
                  <span className={`w-12 h-7 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${EXT_META[f.ext]?.className || 'bg-slate-100 text-slate-600'}`}>
                    {EXT_META[f.ext]?.label || f.ext.toUpperCase()}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-slate-800 text-sm truncate group-hover:text-primary transition-colors">{f.name}</div>
                    <div className="text-xs text-slate-400">{f.category_name} · {fmtSize(f.size)}</div>
                  </div>
                  <span className="text-xs text-slate-400 flex items-center gap-1"><Download className="w-3.5 h-3.5" />{f.downloads}</span>
                </Link>
              ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 产品推荐 */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3 flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2"><Package className="w-4 h-4 text-amber-500" /> 精选产品</CardTitle>
          <Link to="/products" className="text-sm text-primary hover:underline flex items-center gap-1">更多产品 <ArrowRight className="w-3.5 h-3.5" /></Link>
        </CardHeader>
      </Card>
    </div>
  )
}
