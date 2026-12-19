'use client'

import type { ReactNode } from 'react'
import { ActionForm, CheckboxGroup, PhoneField, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import { AVAILABILITY_SLOTS, LANGUAGES } from '@/lib/constants'
import type { ActionState, Grade, Location, Subject, Tutor } from '@/lib/types'

export type TutorDefaults = Partial<Tutor> & { subjectIds?: number[]; gradeIds?: number[]; locationIds?: number[] }

function Group({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-5 border-t border-ink/8 pt-8 first:border-0 first:pt-0">
      <div>
        <legend className="font-sans text-lg font-semibold">{title}</legend>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </fieldset>
  )
}

export function TutorProfileForm({
  action,
  defaults,
  subjects,
  grades,
  locations,
  disabled = false,
  hidden,
  submitLabel = 'Save profile',
  before,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>
  defaults: TutorDefaults
  subjects: Subject[]
  grades: Grade[]
  locations: Location[]
  disabled?: boolean
  hidden?: Record<string, string>
  submitLabel?: string
  before?: ReactNode
}) {
  const d = defaults
  return (
    <ActionForm action={action}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <fieldset disabled={disabled} className="space-y-8 disabled:opacity-70">
        {before}
        <Group title="Personal details" description="Only your first name and the first letter of your last name are shown publicly.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="First name" name="first_name" required defaultValue={d.first_name ?? ''} />
            <TextField label="Last name (father’s name)" name="last_name" required defaultValue={d.last_name ?? ''} />
            <SelectField label="Gender" name="gender" placeholder="Choose" defaultValue={d.gender ?? ''} options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]} />
            <TextField label="Date of birth" name="date_of_birth" type="date" defaultValue={d.date_of_birth ?? ''} />
            <TextField label="Where you live (area)" name="address_area" defaultValue={d.address_area ?? ''} hint="Private — used for matching only." className="sm:col-span-2" />
          </div>
        </Group>

        <Group title="Education">
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="Highest education"
              name="education_level"
              placeholder="Choose"
              defaultValue={d.education_level ?? ''}
              options={['University student', 'Diploma', 'BA / BSc / BEd', 'MA / MSc', 'PhD', 'Certified teacher (TTC)'].map((v) => ({ value: v, label: v }))}
            />
            <TextField label="University / college" name="institution" defaultValue={d.institution ?? ''} placeholder="e.g. Addis Ababa University" />
            <TextField label="Field of study" name="field_of_study" defaultValue={d.field_of_study ?? ''} placeholder="e.g. Mathematics" />
            <TextField label="Graduation year (or expected)" name="graduation_year" type="number" min={1960} max={2100} defaultValue={d.graduation_year ?? ''} />
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="is_student" defaultChecked={d.is_student} className="size-4 accent-brand-600" /> I am currently a university student
          </label>
        </Group>

        <Group title="Teaching">
          <CheckboxGroup legend="Subjects you teach" name="subject_ids" defaultValues={d.subjectIds} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
          <CheckboxGroup legend="Grades you teach" name="grade_ids" defaultValues={d.gradeIds} options={grades.map((g) => ({ value: g.id, label: g.name }))} />
          <CheckboxGroup legend="Areas you can travel to" name="location_ids" defaultValues={d.locationIds} options={locations.map((l) => ({ value: l.id, label: l.name }))} />
          <CheckboxGroup legend="When are you available?" name="availability" defaultValues={d.availability} options={AVAILABILITY_SLOTS.map((s) => ({ value: s.value, label: s.label }))} />
          <CheckboxGroup legend="Languages you teach in" name="languages" defaultValues={d.languages} options={LANGUAGES.map((l) => ({ value: l, label: l }))} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Years of tutoring / teaching experience" name="years_experience" type="number" min={0} max={60} required defaultValue={d.years_experience ?? 0} />
            <TextField label="Expected rate per hour (ETB)" name="hourly_rate" type="number" min={0} step={10} defaultValue={d.hourly_rate ?? ''} hint="Indicative. The agency confirms final fees with families." />
          </div>
          <TextArea label="About you" name="bio" rows={5} defaultValue={d.bio ?? ''} hint="At least 40 characters. Introduce yourself to parents: your background and why you enjoy teaching." maxLength={2000} />
          <TextArea label="Teaching experience" name="experience_summary" rows={3} defaultValue={d.experience_summary ?? ''} placeholder="Schools, tutoring, results you achieved…" maxLength={2000} />
          <TextArea label="Teaching approach" name="teaching_methods" rows={3} defaultValue={d.teaching_methods ?? ''} placeholder="How you explain, practice, give homework and report progress…" maxLength={2000} />
        </Group>

        <Group title="Guarantor & emergency contact" description="Private. Required for verification — our office will contact your guarantor.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Guarantor full name" name="guarantor_name" defaultValue={d.guarantor_name ?? ''} />
            <PhoneField label="Guarantor phone" name="guarantor_phone" defaultValue={d.guarantor_phone?.replace('+251', '0') ?? ''} hint="Ethiopian mobile number" />
            <TextField label="Emergency contact (name & phone)" name="emergency_contact" defaultValue={d.emergency_contact ?? ''} className="sm:col-span-2" />
          </div>
        </Group>

        {!disabled && (
          <div className="sticky bottom-0 -mx-6 flex justify-end border-t border-ink/8 bg-white/95 px-6 py-4 backdrop-blur sm:-mx-8 sm:px-8">
            <SubmitButton>{submitLabel}</SubmitButton>
          </div>
        )}
      </fieldset>
    </ActionForm>
  )
}
