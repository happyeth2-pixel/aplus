import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { money } from '@/lib/format'
import { PageHeader } from '@/components/ui/misc'
import { Table, Td } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Finance' }

type Month = { billed: number; commission: number; tutorShare: number; collected: number; registration: number; paidOut: number }

export default async function AdminFinancePage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const thisYear = new Date().getFullYear()
  const year = Number(sp.year) >= 2020 && Number(sp.year) <= thisYear + 1 ? Number(sp.year) : thisYear
  const from = `${year}-01-01`
  const to = `${year + 1}-01-01`
  const supabase = await createClient()
  const [{ data: invoices }, { data: payments }, { data: payouts }, { data: open }] = await Promise.all([
    supabase.from('invoices').select('created_at, total, commission_amount, tutor_amount').neq('status', 'cancelled').gte('created_at', from).lt('created_at', to),
    supabase.from('payments').select('reviewed_at, amount, purpose').eq('status', 'approved').gte('reviewed_at', from).lt('reviewed_at', to),
    supabase.from('tutor_payouts').select('paid_at, amount').gte('paid_at', from).lt('paid_at', to),
    supabase.from('invoices').select('kind, status, total, paid_amount, tutor_amount, payout_id').neq('status', 'cancelled'),
  ])

  const months: Month[] = Array.from({ length: 12 }, () => ({ billed: 0, commission: 0, tutorShare: 0, collected: 0, registration: 0, paidOut: 0 }))
  // Month in Addis Ababa time (UTC+3), independent of the server's time zone.
  const m = (d: string) => new Date(new Date(d).getTime() + 3 * 3600 * 1000).getUTCMonth()
  for (const i of invoices ?? []) {
    const r = months[m(i.created_at)]
    r.billed += Number(i.total)
    r.commission += Number(i.commission_amount)
    r.tutorShare += Number(i.tutor_amount)
  }
  for (const p of payments ?? []) {
    const r = months[m(p.reviewed_at!)]
    if (p.purpose === 'tutor_registration' || p.purpose === 'parent_registration') r.registration += Number(p.amount)
    else r.collected += Number(p.amount)
  }
  for (const p of payouts ?? []) months[Number(p.paid_at.slice(5, 7)) - 1].paidOut += Number(p.amount)
  const total = months.reduce<Month>((a, r) => ({ billed: a.billed + r.billed, commission: a.commission + r.commission, tutorShare: a.tutorShare + r.tutorShare, collected: a.collected + r.collected, registration: a.registration + r.registration, paidOut: a.paidOut + r.paidOut }), { billed: 0, commission: 0, tutorShare: 0, collected: 0, registration: 0, paidOut: 0 })

  const all = open ?? []
  const receivable = all.filter((i) => i.status === 'issued').reduce((s, i) => s + Number(i.total) - Number(i.paid_amount), 0)
  const owedNow = all.filter((i) => i.kind === 'tuition' && i.status === 'paid' && !i.payout_id).reduce((s, i) => s + Number(i.tutor_amount), 0)
  const monthName = (i: number) => new Date(Date.UTC(year, i, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })

  return (
    <>
      <PageHeader
        title="Finance"
        description="Billed = invoices issued; collected = verified payments for invoices; agency share = commission on invoices issued."
        actions={
          <form method="get" className="flex items-center gap-2">
            <select name="year" defaultValue={year} className="field-input w-28" aria-label="Year">
              {Array.from({ length: thisYear - 2025 + 1 }, (_, k) => thisYear + 1 - k).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">Show</button>
          </form>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5"><p className="text-sm text-muted">Agency share {year}</p><p className="mt-1 text-2xl font-bold text-brand-700">{money(total.commission + total.registration)}</p><p className="text-xs text-muted">commission + registration fees</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Collected {year}</p><p className="mt-1 text-2xl font-bold">{money(total.collected + total.registration)}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Families owe now</p><p className="mt-1 text-2xl font-bold text-gold-600">{money(receivable)}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Owed to tutors now</p><p className="mt-1 text-2xl font-bold text-red-700">{money(owedNow)}</p><p className="text-xs text-muted">families paid, not yet paid out</p></div>
      </div>
      <h2 className="mb-3 font-sans text-base font-semibold">Monthly breakdown {year}</h2>
        <Table head={['Month', 'Billed', 'Agency share', 'Tutor share', 'Collected (invoices)', 'Registration fees', 'Paid to tutors']}>
          {months.map((r, i) => (
            <tr key={i} className={r.billed || r.collected || r.registration || r.paidOut ? '' : 'text-muted'}>
              <Td className="font-medium">{monthName(i)}</Td>
              <Td className="tabular-nums">{money(r.billed)}</Td>
              <Td className="tabular-nums">{money(r.commission)}</Td>
              <Td className="tabular-nums">{money(r.tutorShare)}</Td>
              <Td className="tabular-nums">{money(r.collected)}</Td>
              <Td className="tabular-nums">{money(r.registration)}</Td>
              <Td className="tabular-nums">{money(r.paidOut)}</Td>
            </tr>
          ))}
          <tr className="bg-sand/40 font-semibold">
            <Td>Total</Td>
            <Td className="tabular-nums">{money(total.billed)}</Td>
            <Td className="tabular-nums">{money(total.commission)}</Td>
            <Td className="tabular-nums">{money(total.tutorShare)}</Td>
            <Td className="tabular-nums">{money(total.collected)}</Td>
            <Td className="tabular-nums">{money(total.registration)}</Td>
            <Td className="tabular-nums">{money(total.paidOut)}</Td>
          </tr>
        </Table>
    </>
  )
}
