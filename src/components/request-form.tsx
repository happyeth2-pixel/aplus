'use client'

import { submitRequest } from '@/app/actions/public'
import { ActionForm, CheckboxGroup, FormSection, PhoneField, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import { AVAILABILITY_SLOTS } from '@/lib/constants'
import { AreaCombobox } from '@/components/area-combobox'
import type { Grade, Location, Subject } from '@/lib/types'
import { DICTIONARIES, fmt, type Dict } from '@/lib/i18n/dictionaries'

export function RequestForm({
  subjects,
  grades,
  locations,
  tutor,
  defaults,
  childrenOptions,
  trialEnabled,
  t = DICTIONARIES.en.request,
  slots = DICTIONARIES.en.slots,
}: {
  t?: Dict['request']
  slots?: Record<string, string>
  subjects: Subject[]
  grades: Grade[]
  locations: Location[]
  tutor?: { slug: string; name: string } | null
  defaults: { name?: string; phone?: string; location_id?: number | null; subject?: number | null }
  childrenOptions: { id: string; label: string }[]
  trialEnabled: boolean
}) {
  return (
    <ActionForm action={submitRequest} className="space-y-5">
      {/* honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {tutor && <input type="hidden" name="tutor_slug" value={tutor.slug} />}

      <FormSection n={1} title={t.contactLegend}>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t.name} name="contact_name" required autoComplete="name" defaultValue={defaults.name} />
          <PhoneField label={t.phone} name="contact_phone" required defaultValue={defaults.phone?.replace('+251', '0')} hint={t.phoneHint} />
        </div>
        <AreaCombobox locations={locations} label={t.area} placeholder={t.chooseArea} hint={t.landmark} defaultLocationId={defaults.location_id} />
      </FormSection>

      <FormSection n={2} title={t.studentLegend}>
        <div className="grid gap-5 sm:grid-cols-2">
          {childrenOptions.length > 0 ? (
            <SelectField label={t.child} name="child_id" placeholder={t.chooseChild} options={childrenOptions.map((c) => ({ value: c.id, label: c.label }))} />
          ) : (
            <TextField label={t.studentName} name="student_name" />
          )}
          <SelectField label={t.grade} name="grade_id" required placeholder={t.chooseGrade} options={grades.map((g) => ({ value: g.id, label: g.name }))} />
        </div>
        <CheckboxGroup
          legend={t.subjects}
          name="subject_ids"
          defaultValues={defaults.subject ? [defaults.subject] : []}
          options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        />
      </FormSection>

      <FormSection n={3} title={t.scheduleLegend}>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label={t.sessions}
            name="sessions_per_week"
            placeholder={t.notSure}
            options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: fmt(t.sessionsN, { n }) }))}
          />
          <SelectField
            label={t.genderPref}
            name="gender_preference"
            placeholder={t.noPref}
            options={[{ value: 'female', label: t.femaleTutor }, { value: 'male', label: t.maleTutor }]}
          />
        </div>
        <CheckboxGroup legend={t.times} name="preferred_times" options={AVAILABILITY_SLOTS.map((s) => ({ value: s.value, label: slots[s.value] ?? s.label }))} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t.budget} name="budget_note" placeholder={t.budgetPh} />
          {trialEnabled && (
            <label className="flex cursor-pointer items-center gap-3 self-end rounded-2xl bg-c3/10 px-4 py-3 ring-1 ring-c3/30 has-[:checked]:bg-c3/15">
              <input type="checkbox" name="wants_trial" defaultChecked className="size-5 accent-[#10b5a0]" />
              <span className="text-sm font-medium">{t.trial}</span>
            </label>
          )}
        </div>
        <TextArea label={t.notes} name="notes" placeholder={t.notesPh} />
      </FormSection>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{t.noPayment}</p>
        <SubmitButton size="lg" variant="gold" pendingText={t.sending} className="w-full sm:w-auto">{t.send}</SubmitButton>
      </div>
    </ActionForm>
  )
}
