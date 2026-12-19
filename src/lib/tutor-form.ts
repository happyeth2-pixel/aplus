import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizePhone } from '@/lib/phone'
import { AVAILABILITY_SLOTS, LANGUAGES } from '@/lib/constants'
import { bool, nums, optStr, str, strs } from '@/lib/format'

/** Validates the tutor profile form (used by tutors and admins). */
export function parseTutorForm(form: FormData) {
  const firstName = str(form, 'first_name')
  const lastName = str(form, 'last_name')
  const gender = str(form, 'gender')
  const gradYear = Number(str(form, 'graduation_year')) || null
  const years = Number(str(form, 'years_experience') || '0')
  const rate = str(form, 'hourly_rate') === '' ? null : Number(str(form, 'hourly_rate'))
  const guarantorPhoneRaw = str(form, 'guarantor_phone')
  const guarantorPhone = guarantorPhoneRaw ? normalizePhone(guarantorPhoneRaw) : null

  const fieldErrors: Record<string, string> = {}
  if (firstName.length < 2) fieldErrors.first_name = 'Required'
  if (lastName.length < 2) fieldErrors.last_name = 'Required'
  if (gender && gender !== 'male' && gender !== 'female') fieldErrors.gender = 'Choose'
  if (!Number.isInteger(years) || years < 0 || years > 60) fieldErrors.years_experience = 'Enter a number of years'
  if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 100000)) fieldErrors.hourly_rate = 'Invalid amount'
  if (gradYear !== null && (gradYear < 1960 || gradYear > 2100)) fieldErrors.graduation_year = 'Invalid year'
  if (guarantorPhoneRaw && !guarantorPhone) fieldErrors.guarantor_phone = 'Invalid phone number'

  const row = {
    first_name: firstName.slice(0, 60),
    last_name: lastName.slice(0, 80),
    gender: gender || null,
    date_of_birth: optStr(form, 'date_of_birth'),
    bio: optStr(form, 'bio')?.slice(0, 2000) ?? null,
    education_level: optStr(form, 'education_level')?.slice(0, 120) ?? null,
    institution: optStr(form, 'institution')?.slice(0, 160) ?? null,
    field_of_study: optStr(form, 'field_of_study')?.slice(0, 160) ?? null,
    graduation_year: gradYear,
    is_student: bool(form, 'is_student'),
    years_experience: years,
    experience_summary: optStr(form, 'experience_summary')?.slice(0, 2000) ?? null,
    teaching_methods: optStr(form, 'teaching_methods')?.slice(0, 2000) ?? null,
    languages: strs(form, 'languages').filter((l) => (LANGUAGES as readonly string[]).includes(l)),
    availability: strs(form, 'availability').filter((a) => AVAILABILITY_SLOTS.some((s) => s.value === a)),
    hourly_rate: rate,
    address_area: optStr(form, 'address_area')?.slice(0, 200) ?? null,
    guarantor_name: optStr(form, 'guarantor_name')?.slice(0, 120) ?? null,
    guarantor_phone: guarantorPhone,
    emergency_contact: optStr(form, 'emergency_contact')?.slice(0, 200) ?? null,
  }
  return {
    row,
    fieldErrors,
    subjects: nums(form, 'subject_ids'),
    grades: nums(form, 'grade_ids'),
    locations: nums(form, 'location_ids'),
  }
}

export async function saveTutorLinks(supabase: SupabaseClient, tutorId: string, links: { subjects: number[]; grades: number[]; locations: number[] }) {
  const pairs: [string, string, number[]][] = [
    ['tutor_subjects', 'subject_id', links.subjects],
    ['tutor_grades', 'grade_id', links.grades],
    ['tutor_locations', 'location_id', links.locations],
  ]
  for (const [table, column, ids] of pairs) {
    const { error: delErr } = await supabase.from(table).delete().eq('tutor_id', tutorId)
    if (delErr) return delErr
    if (ids.length) {
      const { error } = await supabase.from(table).insert(ids.map((id) => ({ tutor_id: tutorId, [column]: id })))
      if (error) return error
    }
  }
  return null
}
