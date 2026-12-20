import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Phone, School } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getBusinessSettings } from '@/lib/settings'
import { getCatalog, nameById } from '@/lib/catalog'
import { CHARGE_KINDS, CHARGE_STATUSES, availabilityLabel, engagementLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { Badge, DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { RequestStatusBadge } from '@/components/dashboard/request-list'
import { Timeline, type TimelineEvent } from '@/components/dashboard/timeline'
import { RequestUpdateForm, type TutorOption } from '@/components/dashboard/admin-forms'
import { AdminNotes } from '@/components/dashboard/admin-notes'
import { PlacementCreateForm, TutorChargeForm } from '@/components/dashboard/billing-forms'
import { PlacementBadge } from '@/components/dashboard/billing-ui'
import { WhatsAppIcon } from '@/components/site/contact'
import type { TutorCharge, TutoringRequest } from '@/lib/types'

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin()
  const supabase = await createClient()
  const { data } = await supabase.from('tutoring_requests').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()
  const r = data as TutoringRequest
  const isSchool = r.client_type === 'school'
  const gradeIds = r.grade_ids?.length ? r.grade_ids : r.grade_id ? [r.grade_id] : []
  const [catalog, { data: events }, { data: tutorRows }, parentRes, { data: placements }, business, { data: chargeRows }] = await Promise.all([
    getCatalog(),
    supabase.from('request_events').select('*').eq('request_id', id).order('created_at'),
    supabase
      .from('tutors')
      .select('id, first_name, last_name, gender, is_published, tutor_subjects(subject_id), tutor_grades(grade_id), tutor_locations(location_id), profiles!tutors_id_fkey(status)')
      .eq('application_status', 'approved'),
    r.parent_id ? supabase.from('profiles').select('full_name, phone, phone_verified').eq('id', r.parent_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('placements').select('id, reference, status').eq('request_id', id).order('created_at', { ascending: false }),
    getBusinessSettings(),
    isSchool ? supabase.from('tutor_charges').select('*').eq('request_id', id).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
  ])
  const charges = (chargeRows ?? []) as TutorCharge[]
  const openPlacement = (placements ?? []).find((p) => p.status !== 'ended')

  // Rank approved, active tutors by how well they match this request.
  type Row = {
    id: string
    first_name: string
    last_name: string
    gender: string | null
    is_published: boolean
    tutor_subjects: { subject_id: number }[]
    tutor_grades: { grade_id: number }[]
    tutor_locations: { location_id: number }[]
    profiles: { status: string } | null
  }
  const options: TutorOption[] = ((tutorRows ?? []) as unknown as Row[])
    .filter((t) => t.profiles?.status === 'active' || t.id === r.assigned_tutor_id)
    .map((t) => {
      const subj = t.tutor_subjects.filter((s) => r.subject_ids.includes(s.subject_id)).length
      const grade = gradeIds.length > 0 && t.tutor_grades.some((g) => gradeIds.includes(g.grade_id))
      const area = r.location_id && t.tutor_locations.some((l) => l.location_id === r.location_id)
      const gender = !r.gender_preference || t.gender === r.gender_preference
      const score = subj * 3 + (grade ? 3 : 0) + (area ? 2 : 0) + (gender ? 1 : -5)
      const hint = [subj ? `${subj}/${r.subject_ids.length} subjects` : null, grade ? 'grade ✓' : null, area ? 'area ✓' : null, !gender ? 'gender ✗' : null].filter(Boolean).join(', ')
      return { id: t.id, label: `${t.first_name} ${t.last_name}`, score, hint }
    })
    .sort((a, b) => b.score - a.score)

  const assigned = options.find((o) => o.id === r.assigned_tutor_id)
  const preferredIds = r.preferred_tutor_ids?.length ? r.preferred_tutor_ids : r.preferred_tutor_id ? [r.preferred_tutor_id] : []
  const preferredList = preferredIds.map((pid) => options.find((o) => o.id === pid)).filter(Boolean) as TutorOption[]
  const preferredLinks = preferredList.length
    ? preferredList.map((p, i) => (
        <span key={p.id}>
          {i > 0 && ', '}
          <Link href={`/admin/tutors/${p.id}`} className="text-brand-700 hover:underline">{p.label}</Link>
        </span>
      ))
    : '—'

  return (
    <>
      <Link href="/admin/requests" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All requests</Link>
      <PageHeader title={`Request ${r.reference}`} description={`Received ${formatDate(r.created_at, true)} via ${r.source}`} actions={<RequestStatusBadge status={r.status} />} />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title={isSchool ? 'School' : 'Contact'} className={isSchool ? 'ring-2 ring-gold-300' : undefined}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                {isSchool && (
                  <p className="mb-1 flex items-center gap-2 text-xl font-bold">
                    <span className="grid size-9 place-items-center rounded-xl bg-gold-500 text-white"><School className="size-5" /></span>
                    {r.school_name}
                  </p>
                )}
                <p className="text-lg font-semibold">{r.contact_name}{r.contact_role ? <span className="font-normal text-muted"> · {r.contact_role}</span> : null}</p>
                <p className="text-muted">{formatPhone(r.contact_phone)}</p>
                {r.parent_id ? (
                  <Link href={`/admin/parents/${r.parent_id}`} className="text-sm font-medium text-brand-700 hover:underline">
                    Parent account{parentRes.data && !parentRes.data.phone_verified ? ' (phone not verified)' : ''} →
                  </Link>
                ) : (
                  <p className="text-sm text-muted">{isSchool ? 'School request (no account)' : 'Guest request (no account)'}</p>
                )}
              </div>
              <div className="flex gap-2">
                <a href={telLink(r.contact_phone)!} className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"><Phone className="size-4" /> Call</a>
                <a href={whatsappLink(r.contact_phone, `Hello ${r.contact_name}, this is the tutoring agency about your ${isSchool ? 'teacher' : ''} request ${r.reference}.`)!} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white"><WhatsAppIcon className="size-4" /> WhatsApp</a>
              </div>
            </div>
          </Section>

          <Section title="Requirements">
            <DefinitionList
              items={isSchool ? [
                ['Teachers needed', r.teachers_needed ?? 1],
                ['Type of job', engagementLabel(r.engagement)],
                ['Subjects', r.subject_ids.map((sid) => nameById(catalog.subjects, sid)).join(', ') || '—'],
                ['Grades', gradeIds.map((g) => nameById(catalog.grades, g)).join(', ') || '—'],
                ['Area', `${nameById(catalog.locations, r.location_id)}${r.area_detail ? ` — ${r.area_detail}` : ''}`],
                ['Teacher gender', r.gender_preference ?? 'No preference'],
                ['Salary offered', r.budget_note ?? '—'],
                ['Teachers they picked', <span key="pl">{preferredLinks}</span>],
                ['Notes', r.notes ?? '—'],
              ] : [
                ['Student', r.student_name ?? '—'],
                ['Grade', nameById(catalog.grades, r.grade_id)],
                ['Subjects', r.subject_ids.map((sid) => nameById(catalog.subjects, sid)).join(', ') || '—'],
                ['Area', `${nameById(catalog.locations, r.location_id)}${r.area_detail ? ` — ${r.area_detail}` : ''}`],
                ['Sessions / week', r.sessions_per_week ?? '—'],
                ['Preferred times', r.preferred_times.map(availabilityLabel).join(', ') || 'Flexible'],
                ['Tutor gender', r.gender_preference ?? 'No preference'],
                ['Trial lesson', r.wants_trial ? 'Yes' : 'No'],
                ['Budget', r.budget_note ?? '—'],
                ['Asked for tutor', <span key="p">{preferredLinks}</span>],
                ['Notes', r.notes ?? '—'],
              ]}
            />
          </Section>

          <Section title="Timeline">
            <Timeline events={(events ?? []) as TimelineEvent[]} showPrivate />
          </Section>
        </div>

        <aside className="space-y-6">
          <Section title="Update" description={assigned ? `Assigned: ${assigned.label}` : 'No tutor assigned yet.'}>
            <RequestUpdateForm id={r.id} status={r.status} assignedTutorId={r.assigned_tutor_id} tutors={options} />
            {assigned && (
              <Link href={`/admin/tutors/${assigned.id}`} className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">Open tutor profile →</Link>
            )}
          </Section>
          <Section
            title="Placement"
            description={openPlacement ? 'Lessons, invoices and payouts are managed on the placement.' : 'Create once the family has confirmed the tutor. The tutor can then log lessons and you can bill monthly.'}
          >
            {(placements ?? []).length > 0 && (
              <ul className="mb-4 space-y-2">
                {(placements ?? []).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <Link href={`/admin/placements/${p.id}`} className="font-mono font-semibold text-brand-700 hover:underline">{p.reference}</Link>
                    <PlacementBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
            {!openPlacement && r.status !== 'cancelled' && (
              <PlacementCreateForm
                requestId={r.id}
                tutors={options.map((o) => ({ id: o.id, label: o.label }))}
                defaultTutorId={r.assigned_tutor_id}
                studentName={r.student_name}
                business={{
                  commission_type: business.commission_type,
                  commission_value: business.commission_value,
                  trial_free: business.trial_lesson_free,
                  placement_fee_enabled: business.placement_fee_enabled,
                  placement_fee_amount: business.placement_fee_amount,
                }}
              />
            )}
          </Section>
          {isSchool && (
            <Section title="Tutor fee" description="Teachers placed at a school pay A Plus a placement fee. Issue it here once the school hires them.">
              {charges.length > 0 && (
                <ul className="mb-4 space-y-2">
                  {charges.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate"><span className="font-mono font-semibold">{c.reference}</span> · {CHARGE_KINDS[c.kind]} · {money(c.amount)}</span>
                      <Badge tone={CHARGE_STATUSES[c.status].tone}>{CHARGE_STATUSES[c.status].label}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <TutorChargeForm
                tutors={options.map((o) => ({ id: o.id, label: o.label }))}
                defaultTutorId={r.assigned_tutor_id}
                requestId={r.id}
                defaultDescription={`Placement at ${r.school_name ?? 'school'} (${r.reference})`}
              />
            </Section>
          )}
          <AdminNotes entity="request" entityId={r.id} />
        </aside>
      </div>
    </>
  )
}
