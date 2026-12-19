import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { sumBy } from '@/lib/billing'
import { money } from '@/lib/format'
import { PageHeader, Section } from '@/components/ui/misc'
import { InvoiceList, type InvoiceRow } from '@/components/dashboard/billing-ui'

export default async function ParentInvoicesPage() {
  await requireRole(['parent'])
  const supabase = await createClient()
  const { data } = await supabase.from('parent_invoices').select('*').neq('status', 'cancelled').order('created_at', { ascending: false })
  const rows = (data ?? []) as (InvoiceRow & { placement_reference: string })[]
  const open = rows.filter((i) => i.status === 'issued')
  const due = sumBy(open, (i) => Number(i.total) - Number(i.paid_amount))

  return (
    <>
      <PageHeader title="Invoices" description="Monthly invoices for confirmed lessons. Pay with any of our official payment methods." />
      {due > 0 && (
        <div className="mb-6 flex items-center justify-between rounded-2xl bg-gold-50 px-5 py-4 ring-1 ring-gold-200">
          <span className="font-medium">Amount due ({open.length} unpaid)</span>
          <span className="text-xl font-bold">{money(due)}</span>
        </div>
      )}
      <Section title="All invoices">
        <InvoiceList invoices={rows} hrefBase="/parent/invoices" extra={(i) => <span className="text-xs text-muted">{(i as (typeof rows)[number]).placement_reference}</span>} />
      </Section>
    </>
  )
}
