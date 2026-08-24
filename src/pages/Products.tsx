import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ExternalLink } from 'lucide-react'

export default function Products() {
  const { user } = useAuth()
  const [products, setProducts] = useState<any[]>([])

  useEffect(() => {
    if (user) api('/products').then(r => setProducts(r.products)).catch(() => {})
  }, [user])

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">产品服务</h1>
        <p className="text-sm text-slate-500 mt-0.5">精选行政课程与资料合集，会员更优惠</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {products.map(p => (
          <Card key={p.id} className="border-slate-200 hover:shadow-lg transition-shadow overflow-hidden">
            <div className="h-28 bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center text-5xl">{p.emoji}</div>
            <CardContent className="p-5">
              <div className="font-semibold text-slate-900">{p.name}</div>
              <p className="text-sm text-slate-500 mt-1.5 line-clamp-2 min-h-10">{p.description}</p>
              <div className="flex items-center justify-between mt-4">
                <span className="text-lg font-bold text-red-600">{p.price}</span>
                {p.link && (
                  <a href={p.link} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                    了解详情 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-10 rounded-xl bg-blue-50 border border-blue-100 p-6 text-sm text-slate-600 leading-relaxed">
        <Badge className="mb-2">温馨提示</Badge>
        <p>购买会员后由管理员将您的手机号加入白名单，即可登录网站下载全部资料。会员服务咨询请联系客服（页面底部「联系客服」）。</p>
      </div>
    </div>
  )
}
