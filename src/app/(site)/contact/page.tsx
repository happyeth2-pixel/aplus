import { PHOTOS } from '@/lib/images'
import type { Metadata } from 'next'
import { Clock, MapPin, Phone } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { getCurrentProfile } from '@/lib/auth'
import { formatPhone } from '@/lib/phone'
import { PageHero } from '@/components/site/sections'
import { ContactButtons } from '@/components/site/contact'
import { ContactForm } from '@/components/contact-form'

export const metadata: Metadata = { title: 'Contact us', description: 'Call, WhatsApp or message our office about home tutoring.' }

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const [{ site }, profile, sp] = await Promise.all([getSettings(), getCurrentProfile(), searchParams])
  return (
    <>
      <PageHero photo={PHOTOS.addisDay} eyebrow="Contact" title="We are here to help" description="Phone and WhatsApp are the fastest way to reach us. You can also send a message and we will call you back.">
        <ContactButtons site={site} size="lg" />
      </PageHero>
      <section className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_380px]">
        <div className="card p-6 sm:p-8">
          <h2 className="mb-6 font-sans text-xl font-semibold">Send us a message</h2>
          <ContactForm defaultKind={sp.kind} defaults={{ name: profile?.full_name, phone: profile?.phone }} />
        </div>
        <aside className="space-y-5">
          <div className="card space-y-4 p-6">
            {site.phone && (
              <p className="flex gap-3"><Phone className="size-5 text-brand-600" /> <span><span className="block text-sm text-muted">Phone</span><strong>{formatPhone(site.phone)}</strong></span></p>
            )}
            <p className="flex gap-3"><MapPin className="size-5 text-brand-600" /> <span><span className="block text-sm text-muted">Office</span><strong>{site.address}</strong></span></p>
            <p className="flex gap-3"><Clock className="size-5 text-brand-600" /> <span><span className="block text-sm text-muted">Hours</span><strong>{site.office_hours}</strong></span></p>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
            <p className="font-semibold">Safety concern or complaint?</p>
            <p className="mt-1">Choose “Complaint” as the topic, or call us directly. Every complaint is reviewed by a manager.</p>
          </div>
        </aside>
      </section>
    </>
  )
}
