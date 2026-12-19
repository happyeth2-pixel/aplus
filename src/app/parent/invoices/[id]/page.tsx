import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Printer } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { InvoiceBadge } from '@/components/dashboard/billing-ui'
import { PaymentHistory } from '@/components/dashboard/payment-history'
import { PaymentForm } from '@/components/payment-form'
import type { Payment, PaymentMethod } from '@/lib/types'

export default async function ParentInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const { data: inv } = await supabase.from('parent_invoices').select('*').eq('id', id).maybeSingle()
  if (!inv) notFound()
  const [{ pricing }, { data: pays }, { data: methods }] = await Promise.all([
    getSettings(),
    supabase.from('payments').select('*').eq('invoice_id', id).order('created_at', { ascending: false }),
    supabase.from('payment_methods').select('*').eq('is_active', true).order('sort_order'),
  ])
  const payments = (pays ?? []) as Payment[]
  const balance = Math.max(Number(inv.total) - Number(inv.paid_amount), 0)
  const pending = payments.some((p) => p.status === 'pending')

  return (
    <>
      <Link href="/parent/invoices" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All invoices</Link>
      <PageHeader
        title={`Invoice ${inv.reference}`}
        description={inv.kind === 'placement_fee' ? 'One-time placement fee' : `Tutoring for ${periodLabel(inv.period_start)}`}
        actions={
          <div className="flex items-center gap-2">
            <InvoiceBadge status={inv.status} dueDate={inv.due_date} />
            <ButtonLink href={`/invoice/${inv.id}`} variant="secondary" size="sm"><Printer className="size-4" /> Print</ButtonLink>
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section title="Summary">
            <DefinitionList
              items={[
                ['Placement', <Link key="p" href={`/parent/placements/${inv.placement_id}`} className="text-brand-700 hover:underline">{inv.placement_reference}</Link>],
                ...(inv.kind === 'tuition'
                  ? ([
                      ['Period', `${formatDate(inv.period_start)} – ${formatDate(inv.period_end)}`],
                      ['Confirmed hours', `${Number(inv.hours)} h`],
                      ['Rate', money(inv.rate, pricing.currency)],
                    ] as [string, string][])
                  : []),
                ['Subtotal', money(inv.subtotal, pricing.currency)],
                ...(Number(inv.adjustment) !== 0 ? ([['Adjustment', money(inv.adjustment, pricing.currency)]] as [string, string][]) : []),
                ['Total', <strong key="t">{money(inv.total, pricing.currency)}</strong>],
                ['Paid', money(inv.paid_amount, pricing.currency)],
                ['Due date', formatDate(inv.due_date)],
                ...(inv.note ? ([['Note', inv.note]] as [string, string][]) : []),
              ]}
            />
          </Section>
          <Section title="Payments for this invoice">
            <PaymentHistory payments={payments} methods={new Map((methods ?? []).map((m) => [m.id, m.name]))} />
          </Section>
        </div>
        {inv.status === 'issued' && balance > 0 && (
          <Section title="Pay this invoice">
            {pending ? (
              <p className="rounded-xl bg-gold-50 p-4 text-sm">Your payment is being verified by our office. You will be notified once it is confirmed.</p>
            ) : (
              <PaymentForm userId={profile.id} purpose="invoice" invoiceId={inv.id} amount={balance} currency={pricing.currency} methods={(methods ?? []) as PaymentMethod[]} />
            )}
          </Section>
        )}
      </div>
    </>
  )
}
