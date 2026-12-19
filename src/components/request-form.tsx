'use client'

import { submitRequest } from '@/app/actions/public'
import { ActionForm, CheckboxGroup, PhoneField, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import { AVAILABILITY_SLOTS } from '@/lib/constants'
import type { Grade, Location, Subject } from '@/lib/types'

export function RequestForm({
  subjects,
  grades,
  locations,
  tutor,
  defaults,
  childrenOptions,
  trialEnabled,
}: {
  subjects: Subject[]
  grades: Grade[]
  locations: Location[]
  tutor?: { slug: string; name: string } | null
  defaults: { name?: string; phone?: string; location_id?: number | null; subject?: number | null }
  childrenOptions: { id: string; label: string }[]
  trialEnabled: boolean
}) {
  return (
    <ActionForm action={submitRequest} className="space-y-8">
      {/* honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {tutor && <input type="hidden" name="tutor_slug" value={tutor.slug} />}

      <fieldset className="space-y-5">
        <legend className="mb-1 font-display text-xl font-semibold">Your contact details</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Your name" name="contact_name" required autoComplete="name" defaultValue={defaults.name} />
          <PhoneField name="contact_phone" required defaultValue={defaults.phone?.replace('+251', '0')} hint="We will call this number. WhatsApp is fine too." />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Area (sub-city)"
            name="location_id"
            required
            placeholder="Choose your area"
            defaultValue={defaults.location_id ?? ''}
            options={locations.map((l) => ({ value: l.id, label: l.name }))}
          />
          <TextField label="Neighbourhood / landmark" name="area_detail" placeholder="e.g. near Edna Mall" />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 font-display text-xl font-semibold">About the student</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          {childrenOptions.length > 0 ? (
            <SelectField label="Child" name="child_id" placeholder="Choose a child (optional)" options={childrenOptions.map((c) => ({ value: c.id, label: c.label }))} />
          ) : (
            <TextField label="Student’s first name (optional)" name="student_name" />
          )}
          <SelectField label="Grade" name="grade_id" required placeholder="Choose grade" options={grades.map((g) => ({ value: g.id, label: g.name }))} />
        </div>
        <CheckboxGroup
          legend="Subjects needed"
          name="subject_ids"
          defaultValues={defaults.subject ? [defaults.subject] : []}
          options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 font-display text-xl font-semibold">Schedule &amp; preferences</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Sessions per week"
            name="sessions_per_week"
            placeholder="Not sure yet"
            options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n} session${n > 1 ? 's' : ''} per week` }))}
          />
          <SelectField
            label="Tutor gender preference"
            name="gender_preference"
            placeholder="No preference"
            options={[{ value: 'female', label: 'Female tutor' }, { value: 'male', label: 'Male tutor' }]}
          />
        </div>
        <CheckboxGroup legend="Preferred times" name="preferred_times" options={AVAILABILITY_SLOTS.map((s) => ({ value: s.value, label: s.label }))} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Budget (optional)" name="budget_note" placeholder="e.g. around 4,000 ETB per month" />
          {trialEnabled && (
            <label className="flex items-center gap-3 self-end rounded-xl border border-ink/15 bg-white px-4 py-3">
              <input type="checkbox" name="wants_trial" defaultChecked className="size-4 accent-brand-600" />
              <span className="text-sm font-medium">I would like a trial lesson first</span>
            </label>
          )}
        </div>
        <TextArea label="Anything else we should know?" name="notes" placeholder="Your child’s needs, school, learning goals…" />
      </fieldset>

      <div className="flex flex-col gap-3 border-t border-ink/8 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">No payment now. Our office will call you to confirm the details.</p>
        <SubmitButton size="lg" pendingText="Sending…">Send request</SubmitButton>
      </div>
    </ActionForm>
  )
}
