import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { PageHeader, Section } from '@/components/ui/misc'
import { PaymentHistory } from '@/components/dashboard/payment-history'
import { PaymentForm } from '@/components/payment-form'
import type { Payment, PaymentMethod } from '@/lib/types'

export default async function ParentPaymentsPage() {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const [{ registration, pricing }, { data: pays }, { data: methods }] = await Promise.all([
    getSettings(),
    supabase.from('payments').select('*').eq('payer_id', profile.id).order('created_at', { ascending: false }),
    supabase.from('payment_methods').select('*').eq('is_active', true).order('sort_order'),
  ])
  const payments = (pays ?? []) as Payment[]
  const feeDue =
    registration.parent_fee_enabled &&
    registration.parent_fee_amount > 0 &&
    !payments.some((p) => p.purpose === 'parent_registration' && p.status !== 'rejected')

  return (
    <>
      <PageHeader title="Payments" description="Every payment is checked by our office before it is marked as verified." />
      <div className="space-y-6">
        {feeDue && (
          <Section title="Pay your registration fee" className="max-w-2xl">
            <PaymentForm userId={profile.id} purpose="parent_registration" amount={registration.parent_fee_amount} currency={pricing.currency} methods={(methods ?? []) as PaymentMethod[]} />
          </Section>
        )}
        <Section title="Payment history" description="Tutoring fees are paid from your invoices.">
          <PaymentHistory payments={payments} methods={new Map((methods ?? []).map((m) => [m.id, m.name]))} />
        </Section>
      </div>
    </>
  )
}
