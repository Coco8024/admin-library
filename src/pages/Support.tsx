import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '@/lib/api'
import { useSettings } from '@/hooks/useSettings'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Headset, Mail, Clock, MessageCircle } from 'lucide-react'

export default function Support() {
  const { settings } = useSettings()
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [content, setContent] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await api('/support', { method: 'POST', body: { name, contact, content } })
      setDone(true)
      setContent('')
    } catch (err: any) { setError(err.message) }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">联系客服</h1>
        <p className="text-sm text-slate-500 mt-0.5">会员开通、续费、资料问题都可以联系我们</p>
      </div>

      <div className="grid md:grid-cols-3 gap-5 mb-8">
        <Card className="border-slate-200"><CardContent className="p-5 flex gap-4 items-center">
          <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center"><MessageCircle className="w-5 h-5 text-primary" /></div>
          <div><div className="font-semibold text-slate-800 text-sm">客服微信</div><div className="text-sm text-slate-500">{settings.service_wechat}</div></div>
        </CardContent></Card>
        <Card className="border-slate-200"><CardContent className="p-5 flex gap-4 items-center">
          <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center"><Mail className="w-5 h-5 text-green-600" /></div>
          <div><div className="font-semibold text-slate-800 text-sm">客服邮箱</div><div className="text-sm text-slate-500">{settings.service_email}</div></div>
        </CardContent></Card>
        <Card className="border-slate-200"><CardContent className="p-5 flex gap-4 items-center">
          <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center"><Clock className="w-5 h-5 text-amber-600" /></div>
          <div><div className="font-semibold text-slate-800 text-sm">服务时间</div><div className="text-sm text-slate-500">{settings.service_hours}</div></div>
        </CardContent></Card>
      </div>

      <Card className="border-0 shadow-sm max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Headset className="w-4 h-4 text-primary" /> 在线留言</CardTitle>
          <CardDescription>我们会在 1 个工作日内回复您的留言</CardDescription>
        </CardHeader>
        <CardContent>
          {done && <div className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">留言提交成功，请耐心等待客服回复～</div>}
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>您的称呼</Label>
                <Input placeholder="如：刘女士" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>联系方式（选填）</Label>
                <Input placeholder="微信 / 邮箱 / 电话" value={contact} onChange={e => setContact(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>留言内容</Label>
              <Textarea rows={5} placeholder="请描述您的问题或需求…" value={content} onChange={e => setContent(e.target.value)} required />
            </div>
            {error && <div className="text-sm text-red-600">{error}</div>}
            <Button type="submit">提交留言</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
