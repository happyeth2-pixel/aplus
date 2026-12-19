import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  IdCard,
  PhoneCall,
  RefreshCcw,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
} from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { getCatalog } from '@/lib/catalog'
import { getFeaturedTutors } from '@/lib/tutors'
import { createPublicClient } from '@/lib/supabase/public'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'
import { QuickSearch, SectionHeading, Steps } from '@/components/site/sections'
import { TutorCard } from '@/components/site/tutor-card'

async function getTestimonials() {
  const supabase = createPublicClient()
  if (!supabase) return []
  const { data } = await supabase.from('testimonials').select('*').eq('is_published', true).order('sort_order').limit(6)
  return (data ?? []) as { id: number; author_name: string; author_role: string | null; body: string; rating: number | null }[]
}

const PARENT_STEPS = [
  { title: 'Tell us what you need', text: 'Send a request online, call or WhatsApp us with your child’s grade, subjects and area.' },
  { title: 'We call you', text: 'Our team discusses your child’s needs, schedule, budget and any tutor preferences.' },
  { title: 'Meet your tutor', text: 'We propose a verified tutor and arrange a trial lesson so you can decide with confidence.' },
  { title: 'We stay with you', text: 'We follow up on progress and replace the tutor quickly if it is not the right fit.' },
]

const TRUST = [
  { icon: IdCard, title: 'Identity checked', text: 'Government ID verified in person for every tutor.' },
  { icon: FileCheck2, title: 'Qualifications verified', text: 'Degrees, transcripts and student IDs reviewed by our office.' },
  { icon: UserCheck, title: 'Interviewed & guaranteed', text: 'Each tutor is interviewed and has a recorded guarantor.' },
  { icon: RefreshCcw, title: 'Free replacement', text: 'Not the right fit? We propose another tutor.' },
]

