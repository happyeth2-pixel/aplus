import { Wallet } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { sumBy } from '@/lib/billing'
import { PAYOUT_METHODS, periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { Badge, EmptyState, PageHeader, Section } from '@/components/ui/misc'

export default async function TutorEarningsPage() {
  await requireRole(['tutor'])
  const supabase = await createClient()
  const [{ data: earnings }, { data: payouts }] = await Promise.all([
    supabase.from('tutor_earnings').select('*').order('period_start', { ascending: false }),
    supabase.from('tutor_payouts').select('id, reference, amount, method, transaction_ref, paid_at').order('paid_at', { ascending: false }),
  ])
  const rows = earnings ?? []
  const ready = sumBy(rows.filter((e) => e.status === 'paid' && !e.payout_reference), (e) => e.tutor_amount)
  const waiting = sumBy(rows.filter((e) => e.status === 'issued'), (e) => e.tutor_amount)
  const paidOut = sumBy(payouts ?? [], (p) => p.amount)

  return (
    <>
      <PageHeader title="Earnings" description="Your share of each monthly invoice. It is paid to you after the family’s payment is verified." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-sm text-muted">Ready to be paid to you</p><p className="mt-1 text-2xl font-bold text-brand-700">{money(ready)}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Waiting for family payment</p><p className="mt-1 text-2xl font-bold">{money(waiting)}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Paid to you (all time)</p><p className="mt-1 text-2xl font-bold">{money(paidOut)}</p></div>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Monthly earnings">
          {rows.length === 0 ? (
            <EmptyState icon={Wallet} title="No earnings yet" description="Once lessons are confirmed and the agency issues the monthly invoice, your share appears here." />
          ) : (
            <ul className="divide-y divide-ink/6">
              {rows.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                  <div>
                    <p className="font-semibold">{periodLabel(e.period_start)}{e.student_name ? ` · ${e.student_name}` : ''}</p>
                    <p className="text-muted">{Number(e.hours)} h · {e.placement_reference}</p>
                  </div>
                  <span className="ml-auto font-semibold tabular-nums">{money(e.tutor_amount)}</span>
                  {e.payout_reference ? (
                    <Badge tone="green">Paid {formatDate(e.paid_out_at)}</Badge>
                  ) : e.status === 'paid' ? (
                    <Badge tone="blue">Ready for payout</Badge>
                  ) : (
                    <Badge tone="amber">Family not paid yet</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Payouts received">
          {(payouts ?? []).length === 0 ? (
            <p className="text-sm text-muted">No payouts yet.</p>
          ) : (
            <ul className="divide-y divide-ink/6">
              {(payouts ?? []).map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="font-mono font-semibold">{p.reference}</span>
                  <span className="text-muted">{PAYOUT_METHODS[p.method]}{p.transaction_ref ? ` · ${p.transaction_ref}` : ''} · {formatDate(p.paid_at)}</span>
                  <span className="ml-auto font-semibold tabular-nums">{money(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted">If a payout is missing or wrong, contact the agency office with its reference.</p>
        </Section>
      </div>
    </>
  )
}
