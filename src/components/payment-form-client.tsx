'use client'

import { useState } from 'react'
import { Copy, Info, Lock } from 'lucide-react'
import { startOnlinePayment, submitPayment } from '@/app/actions/payments'
import { ActionForm, SubmitButton, TextArea, TextField, useFieldError } from '@/components/ui/form'
import { ProofUpload } from '@/components/upload'
import { money } from '@/lib/format'
import type { PaymentMethod } from '@/lib/types'

export function PaymentFormClient({
  userId,
  purpose,
  amount,
  currency,
  methods,
  invoiceId,
}: {
  userId: string
  purpose: 'tutor_registration' | 'parent_registration' | 'invoice'
  invoiceId?: string
  amount: number
  currency: string
  methods: PaymentMethod[]
}) {
  const [methodId, setMethodId] = useState<number | null>(methods[0]?.id ?? null)
  const method = methods.find((m) => m.id === methodId)

  if (methods.length === 0) {
    return (
      <p className="rounded-xl bg-sand/60 p-4 text-sm text-muted">
        Payment methods are not set up yet. Please call our office to arrange payment.
      </p>
    )
  }

  const online = method?.kind === 'online'
  return (
    <ActionForm key={online ? 'online' : 'manual'} action={online ? startOnlinePayment : submitPayment} className="space-y-5">
      <input type="hidden" name="purpose" value={purpose} />
      {invoiceId && <input type="hidden" name="invoice_id" value={invoiceId} />}
      <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
        <span className="text-sm font-medium text-brand-900">Amount due</span>
        <span className="text-xl font-bold text-brand-900">{money(amount, currency)}</span>
      </div>

      <fieldset>
        <legend className="field-label">1. Choose how to pay</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {methods.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink/15 bg-white p-3.5 transition has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
              <input type="radio" name="method_id" value={m.id} checked={methodId === m.id} onChange={() => setMethodId(m.id)} className="accent-brand-600" />
              <span className="font-medium">{m.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {online && (
        <div className="space-y-4">
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-ink"><Lock className="size-4 text-brand-600" /> Pay securely online</p>
            <p className="mt-2 text-ink/80">{method.instructions || 'You will be sent to our payment partner’s secure page to pay with telebirr, CBE Birr, M-Pesa or a card. Your payment is confirmed automatically.'}</p>
          </div>
          <SubmitButton pendingText="Opening secure payment…">Pay {money(amount, currency)} online</SubmitButton>
        </div>
      )}

      {method && !online && (
        <div className="rounded-xl border border-gold-200 bg-gold-50 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-ink"><Info className="size-4 text-gold-600" /> 2. Official payment details</p>
          {method.account_name && <p className="mt-2"><span className="text-muted">Account name:</span> <strong>{method.account_name}</strong></p>}
          {method.account_number && (
            <p className="mt-1 flex items-center gap-2">
              <span className="text-muted">Account / number:</span> <strong className="font-mono text-base">{method.account_number}</strong>
              <button type="button" className="rounded p-1 hover:bg-gold-100" aria-label="Copy account number" onClick={() => navigator.clipboard?.writeText(method.account_number!)}>
                <Copy className="size-3.5" />
              </button>
            </p>
          )}
          {method.instructions && <p className="mt-2 whitespace-pre-line text-ink/80">{method.instructions}</p>}
          <p className="mt-3 text-xs text-ink/60">Only pay to the account shown here. Our staff will never ask you to pay to a personal account.</p>
        </div>
      )}

      {!online && (
      <>
      <div className="space-y-4">
        <p className="field-label mb-0">3. Tell us about your payment</p>
        {method?.requires_reference !== false && (
          <TextField label="Transaction / reference number" name="transaction_ref" placeholder="e.g. FT24123ABC45" required={method?.requires_reference} />
        )}
        {method?.requires_proof !== false && (
          <>
            <ProofUpload userId={userId} />
            <ProofError />
          </>
        )}
        <TextArea label="Note (optional)" name="payer_note" rows={2} />
      </div>
      <SubmitButton pendingText="Submitting…">Submit payment for verification</SubmitButton>
      <p className="text-xs text-muted">Your payment will show as <strong>pending</strong> until our office confirms it with the bank or provider.</p>
      </>
      )}
    </ActionForm>
  )
}

function ProofError() {
  const err = useFieldError('proof')
  return err ? <p className="-mt-2 text-sm text-red-700">{err}</p> : null
}