export default async function HomePage() {
  const [{ site, home, pricing, registration }, catalog, tutors, testimonials] = await Promise.all([
    getSettings(),
    getCatalog(),
    getFeaturedTutors(6),
    getTestimonials(),
  ])
  const examSubjects = catalog.subjects.filter((s) => s.category === 'exam')
  const subjectGroups = catalog.subjects.filter((s) => s.category !== 'exam').slice(0, 12)

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" aria-hidden />
        <div className="absolute -top-40 -right-40 size-[36rem] rounded-full bg-brand-200/40 blur-3xl" aria-hidden />
        <div className="absolute top-60 -left-20 size-80 rounded-full bg-gold-200/50 blur-3xl" aria-hidden />
        <div className="container-page relative grid items-center gap-14 pt-10 pb-20 lg:grid-cols-[1.15fr_1fr] lg:pt-16 lg:pb-28">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-brand-700 backdrop-blur">
              <ShieldCheck className="size-4" aria-hidden /> Verified home tutors · Addis Ababa
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-6xl">
              {home.hero_title}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{home.hero_subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/request" size="lg">
                Request a tutor <ArrowRight className="size-5" />
              </ButtonLink>
              <ButtonLink href="/tutors" size="lg" variant="secondary">
                Browse tutors
              </ButtonLink>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <li className="flex items-center gap-1.5"><CheckCircle2 className="size-4 text-brand-600" /> No account needed</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="size-4 text-brand-600" /> {site.callback_promise}</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="size-4 text-brand-600" /> KG – Grade 12</li>
            </ul>
          </div>

          {/* Illustration of the process (not fake people or numbers) */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:150ms] lg:max-w-none">
            <div className="card relative z-10 p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Tutor verification</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                  <BadgeCheck className="size-3.5" /> Every tutor
                </span>
              </div>
              <ul className="mt-5 space-y-3.5">
                {['Identity document checked', 'Education certificates verified', 'In-person interview', 'Guarantor recorded', 'Profile approved by our office'].map((t, i) => (
                  <li key={t} className="flex items-center gap-3 animate-fade-up" style={{ animationDelay: `${300 + i * 120}ms` }}>
                    <span className="grid size-7 place-items-center rounded-full bg-brand-600 text-white"><CheckCircle2 className="size-4" /></span>
                    <span className="text-[15px]">{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card absolute -bottom-32 -left-8 z-20 hidden w-60 animate-float p-4 sm:block">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">Your request</p>
              <ol className="mt-3 space-y-2 text-sm">
                <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-brand-600" /> Received</li>
                <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-brand-600" /> We call you</li>
                <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-gold-400" /> Tutor proposed</li>
                <li className="flex items-center gap-2 text-muted"><span className="size-2 rounded-full bg-ink/20" /> Lessons begin</li>
              </ol>
            </div>
            <div className="absolute -top-6 -right-4 z-0 hidden size-32 rotate-12 rounded-3xl bg-gold-300 sm:block" aria-hidden />
          </div>
        </div>
        <div className="container-page relative pb-8 sm:mt-16 lg:mt-10">
          <QuickSearch catalog={catalog} />
        </div>
      </section>

      {/* Trust pillars */}
      <section className="container-page py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <div key={title} className="group rounded-2xl border border-ink/8 bg-white/70 p-6 transition hover:border-brand-200 hover:bg-white">
              <div className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:scale-110 group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="size-6" aria-hidden />
              </div>
              <h3 className="mt-4 font-sans text-base font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading eyebrow="How it works" title="A tutor in four simple steps" description="You never have to negotiate with strangers. Our office handles matching, scheduling and follow-up." />
          <ButtonLink href="/how-it-works" variant="secondary">See the full process <ArrowRight className="size-4" /></ButtonLink>
        </div>
        <div className="mt-10"><Steps steps={PARENT_STEPS} /></div>
      </section>

      {/* Tutors */}
      <section className="py-16">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading eyebrow="Our tutors" title="Meet some of our verified tutors" description="University graduates, experienced teachers and top university students — all reviewed by our team." />
            <ButtonLink href="/tutors" variant="secondary">View all tutors <ArrowRight className="size-4" /></ButtonLink>
          </div>
          {tutors.length > 0 ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tutors.map((t) => <TutorCard key={t.id} tutor={t} showRate={pricing.show_tutor_rates} currency={pricing.currency} />)}
            </div>
          ) : (
            <div className="mt-10 card flex flex-col items-center gap-4 p-10 text-center">
              <Users className="size-10 text-brand-600" aria-hidden />
              <p className="max-w-lg text-muted">Our tutor profiles are being verified and will appear here soon. You can still send a request now — we match families with tutors every day.</p>
              <ButtonLink href="/request">Request a tutor</ButtonLink>
            </div>
          )}
        </div>
      </section>

      {/* Subjects & exam prep */}
      <section className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Subjects" title="Every subject from KG to Grade 12" description="Ethiopian curriculum, English-medium and international schools." />
            <div className="mt-8 flex flex-wrap gap-2">
              {subjectGroups.map((s) => (
                <Link key={s.id} href={`/tutors?subject=${s.id}`} className="rounded-full border border-ink/10 bg-white px-4 py-2 text-sm font-medium transition hover:border-brand-400 hover:text-brand-700">
                  {s.name}
                </Link>
              ))}
              <Link href="/subjects" className="rounded-full px-4 py-2 text-sm font-semibold text-brand-700 hover:underline">All subjects →</Link>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-brand-800 p-8 text-white sm:p-10">
            <div className="absolute -right-10 -bottom-10 size-56 rounded-full bg-brand-600/50 blur-2xl" aria-hidden />
            <GraduationCap className="size-10 text-gold-300" aria-hidden />
            <h3 className="mt-5 text-3xl font-semibold">National exam preparation</h3>
            <p className="mt-3 max-w-md text-brand-100/85">Focused preparation for the Grade 6 and Grade 8 regional exams and the Grade 12 national exam, with practice on past papers.</p>
            <div className="relative mt-6 flex flex-wrap gap-2">
              {(examSubjects.length ? examSubjects : []).map((s) => (
                <Link key={s.id} href={`/tutors?subject=${s.id}`} className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/20 transition hover:bg-white/20">
                  {s.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials (only real, admin-published ones) */}
      {testimonials.length > 0 && (
        <section className="container-page py-16">
          <SectionHeading align="center" eyebrow="Families" title="What parents say" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.id} className="card flex flex-col p-6">
                {t.rating && (
                  <div className="flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
                    {Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="size-4 fill-gold-400 text-gold-400" />)}
                  </div>
                )}
                <blockquote className="mt-4 flex-1 leading-relaxed">“{t.body}”</blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="font-semibold">{t.author_name}</span>
                  {t.author_role && <span className="text-muted"> · {t.author_role}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Why us */}
      <section className="container-page py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: PhoneCall, title: 'Real people, by phone', text: 'Call or WhatsApp our office any time during working hours. We arrange everything for you.' },
            { icon: CalendarCheck, title: 'Trial lesson', text: 'Start with a trial lesson so your child can meet the tutor before you commit.' },
            { icon: HeartHandshake, title: 'Progress follow-up', text: 'We check in with you and your tutor regularly and act quickly on any concern.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4">
              <Icon className="mt-1 size-6 shrink-0 text-gold-500" aria-hidden />
              <div>
                <h3 className="font-sans text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tutors CTA */}
      {registration.tutor_applications_open && (
        <section className="container-page py-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-gold-200 bg-gold-50 p-8 sm:p-10 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">Are you a teacher or university student?</h2>
              <p className="mt-2 max-w-xl text-muted">Join our network of verified tutors and get matched with families near you.</p>
            </div>
            <ButtonLink href="/become-a-tutor" variant="gold" size="lg">Apply to teach <ArrowRight className="size-5" /></ButtonLink>
          </div>
        </section>
      )}

      {/* Final CTA */}
      <section className="container-page py-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-8 py-14 text-center text-white sm:px-16">
          <div className="pattern-tibeb absolute inset-x-0 top-0 h-1.5 opacity-90" aria-hidden />
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Talk to our team today</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/75">Tell us about your child and we will recommend the right tutor. {site.office_hours}.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/request" variant="gold" size="lg">Request a tutor</ButtonLink>
            <ContactButtons site={site} size="lg" light />
          </div>
        </div>
      </section>
    </>
  )
}
