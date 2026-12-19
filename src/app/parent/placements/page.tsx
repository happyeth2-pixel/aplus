import Link from 'next/link'
import { CalendarCheck } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { rateLabel } from '@/lib/constants'
import { formatDate, money, photoUrl } from '@/lib/format'
import { Avatar, EmptyState, PageHeader } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { PlacementBadge } from '@/components/dashboard/billing-ui'

export default async function ParentPlacementsPage() {
  await requireRole(['parent'])
  const supabase = await createClient()
  const [catalog, { data }, { data: pending }] = await Promise.all([
    getCatalog(),
    supabase.from('parent_placements').select('*').order('created_at', { ascending: false }),
    supabase.from('lessons').select('placement_id').eq('status', 'logged').is('invoice_id', null),
  ])
  const rows = data ?? []
  const toConfirm = new Map<string, number>()
  for (const l of pending ?? []) toConfirm.set(l.placement_id, (toConfirm.get(l.placement_id) ?? 0) + 1)

  return (
    <>
      <PageHeader title="Tutors & lessons" description="Confirm each lesson the tutor logs. Only confirmed lessons are billed." />
      {rows.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="No active tutoring yet" description="Once you confirm a tutor with our office, the placement and its lessons appear here." action={<ButtonLink href="/request" size="sm">Request a tutor</ButtonLink>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((p) => (
            <Link key={p.id} href={`/parent/placements/${p.id}`} className="card flex gap-4 p-5 transition hover:shadow-lift">
              <Avatar src={photoUrl(p.tutor_photo)} name={p.tutor_name} size={56} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-lg font-semibold">{p.tutor_name}</p>
                  <PlacementBadge status={p.status} />
                </div>
                <p className="text-sm text-muted">{p.student_name ? `For ${p.student_name} · ` : ''}{p.subject_ids.map((s: number) => nameById(catalog.subjects, s)).join(', ')}</p>
                <p className="mt-2 text-sm">{money(p.parent_rate)} {rateLabel(p.rate_type)} · since {formatDate(p.start_date)}</p>
                {(toConfirm.get(p.id) ?? 0) > 0 && <p className="mt-2 text-sm font-semibold text-gold-600">{toConfirm.get(p.id)} lessons to confirm →</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
