import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { api } from '@/lib/api'

export interface SiteSettings {
  site_name: string
  site_tagline: string
  service_wechat: string
  service_email: string
  service_hours: string
  hero_badge: string
  hero_title: string
  hero_subtitle: string
  hero_stats: string
  footer_about: string
  footer_copyright: string
}

const DEFAULTS: SiteSettings = {
  site_name: '行政资料库',
  site_tagline: '行政人的专业资料社群',
  service_wechat: 'xzservice666',
  service_email: 'service@xzlibrary.com',
  service_hours: '工作日 9:00 - 18:00',
  hero_badge: '付费会员制资料社群',
  hero_title: '行政人的\n一站式资料宝库',
  hero_subtitle: '制度模板、合同范本、办公表格、流程 SOP、培训课件持续上新。加入社群，与数千行政人一起交流成长。',
  hero_stats: '📄 制度模板 500+\n📑 合同范本 300+\n📊 办公表格 200+\n🎓 培训课件 100+',
  footer_about: '面向行政人员的付费资料社群，制度模板、合同范本、办公表格持续上新，陪伴每一位行政人成长。',
  footer_copyright: '© 2026 行政资料库 · 会员制资料社群',
}

interface SettingsCtx {
  settings: SiteSettings
  loaded: boolean
  refresh: () => Promise<void>
}

const Ctx = createContext<SettingsCtx>({ settings: DEFAULTS, loaded: false, refresh: async () => {} })

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS)
  const [loaded, setLoaded] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const r = await api<{ settings: SiteSettings }>('/settings')
      setSettings({ ...DEFAULTS, ...r.settings })
    } catch {
      setSettings(DEFAULTS)
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  // 站点名称同步到浏览器标签页标题
  useEffect(() => {
    if (settings.site_name) document.title = settings.site_name
  }, [settings.site_name])

  return <Ctx.Provider value={{ settings, loaded, refresh }}>{children}</Ctx.Provider>
}

export const useSettings = () => useContext(Ctx)
