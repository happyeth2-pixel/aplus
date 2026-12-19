import { Briefcase, Phone } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/catalog'
import { availabilityLabel } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { formatPhone, telLink } from '@/lib/phone'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { RequestStatusBadge } from '@/components/dashboard/request-list'

interface Assignment {
  id: string
  reference: string
  status: string
  grade_name: string | null
  subject_ids: number[]
  location_name: string | null
  area_detail: string | null
  sessions_per_week: number | null
  preferred_times: string[]
  student_name: string | null
  contact_name: string | null
  contact_phone: string | null
  updated_at: string
}

export default async function AssignmentsPage() {
  await requireRole(['tutor'])
  const supabase = await createClient()
  const [catalog, { data }] = await Promise.all([getCatalog(), supabase.from('tutor_assignments').select('*').order('updated_at', { ascending: false })])
  const rows = (data ?? []) as Assignment[]
  const subjects = new Map(catalog.subjects.map((s) => [s.id, s.name]))
  return (
    <>
      <PageHeader title="Assignments" description="Families the agency has matched you with. Family contact details appear once tutoring is active." />
      {rows.length === 0 ? (
        <EmptyState icon={Briefcase} title="No assignments yet" description="When our team proposes you to a family, the request will appear here and we will call you." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {rows.map((a) => (
            <article key={a.id} className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-sm font-semibold">{a.reference}</span>
                <RequestStatusBadge status={a.status} />
              </div>
              <h2 className="mt-3 font-sans text-lg font-semibold">
                {a.grade_name ?? 'Grade —'} · {a.subject_ids.map((id) => subjects.get(id)).filter(Boolean).join(', ')}
              </h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex gap-2"><dt className="text-muted">Student:</dt><dd>{a.student_name ?? '—'}</dd></div>
                <div className="flex gap-2"><dt className="text-muted">Area:</dt><dd>{a.location_name ?? '—'}{a.area_detail ? ` — ${a.area_detail}` : ''}</dd></div>
                <div className="flex gap-2"><dt className="text-muted">Schedule:</dt><dd>{a.sessions_per_week ? `${a.sessions_per_week}×/week` : '—'}{a.preferred_times.length ? ` · ${a.preferred_times.map(availabilityLabel).join(', ')}` : ''}</dd></div>
                <div className="flex gap-2"><dt className="text-muted">Updated:</dt><dd>{formatDate(a.updated_at)}</dd></div>
              </dl>
              {a.contact_phone && (
                <a href={telLink(a.contact_phone)!} className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">
                  <Phone className="size-4" /> {a.contact_name} · {formatPhone(a.contact_phone)}
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  )
}
