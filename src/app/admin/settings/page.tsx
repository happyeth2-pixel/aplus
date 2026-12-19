import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { getBusinessSettings, getSettings } from '@/lib/settings'
import { PageHeader, Section } from '@/components/ui/misc'
import { BusinessForm, HomeForm, PoliciesForm, PricingForm, RegistrationForm, SiteForm } from '@/components/dashboard/settings-forms'

export const metadata: Metadata = { title: 'Settings' }

const SECTIONS = [
  ['contact', 'Contact & brand'],
  ['registration', 'Registration & fees'],
  ['business', 'Commission & services'],
  ['pricing', 'Pricing page'],
  ['policies', 'Policies'],
  ['homepage', 'Homepage'],
] as const

export default async function SettingsPage() {
  await requireAdmin()
  const [s, business] = await Promise.all([getSettings(), getBusinessSettings()])
  return (
    <>
      <PageHeader title="Settings" description="Every business rule here takes effect immediately — no code changes needed." />
      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-2">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-full bg-white px-3.5 py-1.5 text-sm font-medium shadow-soft hover:text-brand-700">{label}</a>
        ))}
      </nav>
      <div className="max-w-4xl space-y-6">
        <div id="contact" className="scroll-mt-24"><Section title="Contact & brand" description="Phone and WhatsApp are the main ways families reach you."><SiteForm v={s.site} /></Section></div>
        <div id="registration" className="scroll-mt-24"><Section title="Registration & fees" description="Control who can register and whether it costs money."><RegistrationForm v={s.registration} /></Section></div>
        <div id="business" className="scroll-mt-24"><Section title="Commission & services" description="Private — never shown publicly."><BusinessForm v={business} /></Section></div>
        <div id="pricing" className="scroll-mt-24"><Section title="Pricing page"><PricingForm v={s.pricing} /></Section></div>
        <div id="policies" className="scroll-mt-24"><Section title="Policies" description="Shown on the Trust & Safety and Pricing pages."><PoliciesForm v={s.policies} /></Section></div>
        <div id="homepage" className="scroll-mt-24"><Section title="Homepage"><HomeForm v={s.home} /></Section></div>
      </div>
    </>
  )
}
