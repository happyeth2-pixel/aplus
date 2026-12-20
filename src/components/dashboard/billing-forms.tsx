'use client'

import { useState } from 'react'
import {
  createPayout,
  createPlacement,
  generateInvoice,
  issuePlacementFee,
  issueTutorCharge,
  logLesson,
  recordInvoicePayment,
  updatePlacement,
} from '@/app/actions/billing'
import { ActionForm, SelectField, SubmitButton, TextArea, TextField, Toggle } from '@/components/ui/form'
import { CHARGE_KINDS, PLACEMENT_STATUSES, PAYOUT_METHODS, periodLabel } from '@/lib/constants'
import { money } from '@/lib/format'
import type { PaymentMethod } from '@/lib/types'

/** Live preview of how a fee splits between agency and tutor. */
function SplitPreview({ rate, type, value, unit }: { rate: number; type: string; value: number; unit: string }) {
  if (!(rate > 0)) return null
  const commission = type === 'percent' ? Math.round(rate * value) / 100 : Math.min(value, rate)
  return (
    <p className="rounded-xl bg-sand/60 px-4 py-3 text-sm">
      Parent pays <strong>{money(rate)}</strong> {unit} → agency keeps <strong>{money(commission)}</strong>, tutor receives{' '}
      <strong className="text-brand-800">{money(rate - commission)}</strong>.
      {type === 'fixed' && <span className="block text-xs text-muted">A fixed commission is taken once per invoice.</span>}
    </p>
  )
}

function RateFields({ defaults }: { defaults: { rate_type: string; parent_rate: number | ''; commission_type: string; commission_value: number } }) {
  const [rateType, setRateType] = useState(defaults.rate_type)
  const [rate, setRate] = useState(String(defaults.parent_rate))
  const [ctype, setCtype] = useState(defaults.commission_type)
  const [cval, setCval] = useState(String(defaults.commission_value))
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Billing"
          name="rate_type"
          value={rateType}
          onChange={(e) => setRateType(e.target.value)}
          options={[
            { value: 'hourly', label: 'Per hour (confirmed lessons)' },
            { value: 'monthly', label: 'Fixed monthly fee' },
          ]}
        />
        <TextField
          label={rateType === 'monthly' ? 'Parent pays per month (ETB)' : 'Parent pays per hour (ETB)'}
          name="parent_rate"
          type="number"
          min={1}
          step="0.01"
          required
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
        <SelectField
          label="Agency commission"
          name="commission_type"
          value={ctype}
          onChange={(e) => setCtype(e.target.value)}
          options={[
            { value: 'percent', label: 'Percentage of each invoice' },
            { value: 'fixed', label: 'Fixed amount per invoice' },
          ]}
        />
        <TextField
          label={ctype === 'percent' ? 'Commission (%)' : 'Commission (ETB per invoice)'}
          name="commission_value"
          type="number"
          min={0}
          max={ctype === 'percent' ? 100 : undefined}
          step="0.01"
          required
          value={cval}
          onChange={(e) => setCval(e.target.value)}
        />
      </div>
      <SplitPreview rate={Number(rate)} type={ctype} value={Number(cval)} unit={rateType === 'monthly' ? 'per month' : 'per hour'} />
    </>
  )
}

