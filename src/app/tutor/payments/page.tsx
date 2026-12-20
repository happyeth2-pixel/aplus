import Link from 'next/link'
import { Clock, PartyPopper, Receipt } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { formatDate, money } from '@/lib/format'
import { CHARGE_KINDS, CHARGE_STATUSES } from '@/lib/constants'
import { Badge, PageHeader, Section } from '@/components/ui/misc'
import { PaymentHistory } from '@/components/dashboard/payment-history'
import { PaymentForm } from '@/components/payment-form'
import type { Payment, PaymentMethod, TutorCharge } from '@/lib/types'

export default async function TutorPaymentsPage() {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const [{ data: pays }, { data: methods }, { data: charges }, { pricing }] = await Promise.all([
    supabase.from('payments').select('*').eq('payer_id', profile.id).order('created_at', { ascending: false }),
    supabase.from('payment_methods').select('*').order('sort_order'),
    // Missing table (migration not run yet) simply shows no fees.
    supabase.from('tutor_charges').select('*').order('created_at', { ascending: false }),
    getSettings(),
  ])
  const payments = (pays ?? []) as (Payment & { charge_id?: string | null })[]
  const all = (charges ?? []) as TutorCharge[]
  const open = all.filter((c) => c.status === 'open')
  const closed = all.filter((c) => c.status !== 'open')
  const pendingFor = new Set(payments.filter((p) => p.status === 'pending' && p.charge_id).map((p) => p.charge_id))

  return (
    <>
      <PageHeader
        eyebrow="Fees"
        title="Payments to A Plus"
        description={<>Fees you pay the agency, such as a school placement fee. Your lesson earnings are on the <Link href="/tutor/earnings" className="link">Earnings</Link> page.</>}
      />

      {open.length === 0 ? (
        <div className="mb-6 flex items-center gap-4 rounded-3xl bg-gradient-to-r from-c3/15 via-white to-white p-5 ring-1 ring-c3/25">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-c3 text-white"><PartyPopper className="size-6" /></span>
          <div>
            <p className="font-semibold">Nothing to pay right now</p>
            <p className="text-sm text-muted">When the office issues a fee, it appears here with the account to pay to.</p>
          </div>
        </div>
      ) : (
        <div className="mb-6 space-y-6">
          {open.map((c) => {
            const due = Number(c.amount) - Number(c.paid_amount)
            return (
              <Section
                key={c.id}
                title={`${CHARGE_KINDS[c.kind] ?? 'Fee'} · ${c.reference}`}
                description={c.description}
                className="ring-2 ring-gold-300"
                actions={<Badge tone="amber">{money(due, pricing.currency)} due</Badge>}
              >
                {c.due_date && <p className="-mt-2 mb-4 text-sm text-muted">Due by {formatDate(c.due_date)}</p>}
                {pendingFor.has(c.id) ? (
                  <p className="flex items-center gap-2 rounded-2xl bg-sky-50 p-4 text-sm font-medium text-sky-800">
                    <Clock className="size-4" /> Payment submitted. Our office is verifying it.
                  </p>
                ) : (
                  <PaymentForm userId={profile.id} purpose="tutor_fee" chargeId={c.id} amount={due} currency={pricing.currency} methods={((methods ?? []) as PaymentMethod[]).filter((m) => m.is_active)} />
                )}
              </Section>
            )
          })}
        </div>
      )}

      {closed.length > 0 && (
        <Section title="Past fees" className="mb-6">
          <ul className="divide-y divide-ink/8">
            {closed.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="flex min-w-0 items-center gap-3">
                  <Receipt className="size-4 shrink-0 text-muted" />
                  <span className="truncate"><span className="font-mono">{c.reference}</span> · {c.description}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {money(c.amount, pricing.currency)}
                  <Badge tone={CHARGE_STATUSES[c.status].tone}>{CHARGE_STATUSES[c.status].label}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Payment history">
        <PaymentHistory payments={payments} methods={new Map((methods ?? []).map((m) => [m.id, m.name]))} />
      </Section>
    </>
  )
}
