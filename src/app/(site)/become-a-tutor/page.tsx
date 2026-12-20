import type { Metadata } from 'next'
import { ArrowRight, BadgeCheck, Banknote, CalendarClock, MapPin, Users } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { money } from '@/lib/format'
import { PageHero, SectionHeading, Steps } from '@/components/site/sections'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = {
  title: 'Become a home tutor',
  description: 'Teachers, graduates and university students: join a verified home tutoring agency in Sheger City and Addis Ababa.',
}

export default async function BecomeTutorPage() {
  const { registration, site, pricing } = await getSettings()
  const open = registration.tutor_applications_open
  const self = registration.tutor_self_registration
  const fee = registration.tutor_fee_enabled && registration.tutor_fee_amount > 0

  return (
    <>
      <PageHero
        eyebrow="For tutors"
        title="Teach with an agency families trust"
        description="We find the families, handle scheduling and payments, and support you throughout. You focus on teaching."
      >
        {open && self ? (
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/register/tutor" size="lg">Start your application <ArrowRight className="size-5" /></ButtonLink>
            <ButtonLink href="/login" size="lg" variant="secondary">Continue an application</ButtonLink>
          </div>
        ) : (
          <div className="card max-w-xl p-5">
            <p className="font-semibold">{open ? 'Applications are handled by our office' : 'Applications are currently closed'}</p>
            <p className="mt-1 text-sm text-muted">
              {open ? 'Please contact us and our team will register you after an interview.' : 'We open applications when families need more tutors. Contact us to be notified.'}
            </p>
            <ContactButtons site={site} size="sm" className="mt-4" message={`Hello ${site.name}, I would like to become a tutor.`} />
          </div>
        )}
        {open && (
          <p className="mt-4 text-sm text-muted">
            {fee ? <>Registration fee: <strong>{money(registration.tutor_fee_amount, pricing.currency)}</strong> (verified by our office).</> : 'Registration is free.'}{' '}
            We place tutors with families and with schools. When we place you at a school, you pay {site.name} a placement fee that we agree with you before you start.
          </p>
        )}
      </PageHero>

      <section className="container-page py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Users, title: 'Families come to you', text: 'We match you with students who fit your subjects and level.' },
            { icon: MapPin, title: 'Teach near you', text: 'Choose the sub-cities you can travel to.' },
            { icon: CalendarClock, title: 'Your schedule', text: 'Tell us when you are available — weekdays, evenings or weekends.' },
            { icon: Banknote, title: 'Reliable payment', text: 'The agency collects fees from families and pays you on time.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <Icon className="size-7 text-brand-600" />
              <h3 className="mt-4 font-sans font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-8">
        <SectionHeading eyebrow="The process" title="How applications work" />
        <div className="mt-10">
          <Steps
            steps={[
              { title: 'Create your account', text: 'Register with your phone number and a password.' },
              { title: 'Complete your profile', text: 'Add your education, subjects, grades, areas, availability and photo.' },
              { title: 'Upload documents', text: 'ID and education documents, plus a guarantor. These stay private.' },
              { title: 'Interview & approval', text: 'We review, call you for an interview and publish your profile once approved.' },
            ]}
          />
        </div>
      </section>

      <section className="container-page py-16">
        <div className="card grid gap-8 p-8 sm:p-10 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Who can apply?</h2>
            <ul className="mt-5 space-y-3">
              {['Qualified teachers', 'University graduates', 'Current university students (2nd year and above)', 'Subject specialists for exam preparation'].map((t) => (
                <li key={t} className="flex gap-3"><BadgeCheck className="size-5 shrink-0 text-brand-600" /> {t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Our standards</h2>
            <ul className="mt-5 space-y-3 text-muted">
              <li>• Honest, verifiable documents</li>
              <li>• Respectful, punctual and safe behaviour in family homes</li>
              <li>• All arrangements with agency families go through the agency</li>
              <li>• Regular progress updates to parents and the office</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}
