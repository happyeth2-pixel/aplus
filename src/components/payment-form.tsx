import { isChapaConfigured } from '@/lib/chapa'
import { PaymentFormClient } from './payment-form-client'
import type { PaymentMethod } from '@/lib/types'

/** Server wrapper: online methods are offered only when the gateway is configured. */
export function PaymentForm(props: {
  userId: string
  purpose: 'tutor_registration' | 'parent_registration' | 'invoice'
  invoiceId?: string
  amount: number
  currency: string
  methods: PaymentMethod[]
}) {
  const methods = isChapaConfigured() ? props.methods : props.methods.filter((m) => m.kind !== 'online')
  return <PaymentFormClient {...props} methods={methods} />
}