export function PlacementCreateForm({
  requestId,
  tutors,
  defaultTutorId,
  studentName,
  business,
}: {
  requestId: string
  tutors: { id: string; label: string }[]
  defaultTutorId: string | null
  studentName: string | null
  business: { commission_type: string; commission_value: number; trial_free: boolean; placement_fee_enabled: boolean; placement_fee_amount: number }
}) {
  const today = new Date().toISOString().slice(0, 10)
  return (
    <ActionForm action={createPlacement} className="space-y-4">
      <input type="hidden" name="request_id" value={requestId} />
      <SelectField label="Tutor" name="tutor_id" required defaultValue={defaultTutorId ?? ''} placeholder="— Choose tutor —" options={tutors.map((t) => ({ value: t.id, label: t.label }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Student" name="student_name" defaultValue={studentName ?? ''} />
        <TextField label="Start date" name="start_date" type="date" defaultValue={today} required />
      </div>
      <RateFields defaults={{ rate_type: 'hourly', parent_rate: '', commission_type: business.commission_type, commission_value: business.commission_value }} />
      <SelectField
        label="Starts as"
        name="status"
        options={[
          { value: 'trial', label: 'Trial (first lesson to check the fit)' },
          { value: 'active', label: 'Active (regular lessons)' },
        ]}
      />
      <Toggle name="trial_free" label="Trial lessons are free" description="Lessons the tutor marks as trial are not billed." defaultChecked={business.trial_free} />
      <TextArea label="Schedule" name="schedule_note" rows={2} placeholder="e.g. Tue & Thu 4:00–6:00 pm, at the family’s home" />
      {business.placement_fee_enabled && (
        <div className="space-y-3 rounded-xl border border-ink/10 p-4">
          <Toggle name="charge_placement_fee" label="Issue placement fee invoice" description="One-time fee to the family. It goes fully to the agency." defaultChecked />
          <TextField label="Placement fee (ETB)" name="placement_fee" type="number" min={0} step="0.01" defaultValue={business.placement_fee_amount} />
        </div>
      )}
      <SubmitButton className="w-full">Create placement</SubmitButton>
      <p className="text-xs text-muted">The tutor and the parent are notified. The tutor can then log lessons from their dashboard.</p>
    </ActionForm>
  )
}

export function PlacementEditForm({
  placement,
}: {
  placement: { id: string; rate_type: string; parent_rate: number; commission_type: string; commission_value: number; trial_free: boolean; schedule_note: string | null; student_name: string | null; status: string; end_date: string | null }
}) {
  return (
    <ActionForm action={updatePlacement} className="space-y-4">
      <input type="hidden" name="id" value={placement.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Status" name="status" defaultValue={placement.status} options={Object.entries(PLACEMENT_STATUSES).map(([value, s]) => ({ value, label: s.label }))} />
        <TextField label="End date" name="end_date" type="date" defaultValue={placement.end_date ?? ''} hint="Set automatically when ended." />
      </div>
      <TextField label="Student" name="student_name" defaultValue={placement.student_name ?? ''} />
      <RateFields defaults={placement} />
      <Toggle name="trial_free" label="Trial lessons are free" defaultChecked={placement.trial_free} />
      <TextArea label="Schedule" name="schedule_note" rows={2} defaultValue={placement.schedule_note ?? ''} />
      <SubmitButton>Save placement</SubmitButton>
    </ActionForm>
  )
}

export function GenerateInvoiceForm({ placementId, rateType, months }: { placementId: string; rateType: string; months: { value: string; unbilledHours: number }[] }) {
  return (
    <ActionForm action={generateInvoice} className="space-y-4">
      <input type="hidden" name="placement_id" value={placementId} />
      <SelectField
        label="Month"
        name="month"
        required
        options={months.map((m) => ({
          value: m.value,
          label: `${periodLabel(`${m.value}-01`)}${rateType === 'hourly' ? ` — ${m.unbilledHours} confirmed h unbilled` : ''}`,
        }))}
        hint={rateType === 'hourly' ? 'Bills confirmed lessons not yet invoiced (free trial lessons excluded).' : 'Bills the fixed monthly fee.'}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Adjustment (ETB)" name="adjustment" type="number" step="0.01" defaultValue={0} hint="Negative for a discount." />
        <TextField label="Due date" name="due_date" type="date" />
      </div>
      <TextArea label="Note to the family (optional)" name="note" rows={2} />
      <SubmitButton className="w-full">Generate invoice</SubmitButton>
    </ActionForm>
  )
}

export function PlacementFeeForm({ placementId, defaultAmount }: { placementId: string; defaultAmount: number }) {
  return (
    <ActionForm action={issuePlacementFee} className="space-y-4">
      <input type="hidden" name="placement_id" value={placementId} />
      <TextField label="Amount (ETB)" name="amount" type="number" min={1} step="0.01" defaultValue={defaultAmount || ''} required />
      <TextField label="Note" name="note" placeholder="Placement fee" />
      <SubmitButton variant="secondary" className="w-full">Issue fee invoice</SubmitButton>
    </ActionForm>
  )
}

export function InvoicePaymentForm({ invoiceId, balance, methods }: { invoiceId: string; balance: number; methods: PaymentMethod[] }) {
  return (
    <ActionForm action={recordInvoicePayment} className="space-y-4" resetOnSuccess>
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Amount received (ETB)" name="amount" type="number" min={1} step="0.01" defaultValue={balance} required />
        <SelectField label="Method" name="method_id" placeholder="—" options={methods.map((m) => ({ value: m.id, label: m.name }))} />
      </div>
      <TextField label="Transaction reference" name="transaction_ref" />
      <TextField label="Note" name="note" />
      <p className="text-xs text-muted">Only record money you received yourself or confirmed on the bank / provider statement. It is marked verified immediately.</p>
      <SubmitButton className="w-full">Record verified payment</SubmitButton>
    </ActionForm>
  )
}

export function PayoutForm({
  tutorId,
  invoices,
}: {
  tutorId: string
  invoices: { id: string; reference: string; period_start: string | null; student_name: string | null; tutor_amount: number }[]
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(invoices.map((i) => i.id)))
  const total = invoices.filter((i) => selected.has(i.id)).reduce((s, i) => s + Number(i.tutor_amount), 0)
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  return (
    <ActionForm action={createPayout} className="space-y-5">
      <input type="hidden" name="tutor_id" value={tutorId} />
      <fieldset>
        <legend className="field-label">Invoices paid by families, not yet paid out</legend>
        <ul className="divide-y divide-ink/6 rounded-xl border border-ink/10">
          {invoices.map((i) => (
            <li key={i.id}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm">
                <input type="checkbox" name="invoice_ids" value={i.id} checked={selected.has(i.id)} onChange={() => toggle(i.id)} className="size-4 accent-brand-600" />
                <span className="font-mono font-semibold">{i.reference}</span>
                <span className="text-muted">{periodLabel(i.period_start)}{i.student_name ? ` · ${i.student_name}` : ''}</span>
                <span className="ml-auto font-semibold tabular-nums">{money(i.tutor_amount)}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
        <span className="text-sm font-medium text-brand-900">Payout amount</span>
        <span className="text-xl font-bold text-brand-900 tabular-nums">{money(total)}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Paid by" name="method" required placeholder="— Choose —" options={Object.entries(PAYOUT_METHODS).map(([value, label]) => ({ value, label }))} />
        <TextField label="Date paid" name="paid_at" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
        <TextField label="Transaction reference" name="transaction_ref" className="sm:col-span-2" />
      </div>
      <TextField label="Note" name="note" />
      <SubmitButton className="w-full" disabled={selected.size === 0}>Record payout of {money(total)}</SubmitButton>
    </ActionForm>
  )
}

export function LessonLogForm({ placementId, minDate, today, allowTrial }: { placementId: string; minDate: string; today: string; allowTrial: boolean }) {
  return (
    <ActionForm action={logLesson} className="space-y-4" resetOnSuccess>
      <input type="hidden" name="placement_id" value={placementId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Date" name="lesson_date" type="date" min={minDate} max={today} defaultValue={today} required />
        <TextField label="Hours" name="hours" type="number" min={0.5} max={8} step="0.25" defaultValue={2} required />
      </div>
      <TextField label="Topic covered" name="topic" maxLength={200} placeholder="e.g. Quadratic equations, past exam questions" />
      <TextArea label="Progress notes (shared with the parent)" name="notes" rows={3} maxLength={2000} placeholder="What went well, what to practise before next lesson…" />
      {allowTrial && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_trial" value="true" className="size-4 accent-brand-600" /> This was the trial lesson
        </label>
      )}
      <SubmitButton className="w-full">Log lesson</SubmitButton>
    </ActionForm>
  )
}

/** Issue a fee that a tutor pays the agency (e.g. for a school placement). */
export function TutorChargeForm({
  tutors,
  defaultTutorId,
  requestId,
  defaultKind = 'school_placement',
  defaultDescription = '',
}: {
  tutors: { id: string; label: string }[]
  defaultTutorId?: string | null
  requestId?: string
  defaultKind?: string
  defaultDescription?: string
}) {
  return (
    <ActionForm action={issueTutorCharge} className="space-y-4" resetOnSuccess>
      {requestId && <input type="hidden" name="request_id" value={requestId} />}
      <SelectField label="Tutor" name="tutor_id" required placeholder="Choose a tutor" defaultValue={defaultTutorId ?? ''} options={tutors.map((t) => ({ value: t.id, label: t.label }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Fee type" name="kind" defaultValue={defaultKind} options={Object.entries(CHARGE_KINDS).map(([value, label]) => ({ value, label }))} />
        <TextField label="Amount (ETB)" name="amount" type="number" min={1} step="0.01" required inputMode="decimal" />
      </div>
      <TextField label="What it is for" name="description" required defaultValue={defaultDescription} placeholder="e.g. Placement at Burayu Academy (agreed fee)" maxLength={300} />
      <TextField label="Due date (optional)" name="due_date" type="date" />
      <SubmitButton variant="gold" className="w-full" pendingText="Issuing…">Issue fee to tutor</SubmitButton>
      <p className="text-xs text-muted">The tutor is notified and pays from their dashboard with a screenshot. You verify it under Payments.</p>
    </ActionForm>
  )
}
