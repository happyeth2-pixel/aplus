'use client'

import { useState } from 'react'
import {
  adminCreateRequest,
  adminCreateUser,
  adminRecordPayment,
  saveCatalogItem,
  saveFaq,
  savePaymentMethod,
  saveTestimonial,
  updateRequest,
} from '@/app/actions/admin'
import { ActionForm, CheckboxGroup, PhoneField, SelectField, SubmitButton, TextArea, TextField, Toggle } from '@/components/ui/form'
import { AVAILABILITY_SLOTS, PAYMENT_PURPOSES, REQUEST_STATUSES } from '@/lib/constants'
import type { Grade, Location, PaymentMethod, Subject } from '@/lib/types'

export interface TutorOption {
  id: string
  label: string
  score: number
  hint: string
}

export function RequestUpdateForm({ id, status, assignedTutorId, tutors }: { id: string; status: string; assignedTutorId: string | null; tutors: TutorOption[] }) {
  return (
    <ActionForm action={updateRequest} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <SelectField label="Status" name="status" defaultValue={status} options={REQUEST_STATUSES.map((s) => ({ value: s.value, label: s.label }))} />
      <SelectField
        label="Assigned tutor"
        name="assigned_tutor_id"
        defaultValue={assignedTutorId ?? ''}
        placeholder="— Not assigned —"
        hint="Sorted by best match (subjects, grade, area, gender)."
        options={tutors.map((t) => ({ value: t.id, label: `${t.label}${t.hint ? ` — ${t.hint}` : ''}` }))}
      />
      <TextArea label="Note" name="note" rows={3} placeholder="e.g. Called parent, agreed on Tue/Thu 4–6pm" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="public" defaultChecked className="size-4 accent-brand-600" /> Show this note to the parent
      </label>
      <SubmitButton className="w-full">Update request</SubmitButton>
    </ActionForm>
  )
}

export function AdminRequestForm({ subjects, grades, locations }: { subjects: Subject[]; grades: Grade[]; locations: Location[] }) {
  return (
    <ActionForm action={adminCreateRequest} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Parent / contact name" name="contact_name" required />
        <PhoneField name="contact_phone" required hint="If a parent account has this number, the request is linked to it." />
        <SelectField label="Came in via" name="source" defaultValue="phone" options={[{ value: 'phone', label: 'Phone call' }, { value: 'whatsapp', label: 'WhatsApp' }, { value: 'walk_in', label: 'Walk-in' }, { value: 'referral', label: 'Referral' }]} />
        <TextField label="Student name" name="student_name" />
        <SelectField label="Grade" name="grade_id" placeholder="Choose" options={grades.map((g) => ({ value: g.id, label: g.name }))} />
        <SelectField label="Area" name="location_id" placeholder="Choose" options={locations.map((l) => ({ value: l.id, label: l.name }))} />
        <TextField label="Neighbourhood / landmark" name="area_detail" />
        <SelectField label="Sessions per week" name="sessions_per_week" placeholder="—" options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))} />
        <SelectField label="Tutor gender" name="gender_preference" placeholder="No preference" options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]} />
        <TextField label="Budget" name="budget_note" />
      </div>
      <CheckboxGroup legend="Subjects" name="subject_ids" options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
      <CheckboxGroup legend="Preferred times" name="preferred_times" options={AVAILABILITY_SLOTS.map((s) => ({ value: s.value, label: s.label }))} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="wants_trial" className="size-4 accent-brand-600" /> Wants a trial lesson</label>
      <TextArea label="Notes" name="notes" />
      <SubmitButton>Create request</SubmitButton>
    </ActionForm>
  )
}

export function CreateUserForm({ defaultRole, canCreateAdmin }: { defaultRole: string; canCreateAdmin: boolean }) {
  const [role, setRole] = useState(defaultRole)
  return (
    <ActionForm action={adminCreateUser} resetOnSuccess className="space-y-5">
      <SelectField
        label="Account type"
        name="role"
        value={role}
        onChange={(e) => setRole(e.target.value)}
        options={[{ value: 'parent', label: 'Parent' }, { value: 'tutor', label: 'Tutor' }, ...(canCreateAdmin ? [{ value: 'admin', label: 'Administrator' }] : [])]}
      />
      <TextField label="Full name" name="full_name" required />
      <PhoneField name="phone" required hint="This is the person’s login username." />
      <TextField label="Password (optional)" name="password" type="text" autoComplete="off" hint="Leave empty to generate a temporary password." />
      {role === 'tutor' && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="approve" className="mt-0.5 size-4 accent-brand-600" />
          <span>Mark as approved now (you have interviewed this tutor and checked their documents in person). You can complete the profile next and then publish it.</span>
        </label>
      )}
      <SubmitButton>Create account</SubmitButton>
    </ActionForm>
  )
}

