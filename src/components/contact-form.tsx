'use client'

import { submitContact } from '@/app/actions/public'
import { ActionForm, PhoneField, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import { CONTACT_KINDS } from '@/lib/constants'

export function ContactForm({ defaultKind, defaults }: { defaultKind?: string; defaults?: { name?: string; phone?: string } }) {
  return (
    <ActionForm action={submitContact} className="space-y-5" resetOnSuccess>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Your name" name="name" required autoComplete="name" defaultValue={defaults?.name} />
        <PhoneField name="phone" required defaultValue={defaults?.phone?.replace('+251', '0')} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Topic" name="kind" defaultValue={defaultKind ?? 'general'} options={CONTACT_KINDS.map((k) => ({ value: k.value, label: k.label }))} />
        <TextField label="Subject (optional)" name="subject" />
      </div>
      <TextArea label="Message" name="message" required rows={5} />
      <SubmitButton pendingText="Sending…">Send message</SubmitButton>
    </ActionForm>
  )
}
