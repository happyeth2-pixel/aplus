'use client'

import { saveChild, updateParentProfile } from '@/app/actions/parent'
import { changePassword } from '@/app/actions/auth'
import { ActionForm, PhoneField, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import type { Grade, Location } from '@/lib/types'

export function ChildForm({ grades }: { grades: Grade[] }) {
  return (
    <ActionForm action={saveChild} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
      <TextField label="Child’s name" name="full_name" required />
      <SelectField label="Grade" name="grade_id" placeholder="Choose grade" options={grades.map((g) => ({ value: g.id, label: g.name }))} />
      <TextField label="School (optional)" name="school" />
      <SelectField label="Gender" name="gender" placeholder="—" options={[{ value: 'female', label: 'Girl' }, { value: 'male', label: 'Boy' }]} />
      <TextArea label="Learning needs (optional)" name="notes" rows={2} className="sm:col-span-2" />
      <div className="sm:col-span-2"><SubmitButton>Add child</SubmitButton></div>
    </ActionForm>
  )
}

export function ParentProfileForm({
  locations,
  defaults,
}: {
  locations: Location[]
  defaults: { full_name: string; location_id: number | null; address_detail: string | null; whatsapp_phone: string | null }
}) {
  return (
    <ActionForm action={updateParentProfile} className="space-y-5">
      <TextField label="Full name" name="full_name" required defaultValue={defaults.full_name} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Area (sub-city)" name="location_id" placeholder="Choose" defaultValue={defaults.location_id ?? ''} options={locations.map((l) => ({ value: l.id, label: l.name }))} />
        <TextField label="Neighbourhood / landmark" name="address_detail" defaultValue={defaults.address_detail ?? ''} />
      </div>
      <PhoneField label="WhatsApp number (if different)" name="whatsapp_phone" defaultValue={defaults.whatsapp_phone?.replace('+251', '0') ?? ''} hint="Optional" />
      <SubmitButton>Save profile</SubmitButton>
    </ActionForm>
  )
}

export function ChangePasswordForm() {
  return (
    <ActionForm action={changePassword} resetOnSuccess className="space-y-4">
      <TextField label="New password" name="password" type="password" required minLength={6} autoComplete="new-password" />
      <TextField label="Repeat new password" name="confirm_password" type="password" required autoComplete="new-password" />
      <SubmitButton variant="secondary">Change password</SubmitButton>
    </ActionForm>
  )
}
