import type { Metadata } from 'next'
import Link from 'next/link'
import { ReceiptText } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileMap, sumBy } from '@/lib/billing'
import { periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { SearchBox, StatusTabs, Table, Td, cleanSearch, pageFrom } from '@/components/dashboard/admin-ui'
import { InvoiceBadge } from '@/components/dashboard/billing-ui'

export const metadata: Metadata = { title: 'Invoices' }
const PAGE = 25

export default async function AdminInvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['issued', 'paid', 'cancelled', 'all'].includes(sp.status ?? '') ? sp.status! : 'issued'
  const page = pageFrom(sp)
  const supabase = await createClient()
  let query = supabase
    .from('invoices')
    .select('id, reference, kind, parent_id, period_start, total, paid_amount, commission_amount, status, due_date, created_at, placements(reference, student_name), tutors(first_name, last_name)', { count: 'exact' })
  if (status !== 'all') query = query.eq('status', status)
  const term = cleanSearch(sp.q)
  if (term) query = query.ilike('reference', `%${term}%`)
  const [{ data, count }, { data: open }] = await Promise.all([
    query.order('created_at', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1),
    supabase.from('invoices').select('total, paid_amount, due_date').eq('status', 'issued'),
  ])
  const rows = (data ?? []) as unknown as {
    id: string; reference: string; kind: string; parent_id: string | null; period_start: string | null; total: number; paid_amount: number; commission_amount: number; status: string; due_date: string | null; created_at: string
    placements: { reference: string; student_name: string | null } | null; tutors: { first_name: string; last_name: string } | null
  }[]
  const parents = await profileMap(supabase, rows.map((r) => r.parent_id))
  const today = new Date().toISOString().slice(0, 10)
  const outstanding = sumBy(open ?? [], (i) => Number(i.total) - Number(i.paid_amount))
  const overdue = sumBy((open ?? []).filter((i) => i.due_date && i.due_date < today), (i) => Number(i.total) - Number(i.paid_amount))

  return (
    <>
      <PageHeader title="Invoices" description="Generate invoices from a placement. Families pay with the usual payment methods and every payment is verified by staff." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><p className="text-sm text-muted">Outstanding</p><p className="mt-1 text-2xl font-bold">{money(outstanding)}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Overdue</p><p className="mt-1 text-2xl font-bold text-red-700">{money(overdue)}</p></div>
      </div>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs base="/admin/invoices" current={status} q={sp.q} tabs={[{ value: 'issued', label: 'Unpaid' }, { value: 'paid', label: 'Paid' }, { value: 'cancelled', label: 'Cancelled' }, { value: 'all', label: 'All' }]} />
        <SearchBox action="/admin/invoices" q={sp.q} placeholder="INV-…" hidden={{ status }} />
      </div>
      <Table head={['Invoice', 'Family', 'Tutor', 'For', 'Total', 'Paid', 'Status', 'Due']} empty={rows.length === 0 ? <EmptyState icon={ReceiptText} title="No invoices" className="m-4 border-0" /> : null}>
        {rows.map((i) => (
          <tr key={i.id} className="hover:bg-sand/30">
            <Td><Link href={`/admin/invoices/${i.id}`} className="font-mono font-semibold text-brand-700 hover:underline">{i.reference}</Link><span className="block text-xs text-muted">{i.placements?.reference}</span></Td>
            <Td>{i.parent_id ? parents.get(i.parent_id)?.full_name ?? '—' : 'Guest'}{i.placements?.student_name && <span className="block text-xs text-muted">{i.placements.student_name}</span>}</Td>
            <Td>{i.tutors ? `${i.tutors.first_name} ${i.tutors.last_name}` : '—'}</Td>
            <Td>{i.kind === 'placement_fee' ? 'Placement fee' : periodLabel(i.period_start)}</Td>
            <Td className="font-semibold tabular-nums">{money(i.total)}</Td>
            <Td className="tabular-nums">{money(i.paid_amount)}</Td>
            <Td><InvoiceBadge status={i.status} dueDate={i.due_date} /></Td>
            <Td className="text-muted">{formatDate(i.due_date)}</Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(n) => `/admin/invoices?status=${status}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ''}&page=${n}`} />
    </>
  )
}
