import type { Metadata } from 'next'
import Link from 'next/link'
import { Banknote } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PAYOUT_METHODS } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { EmptyState, PageHeader, Section } from '@/components/ui/misc'
import { Table, Td } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Tutor payouts' }

export default async function AdminPayoutsPage() {
  await requireAdmin()
  const supabase = await createClient()
  const [{ data: owed }, { data: payouts }] = await Promise.all([
    // Tuition invoices not yet paid out (paid ones are payable now; unpaid ones are expected).
    supabase.from('invoices').select('tutor_id, tutor_amount, status, tutors(first_name, last_name)').eq('kind', 'tuition').is('payout_id', null).in('status', ['issued', 'paid']),
    supabase.from('tutor_payouts').select('id, reference, tutor_id, amount, method, transaction_ref, paid_at, tutors(first_name, last_name)').order('paid_at', { ascending: false }).limit(50),
  ])
  type Bal = { name: string; payable: number; payableCount: number; awaiting: number }
  const balances = new Map<string, Bal>()
  for (const i of (owed ?? []) as unknown as { tutor_id: string; tutor_amount: number; status: string; tutors: { first_name: string; last_name: string } | null }[]) {
    const b = balances.get(i.tutor_id) ?? { name: i.tutors ? `${i.tutors.first_name} ${i.tutors.last_name}` : '—', payable: 0, payableCount: 0, awaiting: 0 }
    if (i.status === 'paid') {
      b.payable += Number(i.tutor_amount)
      b.payableCount++
    } else b.awaiting += Number(i.tutor_amount)
    balances.set(i.tutor_id, b)
  }
  const rows = [...balances.entries()].sort((a, b) => b[1].payable - a[1].payable)
  const totalPayable = rows.reduce((s, [, b]) => s + b.payable, 0)
  const history = (payouts ?? []) as unknown as { id: string; reference: string; tutor_id: string; amount: number; method: string; transaction_ref: string | null; paid_at: string; tutors: { first_name: string; last_name: string } | null }[]

  return (
    <>
      <PageHeader title="Tutor payouts" description="Pay tutors their share once the family’s payment for an invoice is verified. Total payable now:" actions={<p className="text-2xl font-bold text-brand-700">{money(totalPayable)}</p>} />
      <div className="space-y-6">
        <Table
          head={['Tutor', 'Payable now', 'Awaiting family payment', '']}
          empty={rows.length === 0 ? <EmptyState icon={Banknote} title="Nothing owed to tutors" description="Tutor shares appear here once tuition invoices are issued." className="m-4 border-0" /> : null}
        >
          {rows.map(([id, b]) => (
            <tr key={id} className="hover:bg-sand/30">
              <Td className="font-medium">{b.name}</Td>
              <Td className="font-semibold tabular-nums">{money(b.payable)} <span className="text-xs font-normal text-muted">({b.payableCount} invoices)</span></Td>
              <Td className="text-muted tabular-nums">{money(b.awaiting)}</Td>
              <Td className="text-right">
                <Link href={`/admin/payouts/${id}`} className="font-semibold text-brand-700 hover:underline">{b.payable > 0 ? 'Pay out →' : 'View →'}</Link>
              </Td>
            </tr>
          ))}
        </Table>
        <Section title="Recent payouts">
          {history.length === 0 ? (
            <p className="text-sm text-muted">No payouts recorded yet.</p>
          ) : (
            <ul className="divide-y divide-ink/6">
              {history.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="font-mono font-semibold">{p.reference}</span>
                  <Link href={`/admin/payouts/${p.tutor_id}`} className="text-brand-700 hover:underline">{p.tutors ? `${p.tutors.first_name} ${p.tutors.last_name}` : '—'}</Link>
                  <span className="text-muted">{PAYOUT_METHODS[p.method]}{p.transaction_ref ? ` · ${p.transaction_ref}` : ''} · {formatDate(p.paid_at)}</span>
                  <span className="ml-auto font-semibold tabular-nums">{money(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  )
}
