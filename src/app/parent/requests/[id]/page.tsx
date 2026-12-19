import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { getSettings } from '@/lib/settings'
import { availabilityLabel, requestStatus } from '@/lib/constants'
import { formatDate, photoUrl } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { cancelRequest } from '@/app/actions/parent'
import { Avatar, DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { ContactButtons } from '@/components/site/contact'
import { RequestStatusBadge } from '@/components/dashboard/request-list'
import { Timeline, type TimelineEvent } from '@/components/dashboard/timeline'
import type { PublicTutor, TutoringRequest } from '@/lib/types'

export default async function ParentRequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireRole(['parent'])
  const supabase = await createClient()
  const { data } = await supabase.from('tutoring_requests').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()
  const r = data as TutoringRequest
  const [catalog, { site }, { data: events }, tutorRes] = await Promise.all([
    getCatalog(),
    getSettings(),
    supabase.from('request_events').select('*').eq('request_id', id).order('created_at'),
    r.assigned_tutor_id || r.preferred_tutor_id
      ? supabase.from('public_tutors').select('*').eq('id', r.assigned_tutor_id ?? r.preferred_tutor_id!).maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  const tutor = tutorRes.data as PublicTutor | null
  const status = requestStatus(r.status)
  const canCancel = ['new', 'contacted', 'reviewing'].includes(r.status)

  return (
    <>
      <Link href="/parent/requests" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All requests</Link>
      <PageHeader title={`Request ${r.reference}`} description={`Submitted ${formatDate(r.created_at, true)}`} actions={<RequestStatusBadge status={r.status} />} />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
            <p className="font-semibold text-brand-900">{status.label}</p>
            <p className="mt-1 text-sm text-brand-900/80">{r.status_note || status.parentText}</p>
          </div>

          {tutor && (
            <Section title={r.assigned_tutor_id ? 'Proposed tutor' : 'Tutor you asked for'}>
              <Link href={`/tutors/${tutor.slug}`} className="flex items-center gap-4 rounded-xl p-2 hover:bg-sand/40">
                <Avatar src={photoUrl(tutor.photo_path)} name={tutor.display_name} size={56} />
                <div>
                  <p className="font-semibold">{tutor.display_name}</p>
                  <p className="text-sm text-muted">{tutor.subject_names.slice(0, 3).join(', ')}</p>
                </div>
              </Link>
            </Section>
          )}

          <Section title="Request details">
            <DefinitionList
              items={[
                ['Student', r.student_name ?? '—'],
                ['Grade', nameById(catalog.grades, r.grade_id)],
                ['Subjects', r.subject_ids.map((sid) => nameById(catalog.subjects, sid)).join(', ') || '—'],
                ['Area', `${nameById(catalog.locations, r.location_id)}${r.area_detail ? ` — ${r.area_detail}` : ''}`],
                ['Sessions / week', r.sessions_per_week ?? 'Not specified'],
                ['Preferred times', r.preferred_times.map(availabilityLabel).join(', ') || 'Flexible'],
                ['Tutor gender', r.gender_preference ? (r.gender_preference === 'female' ? 'Female' : 'Male') : 'No preference'],
                ['Trial lesson', r.wants_trial ? 'Yes' : 'No'],
                ['Budget', r.budget_note ?? '—'],
                ['Contact phone', formatPhone(r.contact_phone)],
                ['Notes', r.notes ?? '—'],
              ]}
            />
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Progress">
            <Timeline events={(events ?? []) as TimelineEvent[]} />
          </Section>
          <Section title="Need to change something?" description="Call or WhatsApp our office with your reference number.">
            <ContactButtons site={site} size="sm" className="flex-col [&>a]:w-full" message={`Hello, about my request ${r.reference}: `} />
            {canCancel && (
              <div className="mt-4 border-t border-ink/8 pt-4">
                <ConfirmAction
                  action={cancelRequest}
                  values={{ id: r.id }}
                  label="Cancel this request"
                  variant="dangerOutline"
                  confirmVariant="danger"
                  title="Cancel this request?"
                  description="Our office will be notified. You can send a new request at any time."
                  confirmLabel="Yes, cancel"
                />
              </div>
            )}
          </Section>
        </div>
      </div>
    </>
  )
}
