import type { Metadata } from 'next'
import Link from 'next/link'
import { Handshake } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileMap } from '@/lib/billing'
import { PLACEMENT_STATUSES, rateLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { SearchBox, StatusTabs, Table, Td, cleanSearch, pageFrom } from '@/components/dashboard/admin-ui'
import { PlacementBadge } from '@/components/dashboard/billing-ui'

export const metadata: Metadata = { title: 'Placements' }
const PAGE = 25

export default async function AdminPlacementsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['open', 'trial', 'active', 'paused', 'ended', 'all'].includes(sp.status ?? '') ? sp.status! : 'open'
  const page = pageFrom(sp)
  const supabase = await createClient()
  let query = supabase
    .from('placements')
    .select('id, reference, parent_id, student_name, rate_type, parent_rate, status, start_date, tutors(first_name, last_name)', { count: 'exact' })
  if (status === 'open') query = query.in('status', ['trial', 'active', 'paused'])
  else if (status !== 'all') query = query.eq('status', status)
  const term = cleanSearch(sp.q)
  if (term) query = query.or(`reference.ilike.%${term}%,student_name.ilike.%${term}%`)
  const [{ data, count }, { data: pending }] = await Promise.all([
    query.order('created_at', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1),
    supabase.from('lessons').select('placement_id, status').in('status', ['logged', 'disputed']).is('invoice_id', null),
  ])
  const rows = (data ?? []) as unknown as {
    id: string; reference: string; parent_id: string | null; student_name: string | null; rate_type: string; parent_rate: number; status: string; start_date: string
    tutors: { first_name: string; last_name: string } | null
  }[]
  const parents = await profileMap(supabase, rows.map((r) => r.parent_id))
  const counts = new Map<string, { logged: number; disputed: number }>()
  for (const l of pending ?? []) {
    const c = counts.get(l.placement_id) ?? { logged: 0, disputed: 0 }
    c[l.status as 'logged' | 'disputed']++
    counts.set(l.placement_id, c)
  }

  return (
    <>
      <PageHeader
        title="Placements & lessons"
        description="A placement is created from a tutoring request once the family confirms the tutor. Open a request to create one."
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs
          base="/admin/placements"
          current={status}
          q={sp.q}
          tabs={[{ value: 'open', label: 'Open' }, ...Object.entries(PLACEMENT_STATUSES).map(([value, s]) => ({ value, label: s.label })), { value: 'all', label: 'All' }]}
        />
        <SearchBox action="/admin/placements" q={sp.q} placeholder="PLC- or student…" hidden={{ status }} />
      </div>
      <Table head={['Reference', 'Family', 'Tutor', 'Fee', 'Lessons', 'Status', 'Since']} empty={rows.length === 0 ? <EmptyState icon={Handshake} title="No placements" className="m-4 border-0" /> : null}>
        {rows.map((p) => {
          const c = counts.get(p.id)
          return (
            <tr key={p.id} className="hover:bg-sand/30">
              <Td><Link href={`/admin/placements/${p.id}`} className="font-mono font-semibold text-brand-700 hover:underline">{p.reference}</Link></Td>
              <Td>{p.parent_id ? parents.get(p.parent_id)?.full_name ?? '—' : 'Guest family'}{p.student_name && <span className="block text-xs text-muted">Student: {p.student_name}</span>}</Td>
              <Td>{p.tutors ? `${p.tutors.first_name} ${p.tutors.last_name}` : '—'}</Td>
              <Td className="tabular-nums">{money(p.parent_rate)} <span className="text-xs text-muted">{rateLabel(p.rate_type)}</span></Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {c?.logged ? <Badge tone="amber">{c.logged} to confirm</Badge> : null}
                  {c?.disputed ? <Badge tone="red">{c.disputed} disputed</Badge> : null}
                  {!c && <span className="text-muted">—</span>}
                </div>
              </Td>
              <Td><PlacementBadge status={p.status} /></Td>
              <Td className="text-muted">{formatDate(p.start_date)}</Td>
            </tr>
          )
        })}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(n) => `/admin/placements?status=${status}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ''}&page=${n}`} />
    </>
  )
}
