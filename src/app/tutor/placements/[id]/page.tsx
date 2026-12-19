import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, MapPin, Phone } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { addisToday } from '@/lib/billing'
import { rateLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone, telLink } from '@/lib/phone'
import { DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { LessonTable, PlacementBadge, type LessonRow } from '@/components/dashboard/billing-ui'
import { LessonLogForm } from '@/components/dashboard/billing-forms'
import { ProgressReportForm } from '@/components/dashboard/engagement-forms'
import { ProgressReportView, type ReportRow } from '@/components/dashboard/progress-report'
import { ConfirmAction } from '@/components/ui/confirm'
import { deleteProgressReport } from '@/app/actions/engagement'
import { monthsSince } from '@/components/dashboard/billing-ui'

export default async function TutorPlacementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireRole(['tutor'])
  const supabase = await createClient()
  const { data: p } = await supabase.from('tutor_placements').select('*').eq('id', id).maybeSingle()
  if (!p) notFound()
  const [catalog, { data: lessons }, { data: reportRows }] = await Promise.all([
    getCatalog(),
    supabase.from('lessons').select('*').eq('placement_id', id).order('lesson_date', { ascending: false }).limit(200),
    supabase.from('progress_reports').select('*').eq('placement_id', id).order('period_start', { ascending: false }),
  ])
  const reports = (reportRows ?? []) as ReportRow[]
  const reportedMonths = new Set(reports.map((r) => r.period_start.slice(0, 7)))
  const reportMonths = monthsSince(p.start_date, 3).filter((m) => !reportedMonths.has(m))
  const open = p.status === 'trial' || p.status === 'active'

  return (
    <>
      <Link href="/tutor/placements" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All students</Link>
      <PageHeader title={p.student_name ?? p.family_name ?? 'Student'} description={`Placement ${p.reference} · since ${formatDate(p.start_date)}`} actions={<PlacementBadge status={p.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Lesson log">
            <LessonTable lessons={(lessons ?? []) as LessonRow[]} mode="tutor" />
          </Section>
          <Section title="Monthly progress reports" description="Families value a short report every month. Drafts are private until you share them.">
            {p.status !== 'ended' && reportMonths.length > 0 && (
              <details className="mb-5 rounded-2xl bg-sand/40 p-4" open={reports.length === 0}>
                <summary className="cursor-pointer font-semibold">Write a report</summary>
                <div className="mt-4"><ProgressReportForm placementId={p.id} months={reportMonths} /></div>
              </details>
            )}
            <div className="space-y-4">
              {reports.map((r) =>
                r.status === 'draft' ? (
                  <details key={r.id} className="rounded-2xl border border-gold-200 p-4" open>
                    <summary className="cursor-pointer font-semibold">Draft — {r.period_start.slice(0, 7)}</summary>
                    <div className="mt-4"><ProgressReportForm placementId={p.id} report={r} /></div>
                    <div className="mt-3"><ConfirmAction action={deleteProgressReport} values={{ id: r.id }} label="Delete draft" variant="ghost" title="Delete this draft?" confirmLabel="Delete" confirmVariant="danger" /></div>
                  </details>
                ) : (
                  <ProgressReportView key={r.id} report={r} showStatus />
                ),
              )}
              {reports.length === 0 && p.status === 'ended' && <p className="text-sm text-muted">No reports were written.</p>}
            </div>
          </Section>
        </div>
        <aside className="space-y-6">
          {open ? (
            <Section title="Log a lesson" description="Log only lessons that actually happened. False entries lead to removal from the agency.">
              <LessonLogForm placementId={p.id} minDate={p.start_date} today={addisToday()} allowTrial={p.status === 'trial'} />
            </Section>
          ) : (
            <Section title="Lesson logging closed">
              <p className="text-sm text-muted">This placement is {p.status}. Contact the agency if you need to add a lesson.</p>
            </Section>
          )}
          <Section title="Details">
            <DefinitionList
              items={[
                ['Family', p.family_name ?? '—'],
                ['Phone', p.family_phone ? <a key="ph" href={telLink(p.family_phone)!} className="inline-flex items-center gap-1 text-brand-700 hover:underline"><Phone className="size-3.5" /> {formatPhone(p.family_phone)}</a> : '—'],
                ['Area', <span key="a" className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-muted" /> {p.location_name ?? '—'}{p.area_detail ? ` — ${p.area_detail}` : ''}</span>],
                ['Subjects', p.subject_ids.map((s: number) => nameById(catalog.subjects, s)).join(', ') || '—'],
                ['Schedule', p.schedule_note ?? '—'],
                ['You earn', `${money(p.tutor_rate)} ${rateLabel(p.rate_type)}`],
                ['Trial lessons', p.trial_free ? 'Free for the family (not paid)' : 'Billed as normal'],
              ]}
            />
          </Section>
        </aside>
      </div>
    </>
  )
}
