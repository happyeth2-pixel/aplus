import { PaymentFormClient } from './payment-form-client'
import type { PaymentMethod } from '@/lib/types'

/** Manual payments only: the payer sends money to an official account and uploads a screenshot. */
export function PaymentForm(props: {
  userId: string
  purpose: 'tutor_registration' | 'parent_registration' | 'invoice' | 'tutor_fee'
  invoiceId?: string
  chargeId?: string
  amount: number
  currency: string
  methods: PaymentMethod[]
}) {
  return <PaymentFormClient {...props} methods={props.methods.filter((m) => m.kind === 'manual')} />
}
