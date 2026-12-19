import type { Metadata } from 'next'
import Link from 'next/link'
import { CreditCard, Plus } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PAYMENT_PURPOSES, PAYMENT_STATUSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { SearchBox, StatusTabs, Table, Td, cleanSearch, pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Payments' }
const PAGE = 25

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['pending', 'approved', 'rejected', 'all'].includes(sp.status ?? '') ? sp.status! : 'pending'
  const page = pageFrom(sp)
  const supabase = await createClient()
  let query = supabase
    .from('payments')
    .select('id, reference, purpose, amount, currency, status, transaction_ref, created_at, payment_methods(name), profiles!payments_payer_id_fkey(full_name, phone)', { count: 'exact' })
  if (status !== 'all') query = query.eq('status', status)
  const term = cleanSearch(sp.q)
  if (term) query = query.or(`reference.ilike.%${term}%,transaction_ref.ilike.%${term}%`)
  const [{ data, count }, totals] = await Promise.all([
    query.order('created_at', { ascending: status === 'pending' }).range((page - 1) * PAGE, page * PAGE - 1),
    supabase.from('payments').select('amount, status'),
  ])
  const sum = (s: string) => (totals.data ?? []).filter((p) => p.status === s).reduce((a, p) => a + Number(p.amount), 0)
  const rows = (data ?? []) as unknown as {
    id: string; reference: string; purpose: string; amount: number; currency: string; status: keyof typeof PAYMENT_STATUSES; transaction_ref: string | null; created_at: string
    payment_methods: { name: string } | null; profiles: { full_name: string; phone: string } | null
  }[]

  return (
    <>
      <PageHeader
        title="Payments"
        description="Never approve a payment from a screenshot alone — confirm it on the bank statement or mobile money account first."
        actions={<ButtonLink href="/admin/payments/new" size="sm"><Plus className="size-4" /> Record payment</ButtonLink>}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-sm text-muted">Waiting for verification</p><p className="mt-1 text-2xl font-bold">{money(sum('pending'))}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Verified (all time)</p><p className="mt-1 text-2xl font-bold text-brand-700">{money(sum('approved'))}</p></div>
        <div className="card p-5"><p className="text-sm text-muted">Rejected</p><p className="mt-1 text-2xl font-bold text-red-700">{money(sum('rejected'))}</p></div>
      </div>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs base="/admin/payments" current={status} q={sp.q} tabs={[{ value: 'pending', label: 'To verify' }, { value: 'approved', label: 'Verified' }, { value: 'rejected', label: 'Rejected' }, { value: 'all', label: 'All' }]} />
        <SearchBox action="/admin/payments" q={sp.q} placeholder="PAY- or transaction ref…" hidden={{ status }} />
      </div>
      <Table head={['Reference', 'Payer', 'For', 'Amount', 'Method / ref', 'Status', 'Date']} empty={rows.length === 0 ? <EmptyState icon={CreditCard} title="No payments" className="m-4 border-0" /> : null}>
        {rows.map((p) => (
          <tr key={p.id} className="hover:bg-sand/30">
            <Td><Link href={`/admin/payments/${p.id}`} className="font-mono font-semibold text-brand-700 hover:underline">{p.reference}</Link></Td>
            <Td>{p.profiles?.full_name ?? '—'}<span className="block text-xs text-muted">{formatPhone(p.profiles?.phone)}</span></Td>
            <Td>{PAYMENT_PURPOSES[p.purpose]}</Td>
            <Td className="font-semibold tabular-nums">{money(p.amount, p.currency)}</Td>
            <Td>{p.payment_methods?.name ?? '—'}<span className="block font-mono text-xs text-muted">{p.transaction_ref ?? ''}</span></Td>
            <Td><Badge tone={PAYMENT_STATUSES[p.status].tone}>{PAYMENT_STATUSES[p.status].label}</Badge></Td>
            <Td className="text-muted">{formatDate(p.created_at)}</Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(n) => `/admin/payments?status=${status}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ''}&page=${n}`} />
    </>
  )
}
