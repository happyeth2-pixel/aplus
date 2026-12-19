import type { Metadata } from 'next'
import { ArrowRight, ClipboardList, HeartHandshake, MessageSquareText, PhoneCall, Search, ShieldCheck, Sparkles, UserCheck, Wallet } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { PageHero, SectionHeading } from '@/components/site/sections'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = {
  title: 'How it works',
  description: 'From your first call to regular progress reports: how our agency matches your child with a verified home tutor.',
}

const STEPS = [
  { icon: ClipboardList, title: 'You send a request', text: 'Online, by phone or WhatsApp. Tell us the grade, subjects, area and schedule. No account needed.' },
  { icon: PhoneCall, title: 'Our office calls you', text: 'We confirm your needs, learning goals, tutor preferences and budget.' },
  { icon: Search, title: 'We review and select', text: 'Our team shortlists verified tutors who match your grade, subjects, area and timing.' },
  { icon: UserCheck, title: 'We propose a tutor', text: 'We share the tutor’s profile and qualifications with you. You can ask for another option.' },
  { icon: Sparkles, title: 'Trial lesson & confirmation', text: 'Your child meets the tutor. If you are happy, you confirm and we fix the schedule.' },
  { icon: Wallet, title: 'Payment is arranged', text: 'You pay the agency by bank transfer, mobile money or at our office. Every payment is verified and receipted.' },
  { icon: HeartHandshake, title: 'Tutoring begins', text: 'The tutor comes to your home at the agreed times. The agency pays the tutor.' },
  { icon: MessageSquareText, title: 'Feedback & follow-up', text: 'We check in regularly, share progress, and replace the tutor quickly if needed.' },
]

export default async function HowItWorksPage() {
  const { site } = await getSettings()
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="We take care of everything between your request and your child’s progress"
        description="You deal with one trusted office — not with strangers. Here is exactly what happens."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/request" size="lg">Request a tutor <ArrowRight className="size-5" /></ButtonLink>
          <ButtonLink href="/tutors" size="lg" variant="secondary">Browse tutors</ButtonLink>
        </div>
      </PageHero>

      <section className="container-page py-16">
        <ol className="relative mx-auto max-w-3xl">
          <div className="absolute top-4 bottom-4 left-6 w-px bg-gradient-to-b from-brand-300 via-brand-200 to-transparent" aria-hidden />
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative flex gap-6 pb-10 last:pb-0">
              <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-brand-600 shadow-soft ring-1 ring-ink/8">
                <Icon className="size-6" />
              </span>
              <div className="pt-1.5">
                <p className="text-xs font-semibold tracking-widest text-brand-600 uppercase">Step {i + 1}</p>
                <h2 className="mt-1 font-sans text-xl font-semibold">{title}</h2>
                <p className="mt-1.5 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page py-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <ShieldCheck className="size-8 text-brand-600" />
            <h2 className="mt-4 text-2xl font-semibold">Why go through the agency?</h2>
            <ul className="mt-4 space-y-2 text-muted">
              <li>• Every tutor is identity-checked, interviewed and has a guarantor.</li>
              <li>• You get receipts and a clear record of every payment.</li>
              <li>• If something goes wrong, we are accountable and act quickly.</li>
              <li>• Free replacement if the tutor is not the right fit.</li>
            </ul>
          </div>
          <div className="card p-8">
            <SectionHeading title="Questions?" description={`Our office is open ${site.office_hours}.`} />
            <ContactButtons site={site} className="mt-6" />
          </div>
        </div>
      </section>
    </>
  )
}
