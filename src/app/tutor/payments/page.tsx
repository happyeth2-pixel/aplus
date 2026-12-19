import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader, Section } from '@/components/ui/misc'
import { PaymentHistory } from '@/components/dashboard/payment-history'
import type { Payment } from '@/lib/types'

export default async function TutorPaymentsPage() {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const [{ data: pays }, { data: methods }] = await Promise.all([
    supabase.from('payments').select('*').eq('payer_id', profile.id).order('created_at', { ascending: false }),
    supabase.from('payment_methods').select('id, name'),
  ])
  return (
    <>
      <PageHeader
        title="Payments to the agency"
        description={<>Registration fees you paid. Your earnings from lessons are on the <Link href="/tutor/earnings" className="link">Earnings</Link> page.</>}
      />
      <Section title="Payment history">
        <PaymentHistory payments={(pays ?? []) as Payment[]} methods={new Map((methods ?? []).map((m) => [m.id, m.name]))} />
      </Section>
    </>
  )
}
