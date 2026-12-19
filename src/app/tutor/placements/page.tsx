import Link from 'next/link'
import { CalendarCheck } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { rateLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { PlacementBadge } from '@/components/dashboard/billing-ui'

export default async function TutorPlacementsPage() {
  await requireRole(['tutor'])
  const supabase = await createClient()
  const [catalog, { data }, { data: pending }] = await Promise.all([
    getCatalog(),
    supabase.from('tutor_placements').select('*').order('created_at', { ascending: false }),
    supabase.from('lessons').select('placement_id').eq('status', 'logged'),
  ])
  const rows = data ?? []
  const waiting = new Map<string, number>()
  for (const l of pending ?? []) waiting.set(l.placement_id, (waiting.get(l.placement_id) ?? 0) + 1)

  return (
    <>
      <PageHeader title="Students & lessons" description="Log every lesson after it happens. The parent confirms it, and confirmed lessons are paid to you after the family pays the monthly invoice." />
      {rows.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="No placements yet" description="When the agency places you with a family, the student appears here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((p) => (
            <Link key={p.id} href={`/tutor/placements/${p.id}`} className="card block p-5 transition hover:shadow-lift">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">{p.student_name ?? p.family_name ?? 'Student'}</p>
                  <p className="text-sm text-muted">{p.subject_ids.map((s: number) => nameById(catalog.subjects, s)).join(', ') || '—'}</p>
                </div>
                <PlacementBadge status={p.status} />
              </div>
              <p className="mt-3 text-sm">
                You earn <strong>{money(p.tutor_rate)}</strong> {rateLabel(p.rate_type)} · since {formatDate(p.start_date)}
              </p>
              {p.schedule_note && <p className="mt-1 text-sm text-muted">{p.schedule_note}</p>}
              {(waiting.get(p.id) ?? 0) > 0 && <p className="mt-3 text-sm font-medium text-gold-600">{waiting.get(p.id)} lessons waiting for parent confirmation</p>}
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
