import type { Metadata } from 'next'
import Link from 'next/link'
import { ListChecks, Plus } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { REQUEST_STATUSES } from '@/lib/constants'
import { formatDate, timeAgo } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { RequestStatusBadge } from '@/components/dashboard/request-list'
import { SearchBox, StatusTabs, Table, Td, cleanSearch, pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Tutoring requests' }
const PAGE = 25

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = REQUEST_STATUSES.some((s) => s.value === sp.status) ? sp.status! : sp.status === 'all' ? 'all' : 'open'
  const page = pageFrom(sp)
  const supabase = await createClient()
  let query = supabase
    .from('tutoring_requests')
    .select('id, reference, status, contact_name, contact_phone, grade_id, subject_ids, location_id, source, created_at, updated_at', { count: 'exact' })
  if (status === 'open') query = query.in('status', ['new', 'contacted', 'reviewing', 'tutor_proposed', 'parent_confirmed', 'payment_pending'])
  else if (status !== 'all') query = query.eq('status', status)
  const term = cleanSearch(sp.q)
  if (term) {
    const digits = term.replace(/\D/g, '')
    query = query.or(
      [`reference.ilike.%${term}%`, `contact_name.ilike.%${term}%`, digits.length >= 4 ? `contact_phone.ilike.%${digits.slice(-9)}%` : null].filter(Boolean).join(','),
    )
  }
  const [{ data, count }, catalog] = await Promise.all([
    query.order('created_at', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1),
    getCatalog(),
  ])
  const rows = data ?? []

  const tabs = [
    { value: 'open', label: 'Open' },
    { value: 'new', label: 'New' },
    { value: 'tutor_proposed', label: 'Proposed' },
    { value: 'payment_pending', label: 'Payment' },
    { value: 'active', label: 'Active' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'all', label: 'All' },
  ]

  return (
    <>
      <PageHeader
        title="Tutoring requests"
        description="Call new requests first. Every status change is logged and the parent is notified."
        actions={<ButtonLink href="/admin/requests/new" size="sm"><Plus className="size-4" /> Phone / walk-in request</ButtonLink>}
      />
      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <StatusTabs base="/admin/requests" current={status} tabs={tabs} q={sp.q} />
        <SearchBox action="/admin/requests" q={sp.q} placeholder="Reference, name or phone…" hidden={{ status }} />
      </div>
      <Table
        head={['Reference', 'Contact', 'Student need', 'Area', 'Status', 'Received']}
        empty={rows.length === 0 ? <EmptyState icon={ListChecks} title="No requests" className="m-4 border-0" /> : null}
      >
        {rows.map((r) => (
          <tr key={r.id} className="hover:bg-sand/30">
            <Td>
              <Link href={`/admin/requests/${r.id}`} className="font-mono font-semibold text-brand-700 hover:underline">{r.reference}</Link>
              {r.source !== 'web' && <span className="ml-1.5 text-xs text-muted">({r.source})</span>}
            </Td>
            <Td><span className="font-medium">{r.contact_name}</span><span className="block text-xs text-muted">{formatPhone(r.contact_phone)}</span></Td>
            <Td>{nameById(catalog.grades, r.grade_id)}<span className="block max-w-56 truncate text-xs text-muted">{(r.subject_ids as number[]).map((id) => nameById(catalog.subjects, id)).join(', ')}</span></Td>
            <Td>{nameById(catalog.locations, r.location_id)}</Td>
            <Td><RequestStatusBadge status={r.status} /></Td>
            <Td className="text-muted" ><span title={formatDate(r.created_at, true)}>{timeAgo(r.created_at)}</span></Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(p) => `/admin/requests?status=${status}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ''}&page=${p}`} />
    </>
  )
}
