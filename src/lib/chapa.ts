import 'server-only'
import crypto from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'

const API = 'https://api.chapa.co/v1'
const secret = () => process.env.CHAPA_SECRET_KEY ?? ''

export const isChapaConfigured = () => Boolean(secret())

/** +2519XXXXXXXX → 09XXXXXXXX (format Chapa expects). */
export const chapaPhone = (e164: string) => (/^\+251[79]\d{8}$/.test(e164) ? `0${e164.slice(4)}` : undefined)

export async function chapaInitialize(input: {
  txRef: string
  amount: number
  firstName: string
  lastName: string
  phone?: string
  callbackUrl: string
  returnUrl: string
  title: string
  description: string
}): Promise<{ checkoutUrl: string } | { error: string }> {
  try {
    const res = await fetch(`${API}/transaction/initialize`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: input.amount.toFixed(2),
        currency: 'ETB',
        tx_ref: input.txRef,
        first_name: input.firstName,
        last_name: input.lastName || input.firstName,
        ...(input.phone ? { phone_number: input.phone } : {}),
        callback_url: input.callbackUrl,
        return_url: input.returnUrl,
        // Chapa limits title/description length and characters; keep them simple.
        customization: {
          title: input.title.replace(/[^\w .-]/g, '').slice(0, 16),
          description: input.description.replace(/[^\w .-]/g, '').slice(0, 50),
        },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
    const json = await res.json().catch(() => null)
    const url = json?.data?.checkout_url
    if (!res.ok || typeof url !== 'string' || !url.startsWith('https://')) {
      console.error('chapa initialize', res.status, json?.message)
      return { error: 'The online payment service is not available right now. Please try again or use another payment method.' }
    }
    return { checkoutUrl: url }
  } catch (e) {
    console.error('chapa initialize', e)
    return { error: 'Could not reach the online payment service. Please try again.' }
  }
}

/**
 * Asks Chapa for the real status of a transaction and records it. This is the
 * ONLY path that marks an online payment as paid; redirects, callbacks and
 * webhooks just trigger it. Safe to call many times (idempotent in the DB).
 */
export async function verifyAndRecord(txRef: string): Promise<'success' | 'pending' | 'failed' | 'unknown'> {
  if (!/^APT-[A-Za-z0-9-]{6,60}$/.test(txRef) || !isChapaConfigured()) return 'unknown'
  const admin = createAdminClient()
  const { data: checkout } = await admin.from('online_checkouts').select('status').eq('tx_ref', txRef).maybeSingle()
  if (!checkout) return 'unknown'
  if (checkout.status === 'success') return 'success'
  if (checkout.status === 'mismatch') return 'failed'

  let json: { status?: string; message?: string; data?: Record<string, unknown> | null } | null = null
  try {
    const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(txRef)}`, {
      headers: { Authorization: `Bearer ${secret()}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
    json = await res.json().catch(() => null)
  } catch (e) {
    console.error('chapa verify', e)
    return 'pending'
  }
  const data = (json?.data ?? null) as { status?: string; amount?: number | string; currency?: string; tx_ref?: string; reference?: string } | null
  const txStatus = String(data?.status ?? '').toLowerCase()
  if (!data || data.tx_ref !== txRef || txStatus === 'pending' || !txStatus) return 'pending'

  const ok = txStatus === 'success'
  const { data: paymentId, error } = await admin.rpc('complete_online_checkout', {
    p_tx_ref: txRef,
    p_ok: ok,
    p_amount: Number(data.amount),
    p_currency: data.currency ?? '',
    p_provider_reference: data.reference ?? null,
    p_response: { status: data.status, amount: data.amount, currency: data.currency, reference: data.reference },
  })
  if (error) {
    console.error('complete_online_checkout', error.message)
    return 'pending'
  }
  return ok && paymentId ? 'success' : 'failed'
}

/** Optional webhook signature check (HMAC-SHA256 of the raw body with the webhook secret hash). */
export function validWebhookSignature(rawBody: string, headers: Headers) {
  const key = process.env.CHAPA_WEBHOOK_SECRET
  if (!key) return true // verification against the API is what we rely on
  const expected = crypto.createHmac('sha256', key).update(rawBody).digest('hex')
  const given = [headers.get('x-chapa-signature'), headers.get('chapa-signature')].filter(Boolean) as string[]
  return given.some((g) => g.length === expected.length && crypto.timingSafeEqual(Buffer.from(g), Buffer.from(expected)))
}
