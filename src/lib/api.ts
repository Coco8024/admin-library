export interface CurrentUser {
  id: number
  phone: string
  name: string
  role_id: number
  role_name: string
  expire_at: string | null
  status: string
  permissions: Record<string, any>
  is_admin: boolean
  is_expired: boolean
}

export async function api<T = any>(path: string, options: Omit<RequestInit, 'body'> & { body?: any } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
    body: options.body instanceof FormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as any).error || '请求失败')
  return data as T
}

export function fmtSize(bytes: number): string {
  if (!bytes) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const EXT_META: Record<string, { label: string; className: string }> = {
  docx: { label: 'DOCX', className: 'bg-blue-100 text-blue-700' },
  doc: { label: 'DOC', className: 'bg-blue-100 text-blue-700' },
  xlsx: { label: 'XLSX', className: 'bg-green-100 text-green-700' },
  xls: { label: 'XLS', className: 'bg-green-100 text-green-700' },
  pptx: { label: 'PPTX', className: 'bg-orange-100 text-orange-700' },
  ppt: { label: 'PPT', className: 'bg-orange-100 text-orange-700' },
  pdf: { label: 'PDF', className: 'bg-red-100 text-red-700' },
  txt: { label: 'TXT', className: 'bg-gray-100 text-gray-700' },
  zip: { label: 'ZIP', className: 'bg-amber-100 text-amber-700' },
  rar: { label: 'RAR', className: 'bg-amber-100 text-amber-700' },
}
