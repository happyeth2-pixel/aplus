import type { Metadata } from 'next'
import { AlertTriangle, BadgeCheck, FileCheck2, IdCard, Lock, RefreshCcw, UserCheck, Users } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { PageHero, SectionHeading } from '@/components/site/sections'
import { ButtonLink } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Trust & safety', description: 'How we verify tutors, protect families and handle complaints, refunds and replacements.' }

export default async function SafetyPage() {
  const { policies } = await getSettings()
  return (
    <>
      <PageHero
        eyebrow="Trust & safety"
        title="A tutor in your home should be someone you can trust"
        description={policies.safety || 'Every tutor is checked by our office before their profile goes live.'}
      />
      <section className="container-page py-16">
        <SectionHeading eyebrow="Verification" title="What we check before a tutor is approved" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: IdCard, title: 'Identity', text: 'Original government ID (Fayda, Kebele ID or passport) or a university student ID, checked by our staff.' },
            { icon: FileCheck2, title: 'Qualifications', text: 'Degrees, diplomas, transcripts or student IDs reviewed against the tutor’s stated education.' },
            { icon: UserCheck, title: 'Interview', text: 'An in-person or phone interview about subject knowledge, teaching approach and conduct.' },
            { icon: Users, title: 'Guarantor', text: 'A guarantor’s name and phone number is recorded and contacted for every tutor.' },
            { icon: BadgeCheck, title: 'Verified badge', text: 'Only tutors whose documents have been checked show the “Verified” badge.' },
            { icon: Lock, title: 'Private documents', text: 'Tutor documents are stored privately and only seen by our verification team.' },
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
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <h2 className="text-2xl font-semibold">Tips for families</h2>
            <ul className="mt-4 space-y-2 text-muted">
              <li>• Make arrangements through the agency only — never pay a tutor directly.</li>
              <li>• For young children, an adult should be at home during lessons.</li>
              <li>• Tell us immediately if a lesson is missed or anything feels wrong.</li>
              <li>• Our staff will never ask you to pay into a personal account.</li>
            </ul>
          </div>
          <div className="card flex flex-col p-8">
            <AlertTriangle className="size-8 text-gold-500" />
            <h2 className="mt-4 text-2xl font-semibold">Report a concern</h2>
            <p className="mt-2 flex-1 text-muted">Complaints are handled confidentially by a manager. Serious concerns lead to immediate suspension while we investigate.</p>
            <ButtonLink href="/contact?kind=complaint" variant="secondary" className="mt-6 self-start">Report a concern</ButtonLink>
          </div>
        </div>
      </section>

      <section id="policies" className="container-page py-16">
        <SectionHeading eyebrow="Policies" title="Trial, replacement, cancellation and refunds" />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[
            { icon: BadgeCheck, title: 'Trial lesson', text: policies.trial },
            { icon: RefreshCcw, title: 'Tutor replacement', text: policies.replacement },
            { icon: AlertTriangle, title: 'Cancellation', text: policies.cancellation },
            { icon: FileCheck2, title: 'Refunds', text: policies.refund },
          ]
            .filter((p) => p.text)
            .map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4 rounded-2xl border border-ink/8 bg-white/60 p-6">
                <Icon className="size-6 shrink-0 text-brand-600" />
                <div>
                  <h3 className="font-sans font-semibold">{title}</h3>
                  <p className="mt-1.5 text-muted">{text}</p>
                </div>
              </div>
            ))}
        </div>
      </section>
    </>
  )
}
