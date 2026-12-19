import { PHOTOS } from '@/lib/images'
import type { Metadata } from 'next'
import { ChevronDown } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { getSettings } from '@/lib/settings'
import { PageHero } from '@/components/site/sections'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = { title: 'Frequently asked questions', description: 'Answers about finding a tutor, safety, payments and becoming a tutor.' }

const CATEGORY: Record<string, string> = { parents: 'For parents', safety: 'Safety & verification', payments: 'Payments', tutors: 'For tutors', general: 'General' }

export default async function FaqPage() {
  const supabase = createPublicClient()
  const [{ site }, faqs] = await Promise.all([
    getSettings(),
    supabase ? supabase.from('faqs').select('*').eq('is_published', true).order('sort_order').then((r) => r.data ?? []) : Promise.resolve([]),
  ])
  const groups = Object.entries(
    (faqs as { id: number; question: string; answer: string; category: string }[]).reduce<Record<string, typeof faqs>>((acc, f) => {
      ;(acc[f.category] ??= []).push(f)
      return acc
    }, {}),
  )
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <PageHero photo={PHOTOS.books} eyebrow="FAQ" title="Frequently asked questions" />
      <section className="container-page max-w-3xl py-16">
        {groups.length === 0 && <p className="text-muted">No questions yet.</p>}
        {groups.map(([cat, list]) => (
          <div key={cat} className="mb-10">
            <h2 className="mb-4 font-sans text-sm font-semibold tracking-widest text-brand-600 uppercase">{CATEGORY[cat] ?? cat}</h2>
            <div className="space-y-3">
              {list.map((f) => (
                <details key={f.id} className="group card overflow-hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold">
                    {f.question}
                    <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-5 leading-relaxed text-muted">{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
        <div className="card mt-12 p-8 text-center">
          <p className="font-semibold">Still have a question?</p>
          <ContactButtons site={site} className="mt-4 justify-center" />
        </div>
      </section>
    </>
  )
}
