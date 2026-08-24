import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useSettings'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FolderOpen, Home, MessageSquareText, Package, Headset, LogOut, UserRound, Settings, FileText } from 'lucide-react'

const navItems = [
  { to: '/', label: '首页', icon: Home },
  { to: '/library', label: '资料库', icon: FolderOpen },
  { to: '/forum', label: '交流社区', icon: MessageSquareText },
  { to: '/products', label: '产品服务', icon: Package },
  { to: '/support', label: '联系客服', icon: Headset },
]

export default function SiteLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { settings } = useSettings()

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-slate-900">{settings.site_name}</div>
              <div className="text-[11px] text-slate-500">{settings.site_tagline}</div>
            </div>
          </Link>
          <nav className="flex items-center gap-1 flex-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive ? 'bg-blue-50 text-primary' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </nav>
          {user ? (
            <div className="flex items-center gap-3 shrink-0">
              {user.is_admin && (
                <Button variant="outline" size="sm" onClick={() => navigate('/admin')} className="gap-1.5">
                  <Settings className="w-4 h-4" /> 管理后台
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 outline-none">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-blue-100 text-primary text-sm font-semibold">
                        {(user.name || user.phone).slice(0, 1)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium text-slate-700 hidden md:block">{user.name || user.phone}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <div className="text-sm font-semibold">{user.name || '用户'}</div>
                    <div className="text-xs text-slate-500 font-normal">{user.role_name} · {user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="gap-2">
                    <UserRound className="w-4 h-4" /> 个人中心
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={async () => { await logout(); navigate('/login') }} className="gap-2 text-red-600">
                    <LogOut className="w-4 h-4" /> 退出登录
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Button size="sm" onClick={() => navigate('/login')}>登录 / 开通</Button>
          )}
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-400 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="text-white font-bold mb-3">{settings.site_name}</div>
            <p className="leading-relaxed">{settings.footer_about}</p>
          </div>
          <div>
            <div className="text-white font-bold mb-3">快速导航</div>
            <div className="flex flex-col gap-2">
              {navItems.map(({ to, label }) => <Link key={to} to={to} className="hover:text-white transition-colors">{label}</Link>)}
            </div>
          </div>
          <div>
            <div className="text-white font-bold mb-3">联系我们</div>
            <p>客服微信：{settings.service_wechat}</p>
            <p>服务时间：{settings.service_hours}</p>
            <p className="mt-2 text-xs">{settings.footer_copyright}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
