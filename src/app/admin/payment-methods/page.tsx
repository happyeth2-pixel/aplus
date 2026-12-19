import type { Metadata } from 'next'
import { Trash2 } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { deletePaymentMethod } from '@/app/actions/admin'
import { Badge, PageHeader, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { PaymentMethodForm } from '@/components/dashboard/admin-forms'
import type { PaymentMethod } from '@/lib/types'

export const metadata: Metadata = { title: 'Payment methods' }

export default async function PaymentMethodsPage() {
  await requireAdmin()
  const supabase = await createClient()
  const { data } = await supabase.from('payment_methods').select('*').order('sort_order')
  const methods = (data ?? []) as PaymentMethod[]
  return (
    <>
      <PageHeader title="Payment methods" description="Bank accounts, mobile money (e.g. telebirr, CBE Birr) and cash. Payers see the active methods with these instructions." />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          {methods.length === 0 && <p className="text-muted">No payment methods yet. Add your first one.</p>}
          {methods.map((m) => (
            <Section
              key={m.id}
              title={m.name}
              description={m.account_number ?? undefined}
              actions={
                <div className="flex items-center gap-2">
                  {m.is_active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}
                  <ConfirmAction action={deletePaymentMethod} values={{ id: String(m.id) }} label={<Trash2 className="size-4" />} variant="ghost" confirmVariant="danger" title={`Delete ${m.name}?`} description="Methods that have payments cannot be deleted — deactivate them instead." confirmLabel="Delete" />
                </div>
              }
            >
              <PaymentMethodForm method={m} />
            </Section>
          ))}
        </div>
        <Section title="Add a payment method" className="xl:sticky xl:top-24 xl:self-start"><PaymentMethodForm /></Section>
      </div>
    </>
  )
}
