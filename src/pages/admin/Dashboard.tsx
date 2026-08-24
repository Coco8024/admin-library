import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, EXT_META } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, FolderOpen, Download, MessageSquareText, Package, Headset } from 'lucide-react'

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null)
  useEffect(() => { api('/admin/stats').then(setStats).catch(() => {}) }, [])

  if (!stats) return <div className="text-slate-400 py-20 text-center">加载中…</div>

  const cards = [
    { label: '白名单用户', value: stats.users, icon: Users, color: 'bg-blue-50 text-primary', to: '/admin/whitelist' },
    { label: '资料文件', value: stats.files, icon: FolderOpen, color: 'bg-green-50 text-green-600', to: '/admin/files' },
    { label: '累计下载', value: stats.downloads, icon: Download, color: 'bg-amber-50 text-amber-600', to: '/admin/files' },
    { label: '社区帖子', value: stats.posts, icon: MessageSquareText, color: 'bg-purple-50 text-purple-600', to: '/admin/forum' },
    { label: '在售产品', value: stats.products, icon: Package, color: 'bg-red-50 text-red-600', to: '/admin/products' },
    { label: '待处理留言', value: stats.pending_messages, icon: Headset, color: 'bg-slate-100 text-slate-600', to: '/admin/messages' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">数据概览</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map(({ label, value, icon: Icon, color, to }) => (
          <Link key={label} to={to}>
            <Card className="border-slate-200 hover:border-primary hover:shadow-md transition-all">
              <CardContent className="p-5">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}><Icon className="w-5 h-5" /></div>
                <div className="text-2xl font-bold text-slate-900">{value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{label}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="border-slate-200">
        <CardHeader className="pb-3"><CardTitle className="text-base">最近上传的文件</CardTitle></CardHeader>
        <CardContent>
          {stats.recent_files?.length === 0 && <div className="text-sm text-slate-400">暂无文件</div>}
          <div className="divide-y divide-slate-100">
            {stats.recent_files?.map((f: any) => (
              <div key={f.id} className="flex items-center gap-3 py-2.5">
                <span className={`w-12 h-6 rounded text-[10px] font-bold flex items-center justify-center ${EXT_META[f.ext]?.className || 'bg-slate-100 text-slate-600'}`}>
                  {EXT_META[f.ext]?.label || f.ext.toUpperCase()}
                </span>
                <span className="text-sm text-slate-700 flex-1 truncate">{f.name}</span>
                <span className="text-xs text-slate-400">{f.category_name} · {f.created_at?.slice(0, 16)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
