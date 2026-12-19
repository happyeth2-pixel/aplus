import { NextResponse, type NextRequest } from 'next/server'
import { validWebhookSignature, verifyAndRecord } from '@/lib/chapa'

/**
 * Chapa callback (GET) and webhook (POST). Both only tell us WHICH
 * transaction to look at; the result is always fetched from Chapa's verify
 * API on the server, so a forged request cannot mark anything as paid.
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams
  const txRef = p.get('trx_ref') ?? p.get('tx_ref') ?? ''
  await verifyAndRecord(txRef)
  return NextResponse.json({ ok: true })
}

export async function POST(request: NextRequest) {
  const raw = await request.text()
  if (!validWebhookSignature(raw, request.headers)) return NextResponse.json({ ok: false }, { status: 401 })
  let txRef = ''
  try {
    const body = JSON.parse(raw) as { tx_ref?: string; trx_ref?: string }
    txRef = body.tx_ref ?? body.trx_ref ?? ''
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  const result = await verifyAndRecord(txRef)
  // A non-200 makes Chapa retry later, which is what we want while still pending.
  return NextResponse.json({ ok: result !== 'pending' }, { status: result === 'pending' ? 503 : 200 })
}
