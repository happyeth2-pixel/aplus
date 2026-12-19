import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PAYOUT_METHODS, periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { PageHeader, Section } from '@/components/ui/misc'
import { PayoutForm } from '@/components/dashboard/billing-forms'

export const metadata: Metadata = { title: 'Tutor payout' }

export default async function AdminTutorPayoutPage({ params }: { params: Promise<{ tutorId: string }> }) {
  const { tutorId } = await params
  await requireAdmin()
  const supabase = await createClient()
  const { data: tutor } = await supabase.from('tutors').select('id, first_name, last_name').eq('id', tutorId).maybeSingle()
  if (!tutor) notFound()
  const [{ data: payable }, { data: awaiting }, { data: payouts }] = await Promise.all([
    supabase.from('invoices').select('id, reference, period_start, tutor_amount, placements(student_name)').eq('tutor_id', tutorId).eq('kind', 'tuition').eq('status', 'paid').is('payout_id', null).order('period_start'),
    supabase.from('invoices').select('id, reference, period_start, tutor_amount').eq('tutor_id', tutorId).eq('kind', 'tuition').eq('status', 'issued').order('period_start'),
    supabase.from('tutor_payouts').select('*').eq('tutor_id', tutorId).order('paid_at', { ascending: false }),
  ])
  const invoices = ((payable ?? []) as unknown as { id: string; reference: string; period_start: string | null; tutor_amount: number; placements: { student_name: string | null } | null }[]).map((i) => ({
    id: i.id,
    reference: i.reference,
    period_start: i.period_start,
    tutor_amount: Number(i.tutor_amount),
    student_name: i.placements?.student_name ?? null,
  }))

  return (
    <>
      <Link href="/admin/payouts" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All payouts</Link>
      <PageHeader title={`Pay ${tutor.first_name} ${tutor.last_name}`} description={<Link href={`/admin/tutors/${tutor.id}`} className="text-brand-700 hover:underline">Tutor profile →</Link>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="New payout">
            {invoices.length ? <PayoutForm tutorId={tutor.id} invoices={invoices} /> : <p className="text-sm text-muted">Nothing payable right now. Tutor shares become payable once the family’s payment is verified.</p>}
          </Section>
          <Section title="Payout history">
            {(payouts ?? []).length === 0 ? (
              <p className="text-sm text-muted">No payouts yet.</p>
            ) : (
              <ul className="divide-y divide-ink/6">
                {(payouts ?? []).map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <span className="font-mono font-semibold">{p.reference}</span>
                    <span className="text-muted">{PAYOUT_METHODS[p.method]}{p.transaction_ref ? ` · ${p.transaction_ref}` : ''} · {formatDate(p.paid_at)}{p.note ? ` · ${p.note}` : ''}</span>
                    <span className="ml-auto font-semibold tabular-nums">{money(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
        <aside>
          <Section title="Awaiting family payment" description="Not payable until the family pays.">
            {(awaiting ?? []).length === 0 ? (
              <p className="text-sm text-muted">None.</p>
            ) : (
              <ul className="divide-y divide-ink/6 text-sm">
                {(awaiting ?? []).map((i) => (
                  <li key={i.id} className="flex justify-between py-2.5">
                    <Link href={`/admin/invoices/${i.id}`} className="font-mono text-brand-700 hover:underline">{i.reference}</Link>
                    <span className="text-muted">{periodLabel(i.period_start)}</span>
                    <span className="tabular-nums">{money(i.tutor_amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </aside>
      </div>
    </>
  )
}
