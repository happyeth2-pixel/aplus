import { Gift } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getBusinessSettings, getSettings } from '@/lib/settings'
import { SITE_URL } from '@/lib/env'
import { formatDate, money } from '@/lib/format'
import { Badge, EmptyState, PageHeader, Section } from '@/components/ui/misc'
import { CopyButton } from '@/components/copy-button'

const STATUS = {
  pending: { label: 'Signed up — waiting for first paid month', tone: 'blue' },
  qualified: { label: 'Reward due', tone: 'amber' },
  rewarded: { label: 'Reward given', tone: 'green' },
  rejected: { label: 'Not eligible', tone: 'gray' },
} as const

export default async function ParentReferralsPage() {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const [business, { site, pricing }, { data: me }, { data: refs }] = await Promise.all([
    getBusinessSettings(),
    getSettings(),
    supabase.from('parents').select('referral_code').eq('id', profile.id).single(),
    supabase.from('my_referrals').select('*').order('created_at', { ascending: false }),
  ])
  const code = me?.referral_code as string | undefined
  const link = `${SITE_URL}/register?ref=${code ?? ''}`
  const message = `I use ${site.name} for home tutoring. Sign up with my code ${code} : ${link}`
  // wa.me without a number lets the parent choose the contact to share with.
  const wa = `https://wa.me/?text=${encodeURIComponent(message)}`

  return (
    <>
      <PageHeader title="Refer a family" description="Know a family looking for a tutor? Share your code." />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Section title="Your referral code">
          {!business.referral_enabled ? (
            <p className="text-sm text-muted">The referral programme is not running at the moment, but you are still welcome to recommend us.</p>
          ) : (
            <p className="mb-4 text-sm">
              When a family signs up with your code and pays their first month of tutoring, you receive{' '}
              <strong>{business.referral_reward_amount > 0 ? money(business.referral_reward_amount, pricing.currency) : 'a reward'}</strong> (as a discount or as agreed with our office).
            </p>
          )}
          {code && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-brand-50 px-5 py-3 font-mono text-2xl font-bold tracking-[0.3em] text-brand-900">{code}</span>
                <CopyButton text={code} label="Copy code" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton text={link} label="Copy sign-up link" />
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white">Share on WhatsApp</a>
              </div>
            </div>
          )}
        </Section>
        <Section title="Families you referred">
          {(refs ?? []).length === 0 ? (
            <EmptyState icon={Gift} title="No referrals yet" description="Families who sign up with your code appear here (first name only)." />
          ) : (
            <ul className="divide-y divide-ink/6">
              {(refs ?? []).map((r) => {
                const st = STATUS[r.status as keyof typeof STATUS]
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <span className="font-semibold">{r.referred_first_name}</span>
                    <span className="text-muted">joined {formatDate(r.created_at)}</span>
                    <span className="ml-auto flex items-center gap-2">
                      {r.reward_amount && <span className="tabular-nums">{money(r.reward_amount, pricing.currency)}</span>}
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </Section>
      </div>
    </>
  )
}
