import type { Metadata } from 'next'
import { Star, Trash2 } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { deleteContent, moderateReview } from '@/app/actions/admin'
import { formatDate } from '@/lib/format'
import { Badge, PageHeader, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { InlineAction } from '@/components/dashboard/admin-actions'
import { FaqForm, TestimonialForm } from '@/components/dashboard/admin-forms'

export const metadata: Metadata = { title: 'Website content' }

export default async function ContentPage() {
  await requireAdmin()
  const supabase = await createClient()
  const [faqs, testimonials, reviews] = await Promise.all([
    supabase.from('faqs').select('*').order('sort_order'),
    supabase.from('testimonials').select('*').order('sort_order'),
    supabase.from('reviews').select('*, tutors(first_name, last_name), parents(profiles(full_name))').order('created_at', { ascending: false }).limit(50),
  ])
  type Review = { id: string; rating: number; comment: string | null; status: string; created_at: string; tutors: { first_name: string; last_name: string } | null; parents: { profiles: { full_name: string } | null } | null }
  return (
    <>
      <PageHeader title="Website content" description="FAQs, testimonials and parent reviews. Homepage text, policies and pricing are under Settings." />
      <div className="space-y-8">
        <Section title="Parent reviews" description="Reviews appear on tutor profiles only after you approve them.">
          {(reviews.data ?? []).length === 0 ? (
            <p className="text-sm text-muted">No reviews yet.</p>
          ) : (
            <ul className="divide-y divide-ink/8">
              {((reviews.data ?? []) as unknown as Review[]).map((r) => (
                <li key={r.id} className="flex flex-wrap items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {r.tutors ? `${r.tutors.first_name} ${r.tutors.last_name}` : 'Tutor'} · <span className="inline-flex items-center gap-0.5">{r.rating}<Star className="size-3.5 fill-gold-400 text-gold-400" /></span>
                    </p>
                    {r.comment && <p className="text-sm">{r.comment}</p>}
                    <p className="text-xs text-muted">{r.parents?.profiles?.full_name ?? 'Parent'} · {formatDate(r.created_at)}</p>
                  </div>
                  <Badge tone={r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}>{r.status}</Badge>
                  {r.status !== 'approved' && <InlineAction action={moderateReview} values={{ id: r.id, status: 'approved' }}>Approve</InlineAction>}
                  {r.status !== 'rejected' && <InlineAction action={moderateReview} values={{ id: r.id, status: 'rejected' }} variant="ghost">Reject</InlineAction>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="Testimonials" description="Only publish real testimonials, with the person’s permission.">
            <TestimonialForm />
            <ul className="mt-6 divide-y divide-ink/8">
              {(testimonials.data ?? []).map((t) => (
                <li key={t.id} className="flex items-start gap-3 py-3">
                  <div className="flex-1 text-sm">
                    <p>“{t.body}”</p>
                    <p className="mt-1 text-muted">— {t.author_name}{t.author_role ? `, ${t.author_role}` : ''}</p>
                  </div>
                  {t.is_published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}
                  <ConfirmAction action={deleteContent} values={{ table: 'testimonials', id: String(t.id) }} label={<Trash2 className="size-4" />} variant="ghost" confirmVariant="danger" title="Delete this testimonial?" confirmLabel="Delete" />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="FAQs">
            <FaqForm />
            <div className="mt-6 space-y-3">
              {(faqs.data ?? []).map((f) => (
                <details key={f.id} className="rounded-xl border border-ink/8 p-3">
                  <summary className="cursor-pointer text-sm font-semibold">{f.question} {!f.is_published && <Badge className="ml-1">Hidden</Badge>}</summary>
                  <div className="mt-3"><FaqForm faq={f} /></div>
                  <div className="mt-2">
                    <ConfirmAction action={deleteContent} values={{ table: 'faqs', id: String(f.id) }} label="Delete" variant="ghost" confirmVariant="danger" title="Delete this FAQ?" confirmLabel="Delete" />
                  </div>
                </details>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </>
  )
}
