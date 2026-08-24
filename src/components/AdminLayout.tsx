import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { LayoutDashboard, Users, FolderUp, Tags, ShieldCheck, MessagesSquare, Package, Megaphone, Headset, ArrowLeft, Settings } from 'lucide-react'

export default function AdminLayout() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const p = user?.permissions || {}

  const items = [
    { to: '/admin', label: '数据概览', icon: LayoutDashboard, show: true, end: true },
    { to: '/admin/whitelist', label: '白名单管理', icon: Users, show: p.manage_whitelist },
    { to: '/admin/files', label: '文件管理', icon: FolderUp, show: p.manage_files },
    { to: '/admin/categories', label: '分类管理', icon: Tags, show: p.manage_files },
    { to: '/admin/roles', label: '角色与权限', icon: ShieldCheck, show: p.manage_roles },
    { to: '/admin/forum', label: '社区管理', icon: MessagesSquare, show: p.manage_forum },
    { to: '/admin/products', label: '产品管理', icon: Package, show: p.manage_products },
    { to: '/admin/notifications', label: '推送公告', icon: Megaphone, show: p.manage_notifications },
    { to: '/admin/messages', label: '客服留言', icon: Headset, show: p.view_messages },
    { to: '/admin/settings', label: '站点设置', icon: Settings, show: p.super },
  ].filter(i => i.show)

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">加载中…</div>
  if (!user?.is_admin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
        <div className="text-5xl">🔒</div>
        <div className="text-lg font-semibold text-slate-700">无管理员权限</div>
        <Button variant="outline" onClick={() => navigate('/')}>返回首页</Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-56 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="h-16 flex items-center px-5 border-b border-slate-100">
          <div className="font-bold text-slate-900">管理后台</div>
        </div>
        <nav className="flex-1 py-3 px-3 flex flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-100">
          <Link to="/">
            <Button variant="ghost" size="sm" className="w-full gap-2 text-slate-500">
              <ArrowLeft className="w-4 h-4" /> 返回前台
            </Button>
          </Link>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
          <div className="text-sm text-slate-500">
            当前身份：<span className="font-semibold text-slate-800">{user.role_name}</span>
            <span className="mx-2 text-slate-300">|</span>
            {user.name} · {user.phone}
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/profile')}>个人中心</Button>
        </div>
        <div className="p-6">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
