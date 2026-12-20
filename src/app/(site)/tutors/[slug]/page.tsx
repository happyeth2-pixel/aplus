import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, BadgeCheck, BookOpen, Briefcase, CalendarDays, Clock, GraduationCap, Languages, MapPin, ShieldCheck, School, Star } from 'lucide-react'
import { getPublicTutor, getTutorReviews } from '@/lib/tutors'
import { getSettings } from '@/lib/settings'
import { getCurrentProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { availabilityLabel } from '@/lib/constants'
import { formatDate, money, photoUrl } from '@/lib/format'
import { Avatar, Badge } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'
import { SampleBadge, VerifiedBadge } from '@/components/site/tutor-card'
import { FavoriteButton } from '@/components/site/favorite-button'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tutor = await getPublicTutor((await params).slug)
  if (!tutor) return { title: 'Tutor not found' }
  const subjects = tutor.subject_names.slice(0, 3).join(', ')
  return {
    title: `${tutor.display_name} — ${subjects || 'Home tutor'}`,
    description: `${tutor.display_name} is a verified home tutor${tutor.institution ? ` from ${tutor.institution}` : ''} teaching ${subjects || 'several subjects'} in Addis Ababa.`,
    openGraph: { images: tutor.photo_path ? [photoUrl(tutor.photo_path)!] : undefined },
  }
}

