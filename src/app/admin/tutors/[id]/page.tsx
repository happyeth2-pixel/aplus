import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, BadgeCheck, ExternalLink, FileText, Phone } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/catalog'
import { APPLICATION_STATUSES, PAYMENT_PURPOSES, PAYMENT_STATUSES, documentLabel } from '@/lib/constants'
import { formatDate, money, photoUrl } from '@/lib/format'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { adminSaveTutor, resetPassword, reviewApplication, reviewDocument, setAccountStatus, setTutorFlag } from '@/app/actions/admin'
import { Avatar, Badge, DefinitionList, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { ApplicationReview, InlineAction } from '@/components/dashboard/admin-actions'
import { AdminNotes } from '@/components/dashboard/admin-notes'
import { TutorProfileForm } from '@/components/dashboard/tutor-profile-form'
import { WhatsAppIcon } from '@/components/site/contact'
import { RequestStatusBadge } from '@/components/dashboard/request-list'
import type { Payment, Profile, Tutor, TutorDocument } from '@/lib/types'

export default async function AdminTutorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin()
  const supabase = await createClient()
  const [{ data: t }, { data: p }, catalog, docsRes, subj, grd, loc, pays, reqs] = await Promise.all([
    supabase.from('tutors').select('*').eq('id', id).maybeSingle(),
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    getCatalog(),
    supabase.from('tutor_documents').select('*').eq('tutor_id', id).order('created_at'),
    supabase.from('tutor_subjects').select('subject_id').eq('tutor_id', id),
    supabase.from('tutor_grades').select('grade_id').eq('tutor_id', id),
    supabase.from('tutor_locations').select('location_id').eq('tutor_id', id),
    supabase.from('payments').select('*').eq('payer_id', id).order('created_at', { ascending: false }),
    supabase.from('tutoring_requests').select('id, reference, status, created_at').eq('assigned_tutor_id', id).order('created_at', { ascending: false }).limit(20),
  ])
  if (!t || !p) notFound()
  const tutor = t as Tutor
  const profile = p as Profile
  const docs = (docsRes.data ?? []) as TutorDocument[]
  const payments = (pays.data ?? []) as Payment[]

  // Short-lived signed links: documents stay private in storage.
  const signed = await Promise.all(
    docs.map(async (d) => {
      const { data } = await supabase.storage.from('tutor-documents').createSignedUrl(d.file_path, 600)
      return data?.signedUrl ?? null
    }),
  )
  const status = APPLICATION_STATUSES[tutor.application_status]
  const name = `${tutor.first_name} ${tutor.last_name}`.trim() || profile.full_name
  const subjectNames = (subj.data ?? []).map((r) => catalog.subjects.find((s) => s.id === r.subject_id)?.name).filter(Boolean)
  const docsPending = docs.filter((d) => d.status === 'pending').length
  const back = tutor.application_status === 'approved' ? '/admin/tutors' : '/admin/applications'

  return (
    <>
      <Link href={back} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Back</Link>
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar src={photoUrl(tutor.photo_path)} name={name} size={80} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold sm:text-3xl">{name}</h1>
            <Badge tone={status.tone}>{status.label}</Badge>
            {tutor.is_verified && <Badge tone="green"><BadgeCheck className="size-3.5" /> Verified</Badge>}
            {tutor.is_published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}
            {profile.status === 'suspended' && <Badge tone="red">Account suspended</Badge>}
            {tutor.is_sample && <Badge tone="amber">Demo data</Badge>}
          </div>
          <p className="mt-1 text-muted">{[tutor.education_level, tutor.institution].filter(Boolean).join(' · ') || 'No education details yet'}</p>
          <p className="mt-0.5 text-sm text-muted">{subjectNames.join(', ') || 'No subjects'}</p>
        </div>
        {tutor.is_published && tutor.slug && (
          <a href={`/tutors/${tutor.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            Public profile <ExternalLink className="size-4" />
          </a>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Verification documents" description={`${docs.length} uploaded · links expire after 10 minutes`}>
            {docs.length === 0 ? (
              <p className="text-sm text-muted">No documents uploaded.</p>
            ) : (
              <ul className="divide-y divide-ink/8">
                {docs.map((d, i) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
                    <FileText className="size-5 text-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{documentLabel(d.doc_type)}</p>
                      <p className="truncate text-xs text-muted">{d.title ?? '—'} · {formatDate(d.created_at)}</p>
                      {d.admin_comment && <p className="text-xs text-red-700">{d.admin_comment}</p>}
                    </div>
                    {signed[i] && <a href={signed[i]!} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">Open</a>}
                    <Badge tone={d.status === 'approved' ? 'green' : d.status === 'rejected' ? 'red' : 'gray'}>{d.status === 'approved' ? 'Checked' : d.status === 'rejected' ? 'Rejected' : 'Not checked'}</Badge>
                    {d.status !== 'approved' && <InlineAction action={reviewDocument} values={{ id: d.id, status: 'approved' }}>Mark checked</InlineAction>}
                    {d.status !== 'rejected' && (
                      <ConfirmAction action={reviewDocument} values={{ id: d.id, status: 'rejected' }} label="Reject" variant="ghost" confirmVariant="danger" title="Reject this document?" noteName="comment" noteLabel="Reason (shown to the tutor)" confirmLabel="Reject" />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Profile" description="Edit any detail. Changes to an approved tutor appear publicly right away.">
            <TutorProfileForm
              action={adminSaveTutor}
              hidden={{ tutor_id: tutor.id }}
              defaults={{
                ...tutor,
                subjectIds: (subj.data ?? []).map((r) => r.subject_id),
                gradeIds: (grd.data ?? []).map((r) => r.grade_id),
                locationIds: (loc.data ?? []).map((r) => r.location_id),
              }}
              subjects={catalog.subjects}
              grades={catalog.grades}
              locations={catalog.locations}
              submitLabel="Save changes"
            />
          </Section>
        </div>

        <aside className="space-y-6">
          {tutor.application_status !== 'approved' ? (
            <Section title="Decision" description={tutor.submitted_at ? `Submitted ${formatDate(tutor.submitted_at, true)}` : 'Not submitted by the tutor yet.'}>
              {tutor.application_status === 'rejected' ? (
                <div className="space-y-3 text-sm">
                  <p>Rejected{tutor.rejection_reason ? `: ${tutor.rejection_reason}` : '.'}</p>
                  <InlineAction action={reviewApplication} values={{ id: tutor.id, decision: 'reopen' }}>Reopen for review</InlineAction>
                </div>
              ) : (
                <ApplicationReview tutorId={tutor.id} status={tutor.application_status} docsPending={docsPending} />
              )}
            </Section>
          ) : (
            <Section title="Visibility">
              <div className="flex flex-wrap gap-2">
                <InlineAction action={setTutorFlag} values={{ id: tutor.id, field: 'is_published', value: String(!tutor.is_published) }} variant={tutor.is_published ? 'secondary' : 'primary'}>
                  {tutor.is_published ? 'Hide from website' : 'Publish on website'}
                </InlineAction>
                <InlineAction action={setTutorFlag} values={{ id: tutor.id, field: 'is_verified', value: String(!tutor.is_verified) }}>
                  {tutor.is_verified ? 'Remove verified badge' : 'Mark as verified'}
                </InlineAction>
              </div>
              <div className="mt-4 border-t border-ink/8 pt-4">
                <ConfirmAction action={reviewApplication} values={{ id: tutor.id, decision: 'needs_correction' }} label="Ask for changes" title="Ask the tutor to update their profile?" description="The profile will be hidden until you approve it again." noteName="note" noteLabel="What should change? (shown to the tutor)" noteRequired confirmLabel="Send" />
              </div>
            </Section>
          )}

          <Section title="Contact & account">
            <DefinitionList
              items={[
                ['Phone', formatPhone(profile.phone)],
                ['Account', profile.status === 'active' ? 'Active' : 'Suspended'],
                ['Joined', formatDate(profile.created_at)],
                ['Gender', tutor.gender ?? '—'],
                ['Date of birth', formatDate(tutor.date_of_birth)],
                ['Lives in', tutor.address_area ?? '—'],
                ['Guarantor', tutor.guarantor_name ? `${tutor.guarantor_name} · ${formatPhone(tutor.guarantor_phone)}` : '—'],
                ['Emergency', tutor.emergency_contact ?? '—'],
              ]}
            />
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={telLink(profile.phone) ?? '#'} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 text-sm font-semibold text-white"><Phone className="size-4" /> Call</a>
              <a href={whatsappLink(profile.phone) ?? '#'} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-sm font-semibold text-white"><WhatsAppIcon className="size-4" /> WhatsApp</a>
              {tutor.guarantor_phone && <a href={telLink(tutor.guarantor_phone)!} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/15 px-3.5 text-sm font-semibold"><Phone className="size-4" /> Guarantor</a>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/8 pt-4">
              <ConfirmAction action={resetPassword} values={{ id: profile.id }} label="Reset password" title="Reset this tutor’s password?" description="A new temporary password will be shown. Tell the tutor by phone." confirmLabel="Reset" />
              {profile.status === 'active' ? (
                <ConfirmAction action={setAccountStatus} values={{ id: profile.id, status: 'suspended' }} label="Suspend account" variant="dangerOutline" confirmVariant="danger" title="Suspend this account?" description="The tutor cannot log in and their profile is hidden from the website." confirmLabel="Suspend" />
              ) : (
                <InlineAction action={setAccountStatus} values={{ id: profile.id, status: 'active' }}>Reactivate account</InlineAction>
              )}
            </div>
          </Section>

          <Section title="Payments">
            {payments.length === 0 ? (
              <p className="text-sm text-muted">No payments.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {payments.map((pay) => (
                  <li key={pay.id}>
                    <Link href={`/admin/payments/${pay.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-sand/40">
                      <span>{PAYMENT_PURPOSES[pay.purpose]} · {money(pay.amount, pay.currency)}</span>
                      <Badge tone={PAYMENT_STATUSES[pay.status].tone}>{PAYMENT_STATUSES[pay.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Assignments">
            {(reqs.data ?? []).length === 0 ? (
              <p className="text-sm text-muted">Not assigned to any request yet.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {(reqs.data ?? []).map((r) => (
                  <li key={r.id}>
                    <Link href={`/admin/requests/${r.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-sand/40">
                      <span className="font-mono">{r.reference}</span>
                      <RequestStatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <AdminNotes entity="tutor" entityId={tutor.id} />
        </aside>
      </div>
    </>
  )
}
