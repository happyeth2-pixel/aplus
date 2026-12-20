import { PHOTOS } from '@/lib/images'
import type { Metadata } from 'next'
import { Compass, HeartHandshake, ShieldCheck, Target } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { PageHero } from '@/components/site/sections'
import { ButtonLink } from '@/components/ui/button'

export const metadata: Metadata = { title: 'About us', description: 'A home tutoring agency built on trust, verification and personal support for Ethiopian families.' }

export default async function AboutPage() {
  const { site } = await getSettings()
  return (
    <>
      <PageHero photo={PHOTOS.teacherClass} eyebrow="About us" title={`${site.name}: trusted learning, at home`} description={`${site.tagline}. We connect families with qualified, verified tutors — and we stay responsible for the arrangement from the first call to the final exam.`} />
      <section className="container-page grid gap-12 py-16 lg:grid-cols-2">
        <div className="prose-plain space-y-4 text-lg leading-relaxed text-ink/85">
          <p>
            Finding a good home tutor in Sheger City and Addis Ababa usually means asking around and hoping for the best. Parents rarely know whether a tutor’s
            qualifications are real, and there is nobody to call when lessons stop or results don’t improve.
          </p>
          <p>
            We started {site.name} to change that. Every tutor we work with is interviewed in person, has their identity and education documents
            checked, and provides a guarantor. Families talk to our office — not to strangers — and we follow up on every placement.
          </p>
          <p>
            We work with experienced teachers, university graduates and strong university students across all subjects from KG to Grade 12,
            including preparation for national exams.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            { icon: ShieldCheck, title: 'Safety first', text: 'Tutors enter family homes. Verification is never optional.' },
            { icon: Target, title: 'Real progress', text: 'We match on subject, level and teaching style, and track results.' },
            { icon: HeartHandshake, title: 'Personal service', text: 'Phone and WhatsApp first. A real person answers.' },
            { icon: Compass, title: 'Fair to tutors', text: 'Clear terms and on-time payment for the tutors we work with.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <Icon className="size-7 text-brand-600" />
              <h2 className="mt-4 font-sans font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container-page pb-8 text-center">
        <ButtonLink href="/request" size="lg">Find a tutor for your child</ButtonLink>
      </section>
    </>
  )
}
