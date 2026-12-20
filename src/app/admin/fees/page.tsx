import type { Metadata } from 'next'
import Link from 'next/link'
import { Coins, Database } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { CHARGE_KINDS, CHARGE_STATUSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { cancelTutorCharge } from '@/app/actions/billing'
import { Badge, EmptyState, PageHeader, Section, StatCard } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { StatusTabs, Table, Td } from '@/components/dashboard/admin-ui'
import { TutorChargeForm } from '@/components/dashboard/billing-forms'
import type { TutorCharge } from '@/lib/types'

export const metadata: Metadata = { title: 'Tutor fees' }

type Row = TutorCharge & { tutors: { first_name: string; last_name: string } | null; tutoring_requests: { reference: string; school_name: string | null } | null }

export default async function AdminFeesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['open', 'paid', 'cancelled', 'all'].includes(sp.status ?? '') ? sp.status! : 'open'
  const supabase = await createClient()
  let query = supabase
    .from('tutor_charges')
    .select('*, tutors(first_name, last_name), tutoring_requests(reference, school_name)')
    .order('created_at', { ascending: false })
    .limit(200)
  if (status !== 'all') query = query.eq('status', status)
  const [{ data, error }, { data: tutorRows }, { data: totals }, { registration, pricing }] = await Promise.all([
    query,
    supabase.from('tutors').select('id, first_name, last_name').eq('application_status', 'approved').order('first_name'),
    supabase.from('tutor_charges').select('amount, paid_amount, status'),
    getSettings(),
  ])
  const rows = (data ?? []) as unknown as Row[]
  const tutors = (tutorRows ?? []).map((t) => ({ id: t.id as string, label: `${t.first_name} ${t.last_name}` }))
  const all = totals ?? []
  const outstanding = all.filter((c) => c.status === 'open').reduce((s, c) => s + Number(c.amount) - Number(c.paid_amount), 0)
  const collected = all.reduce((s, c) => s + Number(c.paid_amount), 0)

  return (
    <>
      <PageHeader
        eyebrow="Money in"
        title="Tutor fees"
        description="Fees tutors pay A Plus: school placement fees and any other agreed fee. Registration fees are set in Settings."
      />

      {error ? (
        <EmptyState
          icon={Database}
          title="Run the new database migration"
          description={<>Open Supabase → SQL Editor and run <code className="rounded bg-sand px-1 break-all">supabase/migrations/20261219000006_schools_tutor_fees.sql</code>. Then this page works.</>}
        />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard label="Outstanding" value={money(outstanding, pricing.currency)} icon={Coins} tone="amber" />
            <StatCard label="Collected" value={money(collected, pricing.currency)} icon={Coins} tone="green" />
            <StatCard
              label={registration.tutor_fee_enabled ? 'Registration fee (on)' : 'Registration fee (off)'}
              value={registration.tutor_fee_enabled ? money(registration.tutor_fee_amount, pricing.currency) : '—'}
              icon={Coins}
              tone="blue"
              href="/admin/settings"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
            <div>
              <div className="mb-4">
                <StatusTabs
                  base="/admin/fees"
                  current={status}
                  tabs={[{ value: 'open', label: 'Unpaid' }, { value: 'paid', label: 'Paid' }, { value: 'cancelled', label: 'Cancelled' }, { value: 'all', label: 'All' }]}
                />
              </div>
              <Table head={['Fee', 'Tutor', 'Amount', 'Status', '']} empty={rows.length === 0 ? <EmptyState icon={Coins} title="No fees here" className="m-4 border-0" /> : null}>
                {rows.map((c) => (
                  <tr key={c.id} className="hover:bg-sand/30">
                    <Td>
                      <span className="font-mono font-semibold">{c.reference}</span>
                      <span className="block max-w-64 truncate text-xs text-muted">{CHARGE_KINDS[c.kind]} · {c.description}</span>
                      {c.tutoring_requests && c.request_id && (
                        <Link href={`/admin/requests/${c.request_id}`} className="text-xs font-medium text-brand-700 hover:underline">
                          {c.tutoring_requests.school_name ?? c.tutoring_requests.reference}
                        </Link>
                      )}
                    </Td>
                    <Td>
                      <Link href={`/admin/tutors/${c.tutor_id}`} className="font-medium hover:underline">{c.tutors ? `${c.tutors.first_name} ${c.tutors.last_name}` : '—'}</Link>
                      <span className="block text-xs text-muted">{formatDate(c.created_at)}{c.due_date ? ` · due ${formatDate(c.due_date)}` : ''}</span>
                    </Td>
                    <Td className="font-semibold tabular-nums">{money(c.amount, pricing.currency)}</Td>
                    <Td><Badge tone={CHARGE_STATUSES[c.status].tone}>{CHARGE_STATUSES[c.status].label}</Badge></Td>
                    <Td>
                      {c.status === 'open' && Number(c.paid_amount) === 0 && (
                        <ConfirmAction action={cancelTutorCharge} values={{ id: c.id }} label="Cancel" variant="ghost" title={`Cancel ${c.reference}?`} confirmLabel="Cancel fee" confirmVariant="danger" />
                      )}
                    </Td>
                  </tr>
                ))}
              </Table>
            </div>
            <Section title="Issue a fee" description="For a school placement, open the school request and issue it there so it is linked.">
              <TutorChargeForm tutors={tutors} defaultKind="other" />
            </Section>
          </div>
        </>
      )}
    </>
  )
}
