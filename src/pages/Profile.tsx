import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { KeyRound, UserRound, ShieldCheck, CalendarClock } from 'lucide-react'

export default function Profile() {
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const [oldPw, setOldPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  if (!user) { navigate('/login'); return null }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(''); setMsg('')
    if (newPw !== confirmPw) return setError('两次输入的新密码不一致')
    try {
      await api('/auth/password', { method: 'POST', body: { old_password: oldPw, new_password: newPw } })
      setMsg('密码修改成功，请牢记新密码')
      setOldPw(''); setNewPw(''); setConfirmPw('')
      refresh()
    } catch (err: any) { setError(err.message) }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-slate-900 mb-6">个人中心</h1>

      <Card className="border-0 shadow-sm mb-6">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-blue-100 text-primary flex items-center justify-center text-2xl font-bold">
              {(user.name || user.phone).slice(0, 1)}
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900">{user.name || '未设置昵称'}</div>
              <div className="text-sm text-slate-500">{user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}</div>
            </div>
            <div className="ml-auto text-right space-y-1.5">
              <Badge className="gap-1"><ShieldCheck className="w-3 h-3" /> {user.role_name}</Badge>
              <div className={`text-xs flex items-center gap-1 justify-end ${user.is_expired ? 'text-red-500' : 'text-slate-500'}`}>
                <CalendarClock className="w-3.5 h-3.5" />
                有效期至 {user.expire_at?.slice(0, 10) || '长期'}
                {user.is_expired && <span className="text-red-500 font-semibold">已到期</span>}
              </div>
            </div>
          </div>
          <Separator className="my-5" />
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2 text-slate-600"><UserRound className="w-4 h-4 text-slate-400" /> 用户 ID：{user.id}</div>
            <div className="flex items-center gap-2 text-slate-600">状态：{user.status === 'active' ? '正常' : '停用'}</div>
            <div className="flex items-center gap-2 text-slate-600">{user.is_admin ? '可访问管理后台' : '普通会员权限'}</div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><KeyRound className="w-4 h-4 text-primary" /> 修改密码</CardTitle>
          <CardDescription>初始密码为手机号后四位，建议登录后立即修改</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label>当前密码</Label>
              <Input type="password" value={oldPw} onChange={e => setOldPw(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>新密码</Label>
              <Input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} required minLength={4} />
            </div>
            <div className="space-y-2">
              <Label>确认新密码</Label>
              <Input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} required minLength={4} />
            </div>
            {error && <div className="text-sm text-red-600">{error}</div>}
            {msg && <div className="text-sm text-green-600">{msg}</div>}
            <Button type="submit">确认修改</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
