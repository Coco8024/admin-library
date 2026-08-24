import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '@/lib/api'
import { useSettings } from '@/hooks/useSettings'
import type { SiteSettings } from '@/hooks/useSettings'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Building2, Headset, Home, PanelBottom, LoaderCircle } from 'lucide-react'

export default function SettingsAdmin() {
  const { settings, refresh } = useSettings()
  const [form, setForm] = useState<SiteSettings>(settings)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { setForm(settings) }, [settings])

  const set = (k: keyof SiteSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(''); setError('')
    try {
      await api('/settings', { method: 'PUT', body: form })
      await refresh() // 全站立即生效
      setMsg('保存成功，全站已生效')
    } catch (err: any) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">站点设置</h1>
        <p className="text-sm text-slate-500 mt-0.5">站点名称、客服信息、首页宣传文案等均可在此配置，保存后全站立即生效，无需修改代码</p>
      </div>

      {msg && <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">{error}</div>}

      <form onSubmit={save} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" /> 站点信息</CardTitle>
            <CardDescription>显示在顶部导航栏、登录页和浏览器标签页标题</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>站点名称</Label>
              <Input value={form.site_name} onChange={set('site_name')} placeholder="如：行政资料库" required />
            </div>
            <div className="space-y-2">
              <Label>站点副标题</Label>
              <Input value={form.site_tagline} onChange={set('site_tagline')} placeholder="如：行政人的专业资料社群" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Headset className="w-4 h-4 text-primary" /> 客服信息</CardTitle>
            <CardDescription>显示在联系客服页、登录页底部和全站页脚</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>客服微信</Label>
              <Input value={form.service_wechat} onChange={set('service_wechat')} placeholder="如：xzservice666" />
            </div>
            <div className="space-y-2">
              <Label>客服邮箱</Label>
              <Input value={form.service_email} onChange={set('service_email')} placeholder="如：service@example.com" />
            </div>
            <div className="space-y-2">
              <Label>服务时间</Label>
              <Input value={form.service_hours} onChange={set('service_hours')} placeholder="如：工作日 9:00 - 18:00" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Home className="w-4 h-4 text-primary" /> 首页宣传区</CardTitle>
            <CardDescription>未登录访客看到的首页横幅内容（标题支持换行）</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>角标文案</Label>
              <Input value={form.hero_badge} onChange={set('hero_badge')} placeholder="如：付费会员制资料社群" />
            </div>
            <div className="space-y-2">
              <Label>主标题（换行即为多行展示）</Label>
              <Textarea rows={2} value={form.hero_title} onChange={set('hero_title')} placeholder={'行政人的\n一站式资料宝库'} />
            </div>
            <div className="space-y-2">
              <Label>副标题介绍</Label>
              <Textarea rows={3} value={form.hero_subtitle} onChange={set('hero_subtitle')} placeholder="介绍站点内容与价值" />
            </div>
            <div className="space-y-2">
              <Label>亮点卡片（每行一个，建议 4 个）</Label>
              <Textarea rows={4} value={form.hero_stats} onChange={set('hero_stats')} placeholder={'📄 制度模板 500+\n📑 合同范本 300+'} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><PanelBottom className="w-4 h-4 text-primary" /> 页脚信息</CardTitle>
            <CardDescription>全站底部展示的站点简介与版权文字</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>站点简介</Label>
              <Textarea rows={3} value={form.footer_about} onChange={set('footer_about')} placeholder="一段话介绍站点定位" />
            </div>
            <div className="space-y-2">
              <Label>版权文字</Label>
              <Input value={form.footer_copyright} onChange={set('footer_copyright')} placeholder="如：© 2026 行政资料库" />
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={busy}>{busy && <LoaderCircle className="w-4 h-4 animate-spin" />} 保存设置</Button>
          <Button type="button" variant="outline" onClick={() => setForm(settings)}>重置修改</Button>
        </div>
      </form>
    </div>
  )
}
