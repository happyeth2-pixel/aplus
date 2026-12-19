import type { Metadata } from 'next'
import { ArrowRight, ClipboardList, HeartHandshake, MessageSquareText, PhoneCall, Search, Sparkles, UserCheck, Wallet } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { getDict } from '@/lib/i18n/server'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'
import { Walkthrough } from '@/components/fx/walkthrough'

export const metadata: Metadata = {
  title: 'How it works',
  description: 'From your first call to regular progress reports: how our agency matches your child with a verified home tutor.',
}

const ROOMS = [
  { icon: <ClipboardList />, title: 'You send a request', text: 'Online, by phone or WhatsApp. No account needed.' },
  { icon: <PhoneCall />, title: 'We call you', text: 'Grade, subjects, schedule and budget — in one short call.' },
  { icon: <Search />, title: 'We pick the best match', text: 'Only verified tutors who fit your area and timing.' },
  { icon: <UserCheck />, title: 'Meet your tutor', text: 'See their profile. Ask for another anytime.' },
  { icon: <Sparkles />, title: 'Trial lesson', text: 'Happy? Confirm and we fix the schedule.' },
  { icon: <Wallet />, title: 'Pay the agency', text: 'telebirr, bank transfer or at our office. Every payment verified and receipted.' },
  { icon: <HeartHandshake />, title: 'Lessons at home', text: 'Your tutor comes to you. We pay the tutor.' },
  { icon: <MessageSquareText />, title: 'We keep checking in', text: 'Monthly progress reports and quick replacement if needed.' },
]

export default async function HowItWorksPage() {
  const [{ site }, { t }] = await Promise.all([getSettings(), getDict()])
  return (
    <>
      <Walkthrough
        rooms={ROOMS}
        labels={{ enter: t.fx.enterHouse, next: t.fx.nextRoom, last: t.fx.lastRoom, step: t.fx.step }}
        intro={
          <>
            <p className="eyebrow">{t.nav.how}</p>
            <h1 className="mt-4 text-5xl leading-[1.02] font-bold tracking-tight text-brand-800 sm:text-7xl">
              8 rooms.<br />One trusted office.
            </h1>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/request" size="lg" variant="gold">{t.common.requestTutor} <ArrowRight className="size-5" /></ButtonLink>
              <ButtonLink href="/tutors" size="lg" variant="secondary">{t.common.browseTutors}</ButtonLink>
            </div>
          </>
        }
      />
      <section className="container-page py-16 text-center">
        <h2 className="text-3xl font-bold sm:text-4xl">{t.home.finalTitle}</h2>
        <ContactButtons site={site} className="mt-6 justify-center" t={t.common} />
      </section>
    </>
  )
}
