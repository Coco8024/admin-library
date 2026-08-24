import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { SettingsProvider } from '@/hooks/useSettings'
import SiteLayout from '@/components/SiteLayout'
import AdminLayout from '@/components/AdminLayout'
import Login from '@/pages/Login'
import Home from '@/pages/Home'
import Library from '@/pages/Library'
import FileDetail from '@/pages/FileDetail'
import Forum from '@/pages/Forum'
import PostDetail from '@/pages/PostDetail'
import NewPost from '@/pages/NewPost'
import Products from '@/pages/Products'
import Support from '@/pages/Support'
import Profile from '@/pages/Profile'
import Dashboard from '@/pages/admin/Dashboard'
import Whitelist from '@/pages/admin/Whitelist'
import FilesAdmin from '@/pages/admin/FilesAdmin'
import CategoriesAdmin from '@/pages/admin/CategoriesAdmin'
import RolesAdmin from '@/pages/admin/RolesAdmin'
import ForumAdmin from '@/pages/admin/ForumAdmin'
import ProductsAdmin from '@/pages/admin/ProductsAdmin'
import NotificationsAdmin from '@/pages/admin/NotificationsAdmin'
import MessagesAdmin from '@/pages/admin/MessagesAdmin'
import SettingsAdmin from '@/pages/admin/SettingsAdmin'

function Guard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="min-h-[60vh] flex items-center justify-center text-slate-400">加载中…</div>
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/library" element={<Guard><Library /></Guard>} />
            <Route path="/library/:id" element={<Guard><FileDetail /></Guard>} />
            <Route path="/forum" element={<Guard><Forum /></Guard>} />
            <Route path="/forum/new" element={<Guard><NewPost /></Guard>} />
            <Route path="/forum/:id" element={<Guard><PostDetail /></Guard>} />
            <Route path="/products" element={<Products />} />
            <Route path="/support" element={<Support />} />
            <Route path="/profile" element={<Guard><Profile /></Guard>} />
          </Route>
          <Route path="/admin" element={<Guard><AdminLayout /></Guard>}>
            <Route index element={<Dashboard />} />
            <Route path="whitelist" element={<Whitelist />} />
            <Route path="files" element={<FilesAdmin />} />
            <Route path="categories" element={<CategoriesAdmin />} />
            <Route path="roles" element={<RolesAdmin />} />
            <Route path="forum" element={<ForumAdmin />} />
            <Route path="products" element={<ProductsAdmin />} />
            <Route path="notifications" element={<NotificationsAdmin />} />
            <Route path="messages" element={<MessagesAdmin />} />
            <Route path="settings" element={<SettingsAdmin />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </SettingsProvider>
    </AuthProvider>
  )
}
