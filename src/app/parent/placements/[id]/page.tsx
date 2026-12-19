import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { getSettings } from '@/lib/settings'
import { rateLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { confirmAllLessons } from '@/app/actions/billing'
import { InlineAction } from '@/components/dashboard/admin-actions'
import { InvoiceList, LessonTable, PlacementBadge, type InvoiceRow, type LessonRow } from '@/components/dashboard/billing-ui'
import { ContactButtons } from '@/components/site/contact'
import { ProgressReportList, type ReportRow } from '@/components/dashboard/progress-report'
import { ReviewForm } from '@/components/dashboard/engagement-forms'
import { ConfirmAction } from '@/components/ui/confirm'
import { Badge } from '@/components/ui/misc'
import { deleteMyReview } from '@/app/actions/engagement'

export default async function ParentPlacementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const { data: p } = await supabase.from('parent_placements').select('*').eq('id', id).maybeSingle()
  if (!p) notFound()
  const [catalog, { site }, { data: lessons }, { data: invoices }, { data: reportRows }, { data: myReview }] = await Promise.all([
    getCatalog(),
    getSettings(),
    supabase.from('lessons').select('*').eq('placement_id', id).order('lesson_date', { ascending: false }).limit(200),
    supabase.from('parent_invoices').select('*').eq('placement_id', id).neq('status', 'cancelled').order('created_at', { ascending: false }),
    supabase.from('progress_reports').select('*').eq('placement_id', id).order('period_start', { ascending: false }),
    supabase.from('reviews').select('id, rating, comment, status').eq('tutor_id', p.tutor_id).eq('parent_id', profile.id).maybeSingle(),
  ])
  const reports = (reportRows ?? []) as ReportRow[]
  // Opening the page marks shared reports as read (RLS + trigger allow only this column).
  if (reports.some((r) => !r.parent_seen_at)) {
    await supabase.from('progress_reports').update({ parent_seen_at: new Date().toISOString() }).eq('placement_id', id).is('parent_seen_at', null)
  }
  const rows = (lessons ?? []) as LessonRow[]
  const toConfirm = rows.filter((l) => l.status === 'logged' && !l.invoice_id).length
  const canReview = rows.some((l) => l.status === 'confirmed')

  return (
    <>
      <Link href="/parent/placements" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All tutors</Link>
      <PageHeader title={`Lessons with ${p.tutor_name}`} description={`Placement ${p.reference}${p.student_name ? ` · for ${p.student_name}` : ''}`} actions={<PlacementBadge status={p.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section
            title="Lessons"
            description="Please confirm lessons that happened, or report a problem. Unconfirmed lessons are reviewed by our office before billing."
            actions={toConfirm > 1 ? <InlineAction action={confirmAllLessons} values={{ placement_id: p.id }} variant="primary">Confirm all {toConfirm}</InlineAction> : null}
          >
            <LessonTable lessons={rows} mode="parent" />
          </Section>
          <section id="reports" className="scroll-mt-24">
            <Section title="Progress reports" description="Your tutor’s monthly notes on how the student is doing.">
              <ProgressReportList reports={reports} empty="Your tutor shares a progress report about once a month." />
            </Section>
          </section>
        </div>
        <aside className="space-y-6">
          <Section title="Details">
            <DefinitionList
              items={[
                ['Tutor', p.tutor_slug ? <Link key="t" href={`/tutors/${p.tutor_slug}`} className="text-brand-700 hover:underline">{p.tutor_name}</Link> : p.tutor_name],
                ['Subjects', p.subject_ids.map((s: number) => nameById(catalog.subjects, s)).join(', ') || '—'],
                ['Fee', `${money(p.parent_rate)} ${rateLabel(p.rate_type)}`],
                ['Schedule', p.schedule_note ?? '—'],
                ['Started', formatDate(p.start_date)],
                ['Trial lesson', p.trial_free ? 'Free' : 'Billed as normal'],
              ]}
            />
          </Section>
          {myReview ? (
            <Section title="Your review">
              <p className="text-gold-500" aria-label={`${myReview.rating} out of 5 stars`}>{'★'.repeat(myReview.rating)}<span className="text-ink/20">{'★'.repeat(5 - myReview.rating)}</span></p>
              {myReview.comment && <p className="mt-2 text-sm">{myReview.comment}</p>}
              <div className="mt-3 flex items-center gap-2">
                <Badge tone={myReview.status === 'approved' ? 'green' : myReview.status === 'rejected' ? 'gray' : 'amber'}>
                  {myReview.status === 'approved' ? 'Published' : myReview.status === 'rejected' ? 'Not published' : 'Waiting for approval'}
                </Badge>
                {myReview.status === 'pending' && <ConfirmAction action={deleteMyReview} values={{ id: myReview.id }} label="Withdraw" variant="ghost" title="Withdraw your review?" confirmLabel="Withdraw" confirmVariant="danger" />}
              </div>
            </Section>
          ) : canReview ? (
            <Section title="Rate your tutor" description="Your review helps other families choose.">
              <ReviewForm tutorId={p.tutor_id} placementId={p.id} tutorName={p.tutor_name} />
            </Section>
          ) : null}
          <Section title="Invoices">
            <InvoiceList invoices={(invoices ?? []) as InvoiceRow[]} hrefBase="/parent/invoices" />
          </Section>
          <Section title="Need help?" description="Problems with the tutor, schedule changes or a replacement — talk to our office.">
            <ContactButtons site={site} size="sm" message={`Hello, I have a question about placement ${p.reference}.`} />
          </Section>
        </aside>
      </div>
    </>
  )
}
