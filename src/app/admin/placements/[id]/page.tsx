import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getBusinessSettings } from '@/lib/settings'
import { getCatalog, nameById } from '@/lib/catalog'
import { profileMap, sumBy } from '@/lib/billing'
import { rateLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { adminConfirmAllLessons } from '@/app/actions/billing'
import { InlineAction } from '@/components/dashboard/admin-actions'
import { InvoiceList, LessonTable, PlacementBadge, monthsSince, type InvoiceRow, type LessonRow } from '@/components/dashboard/billing-ui'
import { GenerateInvoiceForm, PlacementEditForm, PlacementFeeForm } from '@/components/dashboard/billing-forms'
import { AdminNotes } from '@/components/dashboard/admin-notes'
import { ProgressReportList, type ReportRow } from '@/components/dashboard/progress-report'

export const metadata: Metadata = { title: 'Placement' }

export default async function AdminPlacementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin()
  const supabase = await createClient()
  const { data: pl } = await supabase.from('placements').select('*, tutors(first_name, last_name), tutoring_requests(reference)').eq('id', id).maybeSingle()
  if (!pl) notFound()
  const [catalog, business, { data: lessons }, { data: invoices }, people, { data: reports }] = await Promise.all([
    getCatalog(),
    getBusinessSettings(),
    supabase.from('lessons').select('*').eq('placement_id', id).order('lesson_date', { ascending: false }).limit(200),
    supabase.from('invoices').select('id, reference, kind, period_start, total, paid_amount, status, due_date, created_at, commission_amount, tutor_amount').eq('placement_id', id).order('created_at', { ascending: false }),
    profileMap(supabase, [pl.parent_id, pl.tutor_id]),
    supabase.from('progress_reports').select('*').eq('placement_id', id).order('period_start', { ascending: false }),
  ])
  const tutor = pl.tutors as { first_name: string; last_name: string } | null
  const request = pl.tutoring_requests as { reference: string } | null
  const parent = pl.parent_id ? people.get(pl.parent_id) : null
  const lessonRows = (lessons ?? []) as LessonRow[]
  const toConfirm = lessonRows.filter((l) => l.status === 'logged' && !l.invoice_id).length
  const live = (invoices ?? []).filter((i) => i.status !== 'cancelled')

  // Unbilled confirmed hours per month, to help choose what to invoice.
  const months = monthsSince(pl.start_date).map((m) => ({
    value: m,
    unbilledHours: sumBy(
      lessonRows.filter((l) => l.status === 'confirmed' && !l.invoice_id && l.lesson_date.startsWith(m) && !(l.is_trial && pl.trial_free)),
      (l) => l.hours,
    ),
  }))

  return (
    <>
      <Link href="/admin/placements" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All placements</Link>
      <PageHeader
        title={`Placement ${pl.reference}`}
        description={<>Started {formatDate(pl.start_date)}{request && <> · from request <Link href={`/admin/requests/${pl.request_id}`} className="font-medium text-brand-700 hover:underline">{request.reference}</Link></>}</>}
        actions={<PlacementBadge status={pl.status} />}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Section title="Summary">
            <DefinitionList
              items={[
                ['Family', parent ? <Link key="p" href={`/admin/parents/${pl.parent_id}`} className="text-brand-700 hover:underline">{parent.full_name} · {formatPhone(parent.phone)}</Link> : 'Guest family (no account) — invoices cannot be paid online'],
                ['Student', pl.student_name ?? '—'],
                ['Subjects', (pl.subject_ids as number[]).map((s) => nameById(catalog.subjects, s)).join(', ') || '—'],
                ['Tutor', <Link key="t" href={`/admin/tutors/${pl.tutor_id}`} className="text-brand-700 hover:underline">{tutor ? `${tutor.first_name} ${tutor.last_name}` : '—'}</Link>],
                ['Parent pays', `${money(pl.parent_rate)} ${rateLabel(pl.rate_type)}`],
                ['Commission', pl.commission_type === 'percent' ? `${Number(pl.commission_value)}%` : `${money(pl.commission_value)} per invoice`],
                ['Schedule', pl.schedule_note ?? '—'],
                ['Billed so far', `${money(sumBy(live, (i) => i.total))} · collected ${money(sumBy(live, (i) => i.paid_amount))} · agency share ${money(sumBy(live, (i) => i.commission_amount))}`],
              ]}
            />
          </Section>

          <Section
            title="Lessons"
            description="Logged by the tutor, confirmed by the parent (or by you after checking with the family)."
            actions={toConfirm > 0 ? <InlineAction action={adminConfirmAllLessons} values={{ placement_id: pl.id }}>Confirm all {toConfirm}</InlineAction> : null}
          >
            <LessonTable lessons={lessonRows} mode="admin" />
          </Section>

          <Section title="Progress reports" description="Written by the tutor. Drafts are not visible to the family.">
            <ProgressReportList reports={(reports ?? []) as ReportRow[]} showStatus empty="The tutor has not written a report yet." />
          </Section>

          <Section title="Invoices">
            <InvoiceList
              invoices={(invoices ?? []) as InvoiceRow[]}
              hrefBase="/admin/invoices"
            />
          </Section>
        </div>

        <aside className="space-y-6">
          {pl.status !== 'ended' && (
            <Section title="Generate monthly invoice">
              <GenerateInvoiceForm placementId={pl.id} rateType={pl.rate_type} months={months} />
            </Section>
          )}
          <Section title="Placement settings" description="Changes apply to invoices generated after saving.">
            <PlacementEditForm placement={pl} />
          </Section>
          <Section title="One-time placement fee">
            <PlacementFeeForm placementId={pl.id} defaultAmount={business.placement_fee_amount} />
          </Section>
          <AdminNotes entity="placement" entityId={pl.id} />
        </aside>
      </div>
    </>
  )
}
