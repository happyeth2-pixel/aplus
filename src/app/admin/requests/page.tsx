import type { Metadata } from 'next'
import Link from 'next/link'
import { ListChecks, Plus, School, Users } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { REQUEST_STATUSES } from '@/lib/constants'
import { formatDate, timeAgo } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { cn } from '@/lib/cn'
import { ButtonLink } from '@/components/ui/button'
import { RequestStatusBadge } from '@/components/dashboard/request-list'
import { SearchBox, StatusTabs, Table, Td, cleanSearch, pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Tutoring requests' }
const PAGE = 25

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; type?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = REQUEST_STATUSES.some((s) => s.value === sp.status) ? sp.status! : sp.status === 'all' ? 'all' : 'open'
  const page = pageFrom(sp)
  const supabase = await createClient()
  const type = sp.type === 'school' || sp.type === 'family' ? sp.type : 'all'
  const BASE = 'id, reference, status, contact_name, contact_phone, grade_id, subject_ids, location_id, source, created_at, updated_at'
  const build = (cols: string, withType: boolean) => {
    let query = supabase.from('tutoring_requests').select(cols, { count: 'exact' })
    if (status === 'open') query = query.in('status', ['new', 'contacted', 'reviewing', 'tutor_proposed', 'parent_confirmed', 'payment_pending'])
    else if (status !== 'all') query = query.eq('status', status)
    if (withType && type !== 'all') query = query.eq('client_type', type)
    const term = cleanSearch(sp.q)
    if (term) {
      const digits = term.replace(/\D/g, '')
      query = query.or(
        [`reference.ilike.%${term}%`, `contact_name.ilike.%${term}%`, withType ? `school_name.ilike.%${term}%` : null, digits.length >= 4 ? `contact_phone.ilike.%${digits.slice(-9)}%` : null].filter(Boolean).join(','),
      )
    }
    return query.order('created_at', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1)
  }
  type Row = { id: string; reference: string; status: string; contact_name: string; contact_phone: string; grade_id: number | null; subject_ids: number[]; location_id: number | null; source: string; created_at: string; client_type?: string; school_name?: string | null; teachers_needed?: number | null }
  const [first, catalog] = await Promise.all([build(`${BASE}, client_type, school_name, teachers_needed`, true), getCatalog()])
  // Before the schools migration runs, the extra columns don't exist: fall back to the basic list.
  const { data, count } = first.error ? await build(BASE, false) : first
  const rows = ((data ?? []) as unknown) as Row[]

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
      <div className="mb-4 flex flex-wrap gap-2">
        {([
          ['all', 'Everyone', ListChecks, 'bg-brand-700'],
          ['family', 'Families', Users, 'bg-c3'],
          ['school', 'Schools', School, 'bg-gold-500'],
        ] as const).map(([v, label, Icon, bg]) => (
          <Link
            key={v}
            href={`/admin/requests?status=${status}&type=${v}`}
            className={cn('inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition', type === v ? `${bg} text-white shadow-md` : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:ring-ink/25')}
          >
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </div>
      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <StatusTabs base="/admin/requests" current={status} tabs={tabs} q={sp.q} extra={{ type }} />
        <SearchBox action="/admin/requests" q={sp.q} placeholder="Reference, name, school or phone…" hidden={{ status, type }} />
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
            <Td>
              {r.client_type === 'school' ? (
                <span className="flex items-center gap-1.5 font-semibold"><Badge tone="amber"><School className="size-3" /> School</Badge> {r.school_name}</span>
              ) : null}
              <span className="font-medium">{r.contact_name}</span><span className="block text-xs text-muted">{formatPhone(r.contact_phone)}</span>
            </Td>
            <Td>{r.client_type === 'school' ? `${r.teachers_needed ?? 1} teacher${(r.teachers_needed ?? 1) > 1 ? 's' : ''}` : nameById(catalog.grades, r.grade_id)}<span className="block max-w-56 truncate text-xs text-muted">{(r.subject_ids as number[]).map((id) => nameById(catalog.subjects, id)).join(', ')}</span></Td>
            <Td>{nameById(catalog.locations, r.location_id)}</Td>
            <Td><RequestStatusBadge status={r.status} /></Td>
            <Td className="text-muted" ><span title={formatDate(r.created_at, true)}>{timeAgo(r.created_at)}</span></Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(p) => `/admin/requests?status=${status}&type=${type}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ''}&page=${p}`} />
    </>
  )
}
