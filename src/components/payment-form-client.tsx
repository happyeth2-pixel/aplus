'use client'

import { useState } from 'react'
import { Check, Copy, ShieldAlert } from 'lucide-react'
import { submitPayment } from '@/app/actions/payments'
import { ActionForm, SubmitButton, TextArea, TextField, useFieldError } from '@/components/ui/form'
import { ProofUpload } from '@/components/upload'
import { money } from '@/lib/format'
import { cn } from '@/lib/cn'
import type { PaymentMethod } from '@/lib/types'

/** Colour tile per provider, matched by name. Plain colours and initials, not official logos. */
function look(name: string) {
  const n = name.toLowerCase()
  if (n.includes('telebirr')) return { bg: '#1f9be0', short: 'tb' }
  if (n.includes('cbe birr')) return { bg: '#7a2f8f', short: 'CB' }
  if (n.includes('cbe') || n.includes('commercial')) return { bg: '#6c2b83', short: 'CBE' }
  if (n.includes('awash')) return { bg: '#f08a00', short: 'AW' }
  if (n.includes('dashen')) return { bg: '#123f7a', short: 'DB' }
  if (n.includes('abyssinia') || n.includes('boa')) return { bg: '#d4a017', short: 'BoA' }
  if (n.includes('m-pesa') || n.includes('mpesa')) return { bg: '#15a34a', short: 'M' }
  if (n.includes('cash') || n.includes('office')) return { bg: '#10b5a0', short: 'ETB' }
  return { bg: '#1e3952', short: name.slice(0, 2).toUpperCase() }
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value)
        setDone(true)
        setTimeout(() => setDone(false), 1500)
      }}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition', done ? 'bg-c3 text-white' : 'bg-white text-ink ring-1 ring-ink/10 hover:ring-ink/30')}
      aria-label={label}
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {done ? 'Copied' : 'Copy'}
    </button>
  )
}

export function PaymentFormClient({
  userId,
  purpose,
  amount,
  currency,
  methods,
  invoiceId,
  chargeId,
}: {
  userId: string
  purpose: 'tutor_registration' | 'parent_registration' | 'invoice' | 'tutor_fee'
  invoiceId?: string
  chargeId?: string
  amount: number
  currency: string
  methods: PaymentMethod[]
}) {
  const [methodId, setMethodId] = useState<number | null>(methods[0]?.id ?? null)
  const method = methods.find((m) => m.id === methodId)

  if (methods.length === 0) {
    return <p className="rounded-2xl bg-sand p-4 text-sm text-muted">Payment methods are not set up yet. Please call our office to arrange payment.</p>
  }

  const style = method ? look(method.name) : null

  return (
    <ActionForm action={submitPayment} className="space-y-6">
      <input type="hidden" name="purpose" value={purpose} />
      {invoiceId && <input type="hidden" name="invoice_id" value={invoiceId} />}
      {chargeId && <input type="hidden" name="charge_id" value={chargeId} />}

      {/* 1. method */}
      <fieldset>
        <legend className="mb-3 text-sm font-bold">1 · Choose where to pay</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {methods.map((m) => {
            const l = look(m.name)
            const on = methodId === m.id
            return (
              <label
                key={m.id}
                className={cn(
                  'relative flex cursor-pointer flex-col items-start gap-2 rounded-2xl bg-white p-3.5 ring-1 transition active:scale-[0.98]',
                  on ? 'shadow-lg ring-2' : 'ring-ink/10 hover:ring-ink/25',
                )}
                style={on ? { ['--tw-ring-color' as string]: l.bg } : undefined}
              >
                <input type="radio" name="method_id" value={m.id} checked={on} onChange={() => setMethodId(m.id)} className="sr-only" />
                <span className="grid h-9 min-w-9 place-items-center rounded-xl px-2 text-xs font-black text-white" style={{ background: l.bg }}>{l.short}</span>
                <span className="text-sm leading-tight font-bold">{m.name}</span>
                {on && <Check className="absolute top-3 right-3 size-4" style={{ color: l.bg }} />}
              </label>
            )
          })}
        </div>
      </fieldset>

      {/* 2. where to send */}
      {method && style && (
        <div className="overflow-hidden rounded-3xl text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${style.bg}, color-mix(in oklab, ${style.bg} 70%, black))` }}>
          <div className="p-5">
            <p className="text-sm font-bold opacity-80">2 · Send exactly</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="font-display text-3xl font-bold">{money(amount, currency)}</p>
              <CopyButton value={String(amount)} label="Copy amount" />
            </div>
          </div>
          <div className="space-y-3 bg-white/12 p-5 backdrop-blur">
            {method.account_name && (
              <div>
                <p className="text-xs font-semibold opacity-75">Account name</p>
                <p className="text-lg font-bold">{method.account_name}</p>
              </div>
            )}
            {method.account_number && (
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold opacity-75">Account / phone number</p>
                  <p className="font-mono text-2xl font-bold tracking-wider break-all">{method.account_number}</p>
                </div>
                <CopyButton value={method.account_number} label="Copy account number" />
              </div>
            )}
            {method.instructions && <p className="text-sm whitespace-pre-line opacity-90">{method.instructions}</p>}
          </div>
        </div>
      )}

      <p className="flex gap-2 rounded-2xl bg-gold-50 p-3 text-xs text-ink/80">
        <ShieldAlert className="size-4 shrink-0 text-gold-600" />
        Only pay to the account shown here. Our staff will never ask you to pay to a personal account.
      </p>

      {/* 3. proof */}
      <div className="space-y-4">
        <p className="text-sm font-bold">3 · Upload your payment screenshot</p>
        {method?.requires_proof !== false && (
          <>
            <ProofUpload userId={userId} />
            <ProofError />
          </>
        )}
        {method?.requires_reference !== false && (
          <TextField label="Transaction / reference number" name="transaction_ref" placeholder="e.g. FT24123ABC45" required={method?.requires_reference} />
        )}
        <TextArea label="Note (optional)" name="payer_note" rows={2} />
      </div>
      <SubmitButton pendingText="Submitting…" className="w-full">Submit for verification</SubmitButton>
      <p className="text-center text-xs text-muted">
        Your payment shows as <strong>pending</strong> until our office checks it with the bank or provider. A screenshot alone never confirms a payment.
      </p>
    </ActionForm>
  )
}

function ProofError() {
  const err = useFieldError('proof')
  return err ? <p className="-mt-2 text-sm text-red-700">{err}</p> : null
}
