import Link from 'next/link'
import { BadgeCheck, GraduationCap } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { APPLICATION_STATUSES } from '@/lib/constants'
import { formatDate, photoUrl } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { Avatar, Badge, EmptyState, Pagination } from '@/components/ui/misc'
import { SearchBox, StatusTabs, Table, Td, cleanSearch } from './admin-ui'

const PAGE = 25

export async function TutorAdminList({
  base,
  statuses,
  current,
  q,
  page,
}: {
  base: string
  statuses: { value: string; label: string }[]
  current: string
  q?: string
  page: number
}) {
  const supabase = await createClient()
  let query = supabase
    .from('tutors')
    .select('id, first_name, last_name, institution, application_status, is_verified, is_published, is_sample, photo_path, submitted_at, created_at, profiles!tutors_id_fkey(phone, status)', { count: 'exact' })
    .eq('application_status', current)
  const term = cleanSearch(q)
  if (term) query = query.or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,institution.ilike.%${term}%`)
  query = query.order(current === 'pending' ? 'submitted_at' : 'created_at', { ascending: current === 'pending' }).range((page - 1) * PAGE, page * PAGE - 1)
  const { data, count, error } = await query
  const rows = (data ?? []) as unknown as {
    id: string
    first_name: string
    last_name: string
    institution: string | null
    application_status: keyof typeof APPLICATION_STATUSES
    is_verified: boolean
    is_published: boolean
    is_sample: boolean
    photo_path: string | null
    submitted_at: string | null
    created_at: string
    profiles: { phone: string; status: string } | null
  }[]

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs base={base} current={current} tabs={statuses} q={q} />
        <SearchBox action={base} q={q} placeholder="Search name or university…" hidden={{ status: current }} />
      </div>
      {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Could not load tutors.</p>}
      <Table
        head={['Tutor', 'Phone', 'Status', 'Public', current === 'pending' ? 'Submitted' : 'Joined']}
        empty={rows.length === 0 ? <EmptyState icon={GraduationCap} title="Nothing here" description={q ? 'No tutors match your search.' : 'No tutors with this status.'} className="m-4 border-0" /> : null}
      >
        {rows.map((t) => {
          const st = APPLICATION_STATUSES[t.application_status]
          const name = `${t.first_name} ${t.last_name}`.trim() || 'Unnamed tutor'
          return (
            <tr key={t.id} className="hover:bg-sand/30">
              <Td>
                <Link href={`/admin/tutors/${t.id}`} className="flex items-center gap-3">
                  <Avatar src={photoUrl(t.photo_path)} name={name} size={36} />
                  <span>
                    <span className="flex items-center gap-1.5 font-semibold hover:text-brand-700">
                      {name} {t.is_verified && <BadgeCheck className="size-4 text-brand-600" />}
                    </span>
                    <span className="text-xs text-muted">{t.institution ?? '—'}</span>
                  </span>
                </Link>
              </Td>
              <Td>{formatPhone(t.profiles?.phone)}{t.profiles?.status === 'suspended' && <Badge tone="red" className="ml-2">Suspended</Badge>}</Td>
              <Td><Badge tone={st.tone}>{st.label}</Badge>{t.is_sample && <Badge tone="amber" className="ml-1">Demo</Badge>}</Td>
              <Td>{t.is_published ? <Badge tone="green">Published</Badge> : <span className="text-muted">Hidden</span>}</Td>
              <Td className="text-muted">{formatDate(current === 'pending' ? t.submitted_at : t.created_at)}</Td>
            </tr>
          )
        })}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(p) => `${base}?status=${current}${q ? `&q=${encodeURIComponent(q)}` : ''}&page=${p}`} />
    </>
  )
}
