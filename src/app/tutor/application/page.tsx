import { CheckCircle2, Circle, FileText, Trash2 } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { getCatalog } from '@/lib/catalog'
import { getSettings } from '@/lib/settings'
import { loadOwnTutor } from '@/lib/tutor-data'
import { createClient } from '@/lib/supabase/server'
import { documentLabel, PAYMENT_STATUSES } from '@/lib/constants'
import { formatDate, money, photoUrl } from '@/lib/format'
import { saveTutorProfile, deleteDocument } from '@/app/actions/tutor'
import { Badge, PageHeader, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { TutorProfileForm } from '@/components/dashboard/tutor-profile-form'
import { SubmitApplicationButton } from '@/components/dashboard/submit-application'
import { DocumentUpload, PhotoUpload } from '@/components/upload'
import { PaymentForm } from '@/components/payment-form'
import type { PaymentMethod } from '@/lib/types'

export default async function TutorApplicationPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const [{ welcome }, catalog, { pricing }, data, { data: methods }] = await Promise.all([
    searchParams,
    getCatalog(),
    getSettings(),
    loadOwnTutor(profile.id),
    supabase.from('payment_methods').select('*').eq('is_active', true).order('sort_order'),
  ])
  const { tutor, documents, checklist, feeRequired, feePayment, registration } = data
  const editable = ['draft', 'needs_correction', 'approved'].includes(tutor.application_status)
  const canSubmit = ['draft', 'needs_correction'].includes(tutor.application_status)
  const ready = checklist.every((c) => c.done)

  return (
    <>
      <PageHeader
        title={tutor.application_status === 'approved' ? 'My profile' : 'My application'}
        description={
          tutor.application_status === 'approved'
            ? 'Keep your profile and availability up to date. Changes appear on your public profile.'
            : 'Fill in every section, upload your documents and submit for review.'
        }
      />

      {welcome && (
        <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50 p-5 text-brand-900">
          <p className="font-semibold">Account created — welcome!</p>
          <p className="mt-1 text-sm">Complete the steps below. You can save and come back any time; your application is only sent when you press “Submit”.</p>
        </div>
      )}
      {tutor.application_status === 'needs_correction' && tutor.correction_notes && (
        <div className="mb-6 rounded-2xl border border-gold-300 bg-gold-50 p-5">
          <p className="font-semibold">Corrections requested by our team</p>
          <p className="mt-1 text-sm whitespace-pre-line">{tutor.correction_notes}</p>
        </div>
      )}
      {tutor.application_status === 'pending' && (
        <div className="mb-6 rounded-2xl border border-gold-200 bg-gold-50 p-5 text-sm">
          Your application is being reviewed, so it is locked for editing. If you need to change something, please call our office.
        </div>
      )}
      {!registration.tutor_applications_open && canSubmit && (
        <div className="mb-6 rounded-2xl border border-ink/10 bg-white p-5 text-sm text-muted">Applications are temporarily closed. You can keep preparing your profile and submit when they reopen.</div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title="Profile photo">
            {editable ? (
              <PhotoUpload userId={profile.id} currentUrl={photoUrl(tutor.photo_path)} name={`${tutor.first_name} ${tutor.last_name}`} />
            ) : (
              <p className="text-sm text-muted">{tutor.photo_path ? 'Photo uploaded.' : 'No photo.'}</p>
            )}
          </Section>

          <Section title="Profile details">
            <TutorProfileForm
              action={saveTutorProfile}
              defaults={{ ...tutor, subjectIds: data.subjectIds, gradeIds: data.gradeIds, locationIds: data.locationIds }}
              subjects={catalog.subjects}
              grades={catalog.grades}
              locations={catalog.locations}
              disabled={!editable}
            />
          </Section>

          <Section title="Verification documents" description="Upload a government or student ID and your education documents. They are private and only seen by our verification team.">
            {documents.length > 0 && (
              <ul className="mb-4 divide-y divide-ink/8">
                {documents.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-3">
                    <FileText className="size-5 text-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{documentLabel(d.doc_type)}</p>
                      <p className="truncate text-xs text-muted">{d.title ?? 'Uploaded'} · {formatDate(d.created_at)}</p>
                      {d.status === 'rejected' && d.admin_comment && <p className="text-xs text-red-700">{d.admin_comment}</p>}
                    </div>
                    <Badge tone={d.status === 'approved' ? 'green' : d.status === 'rejected' ? 'red' : 'gray'}>
                      {d.status === 'approved' ? 'Verified' : d.status === 'rejected' ? 'Rejected' : 'Not yet checked'}
                    </Badge>
                    {editable && d.status !== 'approved' && (
                      <ConfirmAction action={deleteDocument} values={{ id: d.id }} label={<Trash2 className="size-4" />} variant="ghost" confirmVariant="danger" title="Remove this document?" confirmLabel="Remove" />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {editable ? <DocumentUpload userId={profile.id} /> : null}
          </Section>

          {feeRequired && (
            <Section title="Registration fee" description="Required before submitting your application.">
              {feePayment ? (
                <div className="flex items-center justify-between rounded-xl bg-sand/50 p-4">
                  <div>
                    <p className="font-semibold">{money(feePayment.amount, feePayment.currency)} · {feePayment.reference}</p>
                    <p className="text-sm text-muted">Submitted {formatDate(feePayment.created_at)}</p>
                  </div>
                  <Badge tone={PAYMENT_STATUSES[feePayment.status].tone}>{PAYMENT_STATUSES[feePayment.status].label}</Badge>
                </div>
              ) : (
                <PaymentForm userId={profile.id} purpose="tutor_registration" amount={registration.tutor_fee_amount} currency={pricing.currency} methods={(methods ?? []) as PaymentMethod[]} />
              )}
            </Section>
          )}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Section title="Checklist">
            <ul className="space-y-2.5">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-center gap-2.5 text-sm">
                  {c.done ? <CheckCircle2 className="size-5 text-brand-600" /> : <Circle className="size-5 text-ink/25" />}
                  <span className={c.done ? '' : 'text-muted'}>{c.label}</span>
                </li>
              ))}
            </ul>
            {canSubmit && (
              <div className="mt-6 border-t border-ink/8 pt-5">
                <SubmitApplicationButton ready={ready && registration.tutor_applications_open} />
              </div>
            )}
          </Section>
        </aside>
      </div>
    </>
  )
}
