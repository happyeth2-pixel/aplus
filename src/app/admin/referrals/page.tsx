import type { Metadata } from 'next'
import Link from 'next/link'
import { Gift } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getBusinessSettings } from '@/lib/settings'
import { profileMap } from '@/lib/billing'
import { formatDate, money } from '@/lib/format'
import { Badge, EmptyState, PageHeader } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { StatusTabs, Table, Td } from '@/components/dashboard/admin-ui'
import { updateReferral } from '@/app/actions/engagement'

export const metadata: Metadata = { title: 'Referrals' }

const STATUS = {
  pending: { label: 'Signed up', tone: 'blue' },
  qualified: { label: 'Reward due', tone: 'amber' },
  rewarded: { label: 'Rewarded', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'gray' },
} as const

export default async function AdminReferralsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['pending', 'qualified', 'rewarded', 'rejected', 'all'].includes(sp.status ?? '') ? sp.status! : 'qualified'
  const supabase = await createClient()
  let query = supabase.from('referrals').select('*')
  if (status !== 'all') query = query.eq('status', status)
  const [{ data }, business] = await Promise.all([query.order('created_at', { ascending: false }).limit(200), getBusinessSettings()])
  const rows = data ?? []
  const people = await profileMap(supabase, rows.flatMap((r) => [r.referrer_id, r.referred_id]))

  return (
    <>
      <PageHeader
        title="Referrals"
        description={
          business.referral_enabled
            ? `A referral qualifies automatically when the referred family’s first tuition invoice is paid. Current reward: ${money(business.referral_reward_amount)}.`
            : 'The referral programme is switched off in Settings. Existing referrals are kept.'
        }
      />
      <div className="mb-5">
        <StatusTabs base="/admin/referrals" current={status} tabs={[{ value: 'qualified', label: 'Reward due' }, { value: 'pending', label: 'Signed up' }, { value: 'rewarded', label: 'Rewarded' }, { value: 'rejected', label: 'Rejected' }, { value: 'all', label: 'All' }]} />
      </div>
      <Table head={['Referrer', 'Referred family', 'Status', 'Reward', 'Dates', '']} empty={rows.length === 0 ? <EmptyState icon={Gift} title="No referrals" className="m-4 border-0" /> : null}>
        {rows.map((r) => {
          const st = STATUS[r.status as keyof typeof STATUS]
          const a = people.get(r.referrer_id)
          const b = people.get(r.referred_id)
          return (
            <tr key={r.id} className="align-top hover:bg-sand/30">
              <Td><Link href={`/admin/parents/${r.referrer_id}`} className="font-medium text-brand-700 hover:underline">{a?.full_name ?? '—'}</Link></Td>
              <Td><Link href={`/admin/parents/${r.referred_id}`} className="font-medium text-brand-700 hover:underline">{b?.full_name ?? '—'}</Link></Td>
              <Td><Badge tone={st.tone}>{st.label}</Badge>{r.reward_note && <span className="mt-1 block max-w-56 text-xs text-muted">{r.reward_note}</span>}</Td>
              <Td className="tabular-nums">{r.reward_amount ? money(r.reward_amount) : '—'}</Td>
              <Td className="text-xs text-muted">Joined {formatDate(r.created_at)}{r.qualified_at && <><br />Qualified {formatDate(r.qualified_at)}</>}{r.rewarded_at && <><br />Rewarded {formatDate(r.rewarded_at)}</>}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  {r.status === 'qualified' && (
                    <ConfirmAction action={updateReferral} values={{ id: r.id, status: 'rewarded' }} label="Mark rewarded" title="Record the reward" description="How was the reward given?" noteName="note" noteLabel="e.g. 500 ETB discount on INV-2004" noteRequired confirmLabel="Save" />
                  )}
                  {r.status === 'pending' && (
                    <ConfirmAction action={updateReferral} values={{ id: r.id, status: 'qualified', reward_amount: String(business.referral_reward_amount) }} label="Qualify now" variant="ghost" title="Mark as qualified?" description="Use this if the family qualified outside the normal invoice flow." confirmLabel="Qualify" />
                  )}
                  {(r.status === 'pending' || r.status === 'qualified') && (
                    <ConfirmAction action={updateReferral} values={{ id: r.id, status: 'rejected' }} label="Reject" variant="ghost" title="Reject this referral?" noteName="note" noteLabel="Reason (e.g. same household)" confirmLabel="Reject" confirmVariant="danger" />
                  )}
                </div>
              </Td>
            </tr>
          )
        })}
      </Table>
    </>
  )
}
