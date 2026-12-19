import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { verifyAndRecord } from '@/lib/chapa'
import { formatDate, money } from '@/lib/format'
import { ButtonLink } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Payment status', robots: { index: false } }

export default async function PaymentReturnPage({ searchParams }: { searchParams: Promise<{ tx?: string }> }) {
  const { tx = '' } = await searchParams
  const profile = await getCurrentProfile()
  // Always verify with the gateway; the redirect itself proves nothing.
  const result = await verifyAndRecord(tx)
  const supabase = await createClient()
  // RLS: users only see their own checkouts.
  const { data: checkout } = profile ? await supabase.from('online_checkouts').select('amount, currency, status, payment_id, invoice_id, created_at').eq('tx_ref', tx).maybeSingle() : { data: null }
  const back = checkout?.invoice_id ? `/parent/invoices/${checkout.invoice_id}` : profile ? homeForRole(profile.role) : '/'

  const view =
    result === 'success'
      ? { icon: CheckCircle2, cls: 'text-brand-600', title: 'Payment received', text: 'Thank you. Your payment was confirmed by the payment provider and recorded.' }
      : result === 'pending'
        ? { icon: Clock, cls: 'text-gold-600', title: 'Payment is processing', text: 'We have not received confirmation yet. This page updates when you refresh; you will also get a notification.' }
        : { icon: XCircle, cls: 'text-red-600', title: 'Payment not completed', text: 'The payment was not completed. No money was recorded. You can try again or use another payment method.' }

  return (
    <main className="grid min-h-dvh place-items-center bg-cream px-4 py-16">
      <div className="card w-full max-w-md p-8 text-center">
        <view.icon className={`mx-auto size-14 ${view.cls}`} aria-hidden />
        <h1 className="mt-4 font-display text-2xl font-semibold">{view.title}</h1>
        <p className="mt-2 text-muted">{view.text}</p>
        {checkout && (
          <p className="mt-4 text-sm">
            {money(checkout.amount, checkout.currency)} · started {formatDate(checkout.created_at, true)}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {result === 'success' && checkout?.payment_id && <ButtonLink href={`/receipt/${checkout.payment_id}`}>View receipt</ButtonLink>}
          {result === 'pending' && <ButtonLink href={`/pay/return?tx=${encodeURIComponent(tx)}`} variant="secondary">Refresh</ButtonLink>}
          <Link href={back} className="inline-flex h-11 items-center px-4 text-sm font-semibold text-brand-700 hover:underline">Back to my account</Link>
        </div>
      </div>
    </main>
  )
}
