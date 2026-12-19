import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Printer } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileMap } from '@/lib/billing'
import { PAYMENT_STATUSES, periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { Badge, DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { ConfirmAction } from '@/components/ui/confirm'
import { cancelInvoice } from '@/app/actions/billing'
import { InvoiceBadge } from '@/components/dashboard/billing-ui'
import { InvoicePaymentForm } from '@/components/dashboard/billing-forms'
import { AdminNotes } from '@/components/dashboard/admin-notes'
import type { PaymentMethod } from '@/lib/types'

export const metadata: Metadata = { title: 'Invoice' }

export default async function AdminInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin()
  const supabase = await createClient()
  const { data: inv } = await supabase
    .from('invoices')
    .select('*, placements(reference, student_name), tutors(first_name, last_name), tutor_payouts(reference, paid_at)')
    .eq('id', id)
    .maybeSingle()
  if (!inv) notFound()
  const [{ data: payments }, { data: methods }, { count: lessonCount }, people] = await Promise.all([
    supabase.from('payments').select('id, reference, amount, status, transaction_ref, created_at, payment_methods(name)').eq('invoice_id', id).order('created_at'),
    supabase.from('payment_methods').select('*').eq('is_active', true).eq('kind', 'manual').order('sort_order'),
    supabase.from('lessons').select('id', { count: 'exact', head: true }).eq('invoice_id', id),
    profileMap(supabase, [inv.parent_id]),
  ])
  const placement = inv.placements as { reference: string; student_name: string | null } | null
  const tutor = inv.tutors as { first_name: string; last_name: string } | null
  const payout = inv.tutor_payouts as { reference: string; paid_at: string } | null
  const parent = inv.parent_id ? people.get(inv.parent_id) : null
  const balance = Math.max(Number(inv.total) - Number(inv.paid_amount), 0)
  const pays = (payments ?? []) as unknown as { id: string; reference: string; amount: number; status: keyof typeof PAYMENT_STATUSES; transaction_ref: string | null; created_at: string; payment_methods: { name: string } | null }[]

  return (
    <>
      <Link href="/admin/invoices" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All invoices</Link>
      <PageHeader
        title={`Invoice ${inv.reference}`}
        description={`${inv.kind === 'placement_fee' ? 'Placement fee' : `Tuition — ${periodLabel(inv.period_start)}`} · issued ${formatDate(inv.created_at)}`}
        actions={
          <div className="flex items-center gap-2">
            <InvoiceBadge status={inv.status} dueDate={inv.due_date} />
            <ButtonLink href={`/invoice/${inv.id}`} variant="secondary" size="sm"><Printer className="size-4" /> Print</ButtonLink>
          </div>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Details">
            <DefinitionList
              items={[
                ['Placement', <Link key="pl" href={`/admin/placements/${inv.placement_id}`} className="text-brand-700 hover:underline">{placement?.reference}{placement?.student_name ? ` · ${placement.student_name}` : ''}</Link>],
                ['Family', parent ? `${parent.full_name} · ${formatPhone(parent.phone)}` : 'Guest family'],
                ['Tutor', tutor ? `${tutor.first_name} ${tutor.last_name}` : '—'],
                ...(inv.kind === 'tuition'
                  ? ([
                      ['Period', `${formatDate(inv.period_start)} – ${formatDate(inv.period_end)}`],
                      ['Hours billed', `${Number(inv.hours)} h (${lessonCount ?? 0} lessons)`],
                      ['Rate', money(inv.rate)],
                    ] as [string, string][])
                  : []),
                ['Subtotal', money(inv.subtotal)],
                ['Adjustment', money(inv.adjustment)],
                ['Total', <strong key="t">{money(inv.total)}</strong>],
                ['Agency commission', money(inv.commission_amount)],
                ['Tutor share', money(inv.tutor_amount)],
                ['Paid by family', money(inv.paid_amount)],
                ['Due date', formatDate(inv.due_date)],
                ['Tutor payout', payout ? `${payout.reference} on ${formatDate(payout.paid_at)}` : inv.kind === 'tuition' ? 'Not paid out yet' : 'n/a'],
                ['Note to family', inv.note ?? '—'],
              ]}
            />
          </Section>
          <Section title="Payments">
            {pays.length === 0 ? (
              <p className="text-sm text-muted">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-ink/6">
                {pays.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <Link href={`/admin/payments/${p.id}`} className="font-mono font-semibold text-brand-700 hover:underline">{p.reference}</Link>
                    <span className="text-muted">{p.payment_methods?.name ?? '—'}{p.transaction_ref ? ` · ${p.transaction_ref}` : ''} · {formatDate(p.created_at)}</span>
                    <span className="ml-auto font-semibold tabular-nums">{money(p.amount)}</span>
                    <Badge tone={PAYMENT_STATUSES[p.status].tone}>{PAYMENT_STATUSES[p.status].label}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
        <aside className="space-y-6">
          {inv.status === 'issued' && (
            <Section title="Record a payment" description={`Balance: ${money(balance)}`}>
              <InvoicePaymentForm invoiceId={inv.id} balance={balance} methods={(methods ?? []) as PaymentMethod[]} />
            </Section>
          )}
          {inv.status === 'issued' && (
            <Section title="Cancel invoice" description="Releases its lessons so they can be billed again. Not possible once payments exist.">
              <ConfirmAction action={cancelInvoice} values={{ id: inv.id }} label="Cancel invoice" variant="danger" title={`Cancel ${inv.reference}?`} confirmLabel="Cancel invoice" confirmVariant="danger" />
            </Section>
          )}
          <AdminNotes entity="invoice" entityId={inv.id} />
        </aside>
      </div>
    </>
  )
}
