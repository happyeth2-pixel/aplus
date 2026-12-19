import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCurrentProfile, isAdminRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { PAYMENT_PURPOSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { LogoMark } from '@/components/site/logo'
import { PrintButton } from '@/components/print-button'
import type { Payment } from '@/lib/types'

export const metadata: Metadata = { title: 'Payment receipt', robots: { index: false } }

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await getCurrentProfile()
  if (!profile) notFound()
  const supabase = await createClient()
  // RLS: payers see their own payments, admins see all.
  const { data } = await supabase.from('payments').select('*, payment_methods(name)').eq('id', id).maybeSingle()
  if (!data) notFound()
  const p = data as Payment & { payment_methods: { name: string } | null }
  const { site } = await getSettings()
  const { data: payer } = p.payer_id ? await supabase.from('profiles').select('full_name, phone').eq('id', p.payer_id).maybeSingle() : { data: null }
  const verified = p.status === 'approved'

  return (
    <div className="min-h-dvh bg-[#f6f4ef] px-4 py-10 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-2xl justify-between">
        <a href={isAdminRole(profile.role) ? `/admin/payments/${p.id}` : profile.role === 'tutor' ? '/tutor/payments' : '/parent/payments'} className="text-sm text-muted hover:text-ink">← Back</a>
        {verified && <PrintButton />}
      </div>
      <article className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-soft sm:p-12 print:shadow-none">
        <header className="flex items-start justify-between border-b border-ink/10 pb-6">
          <div className="flex items-center gap-3">
            <LogoMark className="size-11" />
            <div>
              <p className="font-display text-xl font-semibold">{site.name}</p>
              <p className="text-sm text-muted">{site.address}{site.phone ? ` · ${formatPhone(site.phone)}` : ''}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold tracking-widest text-muted uppercase">Receipt</p>
            <p className="font-mono text-lg font-semibold">{p.reference}</p>
          </div>
        </header>

        {!verified ? (
          <p className="mt-8 rounded-xl bg-gold-50 p-5 text-center font-semibold">
            This payment has not been verified{p.status === 'rejected' ? ' (rejected)' : ' yet'}. A receipt is only issued after verification.
          </p>
        ) : (
          <>
            <dl className="mt-8 grid grid-cols-2 gap-y-4 text-sm">
              <dt className="text-muted">Received from</dt>
              <dd className="text-right font-semibold">{payer?.full_name ?? '—'}{payer?.phone && <span className="block font-normal text-muted">{formatPhone(payer.phone)}</span>}</dd>
              <dt className="text-muted">For</dt>
              <dd className="text-right font-semibold">{PAYMENT_PURPOSES[p.purpose] ?? p.purpose}</dd>
              <dt className="text-muted">Payment method</dt>
              <dd className="text-right">{p.payment_methods?.name ?? '—'}</dd>
              <dt className="text-muted">Transaction reference</dt>
              <dd className="text-right font-mono">{p.transaction_ref ?? '—'}</dd>
              <dt className="text-muted">Payment date</dt>
              <dd className="text-right">{formatDate(p.created_at)}</dd>
              <dt className="text-muted">Verified on</dt>
              <dd className="text-right">{formatDate(p.reviewed_at, true)}</dd>
            </dl>
            <div className="mt-8 flex items-center justify-between rounded-xl bg-brand-50 px-5 py-4">
              <span className="font-semibold text-brand-900">Amount paid</span>
              <span className="text-2xl font-bold text-brand-900">{money(p.amount, p.currency)}</span>
            </div>
            <p className="mt-8 text-center text-xs text-muted">
              Verified by {site.name}. Verify this receipt by calling our office with reference {p.reference}.
            </p>
          </>
        )}
      </article>
    </div>
  )
}