export function RecordPaymentForm({ methods }: { methods: PaymentMethod[] }) {
  return (
    <ActionForm action={adminRecordPayment} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <PhoneField label="Payer’s phone (account)" name="payer_phone" required />
        <SelectField label="Purpose" name="purpose" options={Object.entries(PAYMENT_PURPOSES).map(([value, label]) => ({ value, label }))} />
        <TextField label="Amount (ETB)" name="amount" type="number" min={1} step="0.01" required />
        <SelectField label="Method" name="method_id" placeholder="—" options={methods.map((m) => ({ value: m.id, label: m.name }))} />
        <TextField label="Transaction reference" name="transaction_ref" />
        <TextField label="Request reference (optional)" name="request_reference" placeholder="REQ-1001" />
      </div>
      <TextArea label="Note" name="payer_note" rows={2} />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="verified_now" className="mt-0.5 size-4 accent-brand-600" />
        <span>I received this money myself (cash at office, or confirmed on the bank statement). Mark it as verified now.</span>
      </label>
      <SubmitButton>Record payment</SubmitButton>
    </ActionForm>
  )
}

export function PaymentMethodForm({ method }: { method?: PaymentMethod }) {
  return (
    <ActionForm action={savePaymentMethod} resetOnSuccess={!method} className="space-y-4">
      {method && <input type="hidden" name="id" value={method.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" name="name" required defaultValue={method?.name} placeholder="e.g. Commercial Bank of Ethiopia" />
        <input type="hidden" name="kind" value="manual" />
        <TextField label="Account name" name="account_name" defaultValue={method?.account_name ?? ''} />
        <TextField label="Account / phone number" name="account_number" defaultValue={method?.account_number ?? ''} />
      </div>
      <TextArea label="Instructions shown to payers" name="instructions" rows={3} defaultValue={method?.instructions ?? ''} placeholder="e.g. Transfer the exact amount and write your phone number as the reason." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Toggle name="is_active" label="Active" defaultChecked={method?.is_active ?? true} />
        <Toggle name="requires_reference" label="Require reference no." defaultChecked={method?.requires_reference ?? true} />
        <Toggle name="requires_proof" label="Require receipt upload" defaultChecked={method?.requires_proof ?? true} />
      </div>
      <TextField label="Order" name="sort_order" type="number" defaultValue={method?.sort_order ?? 0} className="max-w-32" />
      <SubmitButton size="sm">{method ? 'Save' : 'Add payment method'}</SubmitButton>
    </ActionForm>
  )
}

export function CatalogForm({ table, extraLabel, extraOptions, item }: { table: string; extraLabel: string; extraOptions?: { value: string; label: string }[]; item?: { id: number; name: string; name_am: string | null; sort_order: number; extra: string } }) {
  return (
    <ActionForm action={saveCatalogItem} resetOnSuccess={!item} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_90px_auto] sm:items-end">
      <input type="hidden" name="table" value={table} />
      {item && <input type="hidden" name="id" value={item.id} />}
      <TextField label="Name" name="name" required defaultValue={item?.name} />
      <TextField label="Amharic name" name="name_am" defaultValue={item?.name_am ?? ''} lang="am" />
      {extraOptions ? (
        <SelectField label={extraLabel} name="extra" defaultValue={item?.extra} options={extraOptions} />
      ) : (
        <TextField label={extraLabel} name="extra" defaultValue={item?.extra ?? 'Addis Ababa'} />
      )}
      <TextField label="Order" name="sort_order" type="number" defaultValue={item?.sort_order ?? 0} />
      <SubmitButton size="md">{item ? 'Save' : 'Add'}</SubmitButton>
    </ActionForm>
  )
}

export function FaqForm({ faq }: { faq?: { id: number; question: string; answer: string; category: string; is_published: boolean; sort_order: number } }) {
  return (
    <ActionForm action={saveFaq} resetOnSuccess={!faq} className="space-y-4">
      {faq && <input type="hidden" name="id" value={faq.id} />}
      <TextField label="Question" name="question" required defaultValue={faq?.question} />
      <TextArea label="Answer" name="answer" required rows={3} defaultValue={faq?.answer} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField label="Category" name="category" defaultValue={faq?.category ?? 'general'} options={['general', 'parents', 'tutors', 'payments', 'safety'].map((c) => ({ value: c, label: c }))} />
        <TextField label="Order" name="sort_order" type="number" defaultValue={faq?.sort_order ?? 0} />
        <Toggle name="is_published" label="Published" defaultChecked={faq?.is_published ?? true} />
      </div>
      <SubmitButton size="sm">{faq ? 'Save' : 'Add FAQ'}</SubmitButton>
    </ActionForm>
  )
}

export function TestimonialForm() {
  return (
    <ActionForm action={saveTestimonial} resetOnSuccess className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name (as the person wants it shown)" name="author_name" required placeholder="e.g. Meron A." />
        <TextField label="Description" name="author_role" placeholder="e.g. Parent of a Grade 8 student, Bole" />
      </div>
      <TextArea label="Testimonial" name="body" required rows={3} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField label="Rating" name="rating" placeholder="—" options={[5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} stars` }))} />
        <TextField label="Order" name="sort_order" type="number" defaultValue={0} />
        <Toggle name="is_published" label="Published" defaultChecked />
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" className="mt-0.5 size-4 accent-brand-600" />
        <span>This is a real testimonial from a real client, and they agreed to have it published.</span>
      </label>
      <SubmitButton size="sm">Add testimonial</SubmitButton>
    </ActionForm>
  )
}
