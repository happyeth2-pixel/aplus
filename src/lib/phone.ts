/**
 * Ethiopian phone numbers. Accepts 0911…, 911…, 251911…, +251 911 …, and
 * Safaricom 07… numbers. Returns the canonical +2519XXXXXXXX / +2517XXXXXXXX
 * form or null.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null
  let digits = input.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  if (digits.startsWith('00251')) digits = digits.slice(2)
  if (digits.startsWith('251')) digits = digits.slice(3)
  if (digits.startsWith('0')) digits = digits.slice(1)
  if (!/^[79]\d{8}$/.test(digits)) return null
  return `+251${digits}`
}

/** "+251911234567" → "+251 91 123 4567" */
export function formatPhone(phone: string | null | undefined): string {
  const p = normalizePhone(phone)
  if (!p) return phone ?? ''
  return `+251 ${p.slice(4, 6)} ${p.slice(6, 9)} ${p.slice(9)}`
}

export function telLink(phone: string | null | undefined): string | null {
  const p = normalizePhone(phone)
  return p ? `tel:${p}` : null
}

export function whatsappLink(phone: string | null | undefined, text?: string): string | null {
  const p = normalizePhone(phone)
  if (!p) return null
  const q = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${p.slice(1)}${q}`
}

/**
 * Supabase Auth needs an email. Users never see this address; they sign in
 * with phone + password. Keep AUTH_EMAIL_DOMAIN stable once users exist.
 */
export function phoneToAuthEmail(phone: string): string {
  const domain = process.env.AUTH_EMAIL_DOMAIN || 'phone.aplustutors.et'
  return `${phone.replace('+', '')}@${domain}`
}
