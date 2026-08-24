import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useSettings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FileText, Smartphone, Lock, LoaderCircle } from 'lucide-react'

export default function Login() {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { refresh } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api('/auth/login', { method: 'POST', body: { phone, password } })
      await refresh()
      navigate('/')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary mx-auto flex items-center justify-center mb-4 shadow-lg shadow-blue-200">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{settings.site_name}</h1>
          <p className="text-slate-500 mt-1.5">{settings.site_tagline} · 会员制服务</p>
        </div>

        <Card className="shadow-xl shadow-blue-100/50 border-0">
          <CardHeader>
            <CardTitle>会员登录</CardTitle>
            <CardDescription>使用管理员录入的手机号登录，初始密码为手机号后四位</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">手机号</Label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input id="phone" className="pl-9" placeholder="请输入 11 位手机号" maxLength={11}
                    value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input id="password" type="password" className="pl-9" placeholder="初始密码为手机号后四位"
                    value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
              </div>
              {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">{error}</div>}
              <Button type="submit" className="w-full" disabled={busy || !phone || !password}>
                {busy && <LoaderCircle className="w-4 h-4 animate-spin" />} 登录
              </Button>
            </form>
            <div className="mt-5 text-xs text-slate-400 leading-relaxed bg-slate-50 rounded-lg p-3">
              演示账号：超级管理员 13800000001 / 0001　管理员 13800000002 / 0002　普通用户 13800000003 / 0003
              <br />登录后可在「个人中心」修改密码。非白名单手机号无法登录。
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-400 mt-6">还未开通？请联系客服微信 {settings.service_wechat} 开通会员</p>
      </div>
    </div>
  )
}
