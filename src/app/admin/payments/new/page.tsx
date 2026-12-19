import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader, Section } from '@/components/ui/misc'
import { RecordPaymentForm } from '@/components/dashboard/admin-forms'
import type { PaymentMethod } from '@/lib/types'

export const metadata: Metadata = { title: 'Record payment' }

export default async function NewPaymentPage() {
  await requireAdmin()
  const supabase = await createClient()
  const { data } = await supabase.from('payment_methods').select('*').order('sort_order')
  return (
    <>
      <PageHeader title="Record a payment" description="For cash received at the office, or transfers reported by phone." />
      <Section title="Payment" className="max-w-3xl"><RecordPaymentForm methods={(data ?? []) as PaymentMethod[]} /></Section>
    </>
  )
}