export default async function TutorProfilePage({ params }: Props) {
  const { slug } = await params
  const tutor = await getPublicTutor(slug)
  if (!tutor) notFound()
  const [reviews, { site, pricing }, profile] = await Promise.all([getTutorReviews(tutor.id), getSettings(), getCurrentProfile()])

  let isFavorite = false
  if (profile?.role === 'parent') {
    const supabase = await createClient()
    const { data } = await supabase.from('favorites').select('tutor_id').eq('parent_id', profile.id).eq('tutor_id', tutor.id).maybeSingle()
    isFavorite = Boolean(data)
  }

  const facts: [typeof GraduationCap, string, string | null][] = [
    [GraduationCap, 'Education', [tutor.education_level, tutor.field_of_study].filter(Boolean).join(', ') || null],
    [BookOpen, 'Institution', tutor.institution ? `${tutor.institution}${tutor.graduation_year ? ` (${tutor.is_student ? 'expected ' : ''}${tutor.graduation_year})` : ''}` : null],
    [Briefcase, 'Experience', tutor.years_experience > 0 ? `${tutor.years_experience} year${tutor.years_experience > 1 ? 's' : ''} of teaching` : 'New to tutoring'],
    [Languages, 'Teaches in', tutor.languages.length ? tutor.languages.join(', ') : null],
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: tutor.display_name,
    jobTitle: 'Home tutor',
    alumniOf: tutor.institution ?? undefined,
    knowsAbout: tutor.subject_names,
  }

  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Link href="/tutors" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All tutors
      </Link>

      {tutor.is_sample && (
        <div className="mt-6 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-sm text-gold-600">
          <strong>Demo profile.</strong> This profile is sample data used while the site is being set up. It does not represent a real tutor.
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="h-28 bg-gradient-to-r from-brand-700 via-brand-600 to-brand-800">
              <div className="pattern-tibeb h-1.5 opacity-70" />
            </div>
            <div className="px-6 pb-6 sm:px-8">
              <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end">
                <Avatar src={photoUrl(tutor.photo_path)} name={tutor.display_name} size={120} className="ring-6 ring-white" />
                <div className="flex-1 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-3xl font-semibold">{tutor.display_name}</h1>
                    {tutor.is_verified && <VerifiedBadge />}
                    {tutor.is_sample && <SampleBadge />}
                  </div>
                  <p className="mt-1 text-muted">
                    {tutor.subject_names.slice(0, 3).join(' · ') || 'Home tutor'}
                  </p>
                  {tutor.rating && (
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold">
                      <Star className="size-4 fill-gold-400 text-gold-400" /> {tutor.rating}
                      <span className="font-normal text-muted">· {tutor.review_count} review{tutor.review_count === 1 ? '' : 's'}</span>
                    </p>
                  )}
                </div>
                {profile?.role === 'parent' && <FavoriteButton tutorId={tutor.id} initial={isFavorite} />}
              </div>

              <dl className="mt-8 grid gap-4 sm:grid-cols-2">
                {facts.map(([Icon, label, value]) =>
                  value ? (
                    <div key={label} className="flex gap-3 rounded-xl bg-sand/50 p-4">
                      <Icon className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
                      <div>
                        <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
                        <dd className="mt-0.5 font-medium">{value}</dd>
                      </div>
                    </div>
                  ) : null,
                )}
              </dl>
            </div>
          </section>

          {tutor.bio && (
            <section className="card p-6 sm:p-8">
              <h2 className="font-sans text-lg font-semibold">About</h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-ink/85">{tutor.bio}</p>
            </section>
          )}

          <section className="card grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <h2 className="font-sans text-lg font-semibold">Subjects</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {tutor.subject_names.map((s) => <span key={s} className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-800">{s}</span>)}
              </div>
            </div>
            <div>
              <h2 className="font-sans text-lg font-semibold">Grades</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {tutor.grade_names.map((g) => <span key={g} className="rounded-full bg-sand px-3 py-1 text-sm font-medium">{g}</span>)}
              </div>
            </div>
            <div>
              <h2 className="flex items-center gap-2 font-sans text-lg font-semibold"><MapPin className="size-5 text-brand-600" /> Areas</h2>
              <p className="mt-2 text-muted">{tutor.location_names.join(', ') || 'Ask our office'}</p>
            </div>
            <div>
              <h2 className="flex items-center gap-2 font-sans text-lg font-semibold"><Clock className="size-5 text-brand-600" /> Availability</h2>
              <p className="mt-2 text-muted">{tutor.availability.map(availabilityLabel).join(', ') || 'Ask our office'}</p>
            </div>
          </section>

          {(tutor.teaching_methods || tutor.experience_summary) && (
            <section className="card space-y-6 p-6 sm:p-8">
              {tutor.experience_summary && (
                <div>
                  <h2 className="font-sans text-lg font-semibold">Experience</h2>
                  <p className="mt-2 leading-relaxed whitespace-pre-line text-ink/85">{tutor.experience_summary}</p>
                </div>
              )}
              {tutor.teaching_methods && (
                <div>
                  <h2 className="font-sans text-lg font-semibold">Teaching approach</h2>
                  <p className="mt-2 leading-relaxed whitespace-pre-line text-ink/85">{tutor.teaching_methods}</p>
                </div>
              )}
            </section>
          )}

          <section className="card p-6 sm:p-8">
            <h2 className="font-sans text-lg font-semibold">Parent reviews</h2>
            <p className="mt-1 text-sm text-muted">Only parents whose children were taught by this tutor can leave a review, and every review is checked by our office.</p>
            {reviews.length === 0 ? (
              <p className="mt-6 rounded-xl bg-sand/50 p-5 text-sm text-muted">No reviews yet.</p>
            ) : (
              <ul className="mt-6 divide-y divide-ink/8">
                {reviews.map((r) => (
                  <li key={r.id} className="py-4">
                    <div className="flex items-center gap-2">
                      <span className="flex" aria-label={`${r.rating} out of 5`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`size-4 ${i < r.rating ? 'fill-gold-400 text-gold-400' : 'text-ink/15'}`} />
                        ))}
                      </span>
                      <span className="text-sm font-semibold">{r.parent_first_name}</span>
                      <span className="text-sm text-muted">· {formatDate(r.created_at)}</span>
                    </div>
                    {r.comment && <p className="mt-2 text-ink/85">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            {pricing.show_tutor_rates && tutor.hourly_rate ? (
              <p>
                <span className="text-sm text-muted">Indicative rate</span>
                <span className="mt-1 block text-3xl font-bold">{money(tutor.hourly_rate, pricing.currency)}<span className="text-base font-normal text-muted"> / hour</span></span>
              </p>
            ) : (
              <p className="text-muted">The fee is confirmed with you by phone, based on grade, subjects and schedule.</p>
            )}
            <ButtonLink href={`/request?tutor=${tutor.slug}`} size="lg" className="mt-5 w-full">
              <CalendarDays className="size-5" /> Request {tutor.first_name}
            </ButtonLink>
            <ButtonLink href={`/schools?tutor=${tutor.slug}#form`} variant="secondary" className="mt-2.5 w-full">
              <School className="size-4" /> Hire for my school
            </ButtonLink>
            <p className="mt-3 text-center text-xs text-muted">No payment now. Our office will call you to confirm.</p>
            <div className="mt-5 border-t border-ink/8 pt-5">
              <p className="mb-3 text-sm font-medium">Talk to {site.name}, not the tutor directly:</p>
              <ContactButtons site={site} size="sm" message={`Hello, I am interested in tutor ${tutor.display_name} (${site.name}).`} />
            </div>
          </div>
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
            <p className="flex items-center gap-2 font-semibold text-brand-900"><ShieldCheck className="size-5" /> Arranged by our agency</p>
            <ul className="mt-3 space-y-2 text-sm text-brand-900/80">
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0" /> Identity and documents checked</li>
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0" /> Trial lesson and replacement available</li>
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0" /> Office support and follow-up</li>
            </ul>
            <p className="mt-3 text-xs text-brand-900/60">For everyone’s safety, tutor contact details are shared by our office after a placement is confirmed.</p>
          </div>
          {!tutor.is_verified && <Badge tone="gray">Verification in progress</Badge>}
        </aside>
      </div>
    </div>
  )
}
