import { SUPABASE_URL } from '@/lib/env'

export function money(amount: number | string | null | undefined, currency = 'ETB') {
  const n = Number(amount ?? 0)
  return `${currency} ${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return '—'
  const d = new Date(value)
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Africa/Addis_Ababa',
  })
}

export function timeAgo(value: string) {
  const diff = (Date.now() - new Date(value).getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} d ago`
  return formatDate(value)
}

/** Public URL of a tutor photo stored in the public `tutor-photos` bucket. */
export function photoUrl(path: string | null | undefined) {
  if (!path || !SUPABASE_URL) return null
  return `${SUPABASE_URL}/storage/v1/object/public/tutor-photos/${path}`
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

export function str(form: FormData, key: string) {
  const v = form.get(key)
  return typeof v === 'string' ? v.trim() : ''
}
export function optStr(form: FormData, key: string) {
  const v = str(form, key)
  return v === '' ? null : v
}
export function nums(form: FormData, key: string) {
  return form
    .getAll(key)
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0)
}
export function strs(form: FormData, key: string) {
  return form.getAll(key).filter((v): v is string => typeof v === 'string' && v !== '')
}
export function bool(form: FormData, key: string) {
  // Toggles send a hidden "false" followed by "true" when checked.
  return form.getAll(key).some((v) => v === 'on' || v === 'true' || v === '1')
}
