import { PHOTOS } from '@/lib/images'
import type { Metadata } from 'next'
import { Check, Landmark } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { createPublicClient } from '@/lib/supabase/public'
import { money } from '@/lib/format'
import { PageHero } from '@/components/site/sections'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = { title: 'Pricing', description: 'Transparent home tutoring fees, payment methods, refund and cancellation policy.' }

export default async function PricingPage() {
  const { pricing, policies, site, registration } = await getSettings()
  const supabase = createPublicClient()
  const methods = supabase ? ((await supabase.from('payment_methods').select('id, name').eq('is_active', true).order('sort_order')).data ?? []) : []

  return (
    <>
      <PageHero photo={PHOTOS.boyPaper} eyebrow="Pricing" title="Clear fees, agreed before lessons begin" description={pricing.intro} />
      <section className="container-page py-16">
        {pricing.tiers.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-3">
            {pricing.tiers.map((t, i) => (
              <div key={t.name} className={`card relative flex flex-col p-8 ${i === 1 ? 'ring-2 ring-brand-600' : ''}`}>
                <h2 className="font-sans text-lg font-semibold">{t.name}</h2>
                <p className="mt-4">
                  {t.from > 0 ? (
                    <>
                      <span className="text-sm text-muted">from </span>
                      <span className="text-4xl font-bold">{money(t.from, pricing.currency)}</span>
                      <span className="text-muted"> {t.unit}</span>
                    </>
                  ) : (
                    <span className="text-2xl font-semibold text-brand-700">Call for a quote</span>
                  )}
                </p>
                <p className="mt-4 flex-1 text-muted">{t.description}</p>
                <ButtonLink href="/request" className="mt-8" variant={i === 1 ? 'primary' : 'secondary'}>Request a tutor</ButtonLink>
              </div>
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center">
            <p className="text-muted">Our office gives you an exact quote based on your child’s grade, subjects and schedule.</p>
            <ContactButtons site={site} className="mt-6 justify-center" />
          </div>
        )}

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <h2 className="font-sans text-lg font-semibold">What is included</h2>
            <ul className="mt-4 space-y-3">
              {[
                'Matching with a verified tutor',
                'Trial lesson before you commit',
                'Free tutor replacement if needed',
                'Regular progress follow-up by our office',
                'Official receipts for every payment',
                registration.parent_fee_enabled && registration.parent_fee_amount > 0 ? null : 'No registration fee for parents',
              ]
                .filter(Boolean)
                .map((t) => (
                  <li key={t} className="flex gap-3"><Check className="size-5 shrink-0 text-brand-600" /> {t}</li>
                ))}
            </ul>
          </div>
          <div className="card p-8">
            <h2 className="flex items-center gap-2 font-sans text-lg font-semibold"><Landmark className="size-5 text-brand-600" /> How to pay</h2>
            {methods.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {methods.map((m) => <li key={m.id} className="rounded-full bg-sand px-3 py-1.5 text-sm font-medium">{m.name}</li>)}
              </ul>
            ) : (
              <p className="mt-4 text-muted">Bank transfer, mobile money or cash at our office.</p>
            )}
            <p className="mt-4 text-sm text-muted">
              Payment details are given by our office after you confirm a tutor. Always pay to the agency’s official accounts — never to an individual. Every payment is checked by our office before it is confirmed.
            </p>
          </div>
        </div>

        <div id="policies" className="mt-12 grid gap-6 md:grid-cols-2">
          {[
            ['Trial lesson', policies.trial],
            ['Tutor replacement', policies.replacement],
            ['Cancellation', policies.cancellation],
            ['Refunds', policies.refund],
          ]
            .filter(([, v]) => v)
            .map(([t, v]) => (
              <div key={t} className="rounded-2xl border border-ink/8 bg-white/60 p-6">
                <h3 className="font-sans font-semibold">{t}</h3>
                <p className="mt-2 text-muted">{v}</p>
              </div>
            ))}
        </div>
      </section>
    </>
  )
}
