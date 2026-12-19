import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck, PhoneCall, ShieldCheck } from 'lucide-react'
import { getCatalog } from '@/lib/catalog'
import { getBusinessSettings, getSettings } from '@/lib/settings'
import { getCurrentProfile } from '@/lib/auth'
import { getPublicTutor } from '@/lib/tutors'
import { createClient } from '@/lib/supabase/server'
import { photoUrl } from '@/lib/format'
import { RequestForm } from '@/components/request-form'
import { ContactButtons } from '@/components/site/contact'
import { Avatar } from '@/components/ui/misc'

export const metadata: Metadata = {
  title: 'Request a home tutor',
  description: 'Tell us about your child and we will call you to recommend a verified home tutor.',
}

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ tutor?: string; subject?: string }> }) {
  const sp = await searchParams
  const [catalog, { site, registration }, business, profile, tutor] = await Promise.all([
    getCatalog(),
    getSettings(),
    getBusinessSettings(),
    getCurrentProfile(),
    sp.tutor ? getPublicTutor(sp.tutor) : Promise.resolve(null),
  ])

  let childrenOptions: { id: string; label: string }[] = []
  let locationId: number | null = null
  if (profile?.role === 'parent') {
    const supabase = await createClient()
    const [{ data: kids }, { data: parent }] = await Promise.all([
      supabase.from('children').select('id, full_name, grades(name)').eq('parent_id', profile.id),
      supabase.from('parents').select('location_id').eq('id', profile.id).single(),
    ])
    childrenOptions = (kids ?? []).map((k) => {
      const g = k.grades as unknown as { name: string } | null
      return { id: k.id, label: `${k.full_name}${g ? ` (${g.name})` : ''}` }
    })
    locationId = parent?.location_id ?? null
  }

  const guestBlocked = !profile && !registration.guest_requests_enabled

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <p className="eyebrow mb-3">Request a tutor</p>
          <h1 className="text-4xl font-semibold sm:text-5xl">Tell us about your child</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            It takes about two minutes. {site.callback_promise} to understand your needs and recommend the right tutor.
          </p>

          {tutor && (
            <div className="mt-8 flex items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-4">
              <Avatar src={photoUrl(tutor.photo_path)} name={tutor.display_name} size={52} />
              <div>
                <p className="text-sm text-brand-800">You are requesting</p>
                <p className="font-semibold text-brand-950">{tutor.display_name} · {tutor.subject_names.slice(0, 2).join(', ')}</p>
              </div>
              <Link href="/request" className="ml-auto text-sm font-medium text-brand-700 hover:underline">Remove</Link>
            </div>
          )}

          <div className="card mt-8 p-6 sm:p-8">
            {guestBlocked ? (
              <div className="text-center">
                <p className="text-muted">Please <Link href="/login?next=/request" className="font-semibold text-brand-700 underline">log in</Link> or <Link href="/register" className="font-semibold text-brand-700 underline">create an account</Link> to send a request online, or contact us directly.</p>
                <ContactButtons site={site} className="mt-6 justify-center" />
              </div>
            ) : (
              <RequestForm
                subjects={catalog.subjects}
                grades={catalog.grades}
                locations={catalog.locations}
                tutor={tutor ? { slug: tutor.slug, name: tutor.display_name } : null}
                defaults={{ name: profile?.full_name, phone: profile?.phone, location_id: locationId, subject: Number(sp.subject) || null }}
                childrenOptions={childrenOptions}
                trialEnabled={business.trial_lesson_enabled}
              />
            )}
          </div>
        </div>

        <aside className="space-y-5 lg:pt-28">
          <div className="card p-6">
            <h2 className="font-sans font-semibold">What happens next?</h2>
            <ol className="mt-4 space-y-4 text-sm">
              {[
                ['We call you', 'A member of our team calls to discuss your child’s needs.'],
                ['We propose a tutor', 'We select a verified tutor who fits your grade, subjects, area and schedule.'],
                ['Trial & confirm', 'Meet the tutor, then confirm the schedule and fee with our office.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                  <span><strong className="block">{t}</strong><span className="text-muted">{d}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card p-6">
            <h2 className="flex items-center gap-2 font-sans font-semibold"><PhoneCall className="size-5 text-brand-600" /> Prefer to call?</h2>
            <p className="mt-2 text-sm text-muted">{site.office_hours}</p>
            <ContactButtons site={site} size="sm" className="mt-4" />
          </div>
          <ul className="space-y-2 px-1 text-sm text-muted">
            <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-brand-600" /> Your number is only used by our office.</li>
            <li className="flex gap-2"><BadgeCheck className="size-4 shrink-0 text-brand-600" /> All tutors are verified before placement.</li>
          </ul>
        </aside>
      </div>
    </div>
  )
}
