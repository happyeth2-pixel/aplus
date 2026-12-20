'use server'

import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { getCurrentProfile } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { normalizePhone } from '@/lib/phone'
import { AVAILABILITY_SLOTS, CONTACT_KINDS } from '@/lib/constants'
import { nums, optStr, str, strs, bool } from '@/lib/format'
import type { ActionState } from '@/lib/types'

/**
 * Tutoring request from a guest or a signed-in parent.
 * Guests are inserted with the service role after validation + rate limiting.
 */
export async function submitRequest(_: ActionState, form: FormData): Promise<ActionState> {
  if (str(form, 'website')) return { error: 'Something went wrong.' } // honeypot
  const { registration } = await getSettings()
  const profile = await getCurrentProfile()
  const isParent = profile?.role === 'parent' && profile.status === 'active'

  if (!isParent && !registration.guest_requests_enabled) {
    return { error: 'Please log in or create an account to send a request, or call our office.' }
  }

  const contactName = str(form, 'contact_name')
  const phone = normalizePhone(str(form, 'contact_phone'))
  const subjectIds = nums(form, 'subject_ids').slice(0, 10)
  const gradeId = Number(str(form, 'grade_id')) || null
  const locationId = Number(str(form, 'location_id')) || null
  const sessions = Number(str(form, 'sessions_per_week')) || null
  const gender = str(form, 'gender_preference')
  const times = strs(form, 'preferred_times').filter((t) => AVAILABILITY_SLOTS.some((s) => s.value === t))

  const fieldErrors: Record<string, string> = {}
  if (contactName.length < 2) fieldErrors.contact_name = 'Enter your name'
  if (!phone) fieldErrors.contact_phone = 'Enter a valid Ethiopian phone number'
  if (!gradeId) fieldErrors.grade_id = 'Choose a grade'
  if (subjectIds.length === 0) fieldErrors.subject_ids = 'Choose at least one subject'
  if (sessions !== null && (sessions < 1 || sessions > 7)) fieldErrors.sessions_per_week = 'Between 1 and 7'
  if (Object.keys(fieldErrors).length) return { error: 'Please complete the highlighted fields.', fieldErrors }

  let preferredTutorId: string | null = null
  const tutorSlug = str(form, 'tutor_slug')
  const admin = createAdminClient()
  if (tutorSlug) {
    const { data } = await admin.from('public_tutors').select('id').eq('slug', tutorSlug).maybeSingle()
    preferredTutorId = data?.id ?? null
  }

  const row = {
    contact_name: contactName.slice(0, 120),
    contact_phone: phone!,
    location_id: locationId,
    // Area is optional: a picked area sets location_id; anything typed that isn't in the list is kept as text.
    area_detail: locationId ? null : (optStr(form, 'area_text') ?? optStr(form, 'area_detail'))?.slice(0, 200) ?? null,
    grade_id: gradeId,
    subject_ids: subjectIds,
    student_name: optStr(form, 'student_name')?.slice(0, 120) ?? null,
    preferred_tutor_id: preferredTutorId,
    gender_preference: gender === 'male' || gender === 'female' ? gender : null,
    sessions_per_week: sessions,
    preferred_times: times,
    budget_note: optStr(form, 'budget_note')?.slice(0, 200) ?? null,
    wants_trial: bool(form, 'wants_trial'),
    notes: optStr(form, 'notes')?.slice(0, 2000) ?? null,
    source: 'web',
  }

  let reference: string
  if (isParent) {
    const supabase = await createClient()
    let childId: string | null = str(form, 'child_id') || null
    if (childId) {
      // RLS only returns the parent's own children.
      const { data: child } = await supabase.from('children').select('id').eq('id', childId).maybeSingle()
      childId = child?.id ?? null
    }
    const { data, error } = await supabase
      .from('tutoring_requests')
      .insert({ ...row, parent_id: profile!.id, child_id: childId })
      .select('reference')
      .single()
    if (error) {
      console.error('request insert', error.message)
      return { error: 'We could not send your request. Please try again or call us.' }
    }
    reference = data.reference
  } else {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
    const { count } = await admin
      .from('tutoring_requests')
      .select('id', { count: 'exact', head: true })
      .eq('contact_phone', phone!)
      .gte('created_at', since)
    if ((count ?? 0) >= registration.max_guest_requests_per_phone_per_day) {
      return { error: 'We already received requests from this number today. Our team will call you — or call us directly.' }
    }
    const { data, error } = await admin.from('tutoring_requests').insert(row).select('reference').single()
    if (error) {
      console.error('guest request insert', error.message)
      return { error: 'We could not send your request. Please try again or call us.' }
    }
    reference = data.reference
  }
  redirect(`/request/success?ref=${encodeURIComponent(reference)}`)
}

/**
 * A school asks the agency to find teachers. Schools don't need an account:
 * the request is validated, rate-limited per phone and inserted server-side.
 */
export async function submitSchoolRequest(_: ActionState, form: FormData): Promise<ActionState> {
  if (str(form, 'website')) return { error: 'Something went wrong.' } // honeypot
  const schoolName = str(form, 'school_name')
  const contactName = str(form, 'contact_name')
  const phone = normalizePhone(str(form, 'contact_phone'))
  const subjectIds = nums(form, 'subject_ids').slice(0, 15)
  const gradeIds = nums(form, 'grade_ids').slice(0, 20)
  const teachers = Number(str(form, 'teachers_needed')) || 1
  const engagement = str(form, 'engagement')
  const gender = str(form, 'gender_preference')
  const locationId = Number(str(form, 'location_id')) || null

  const fieldErrors: Record<string, string> = {}
  if (schoolName.length < 2) fieldErrors.school_name = 'Enter the school name'
  if (contactName.length < 2) fieldErrors.contact_name = 'Enter your name'
  if (!phone) fieldErrors.contact_phone = 'Enter a valid Ethiopian phone number'
  if (subjectIds.length === 0) fieldErrors.subject_ids = 'Choose at least one subject'
  if (teachers < 1 || teachers > 100) fieldErrors.teachers_needed = 'Between 1 and 100'
  if (Object.keys(fieldErrors).length) return { error: 'Please complete the highlighted fields.', fieldErrors }

  const admin = createAdminClient()
  // Teachers the school liked: keep only real, published tutors.
  const wanted = strs(form, 'tutor_slugs').slice(0, 12)
  let preferred: string[] = []
  if (wanted.length) {
    const { data } = await admin.from('public_tutors').select('id').in('slug', wanted)
    preferred = (data ?? []).map((r) => r.id as string)
  }

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { count } = await admin.from('tutoring_requests').select('id', { count: 'exact', head: true }).eq('contact_phone', phone!).gte('created_at', since)
  if ((count ?? 0) >= 5) return { error: 'We already received several requests from this number today. Our team will call you.' }

  const profile = await getCurrentProfile()
  const { data, error } = await admin
    .from('tutoring_requests')
    .insert({
      client_type: 'school',
      school_name: schoolName.slice(0, 160),
      contact_name: contactName.slice(0, 120),
      contact_role: optStr(form, 'contact_role')?.slice(0, 80) ?? null,
      contact_phone: phone!,
      parent_id: profile?.role === 'parent' ? profile.id : null,
      location_id: locationId,
      area_detail: locationId ? null : optStr(form, 'area_text')?.slice(0, 200) ?? null,
      subject_ids: subjectIds,
      grade_ids: gradeIds,
      teachers_needed: teachers,
      engagement: ['full_time', 'part_time', 'short_term', 'exam_prep'].includes(engagement) ? engagement : null,
      gender_preference: gender === 'male' || gender === 'female' ? gender : null,
      preferred_tutor_ids: preferred,
      preferred_tutor_id: preferred[0] ?? null,
      budget_note: optStr(form, 'budget_note')?.slice(0, 200) ?? null,
      notes: optStr(form, 'notes')?.slice(0, 2000) ?? null,
      source: 'web',
    })
    .select('reference')
    .single()
  if (error) {
    console.error('school request insert', error.message)
    return { error: 'We could not send your request. Please try again or call us.' }
  }
  redirect(`/request/success?ref=${encodeURIComponent(data.reference)}&school=1`)
}

export async function submitContact(_: ActionState, form: FormData): Promise<ActionState> {
  if (str(form, 'website')) return { error: 'Something went wrong.' }
  const name = str(form, 'name')
  const phone = normalizePhone(str(form, 'phone'))
  const message = str(form, 'message')
  const kindRaw = str(form, 'kind')
  const kind = CONTACT_KINDS.some((k) => k.value === kindRaw) ? kindRaw : 'general'
  const fieldErrors: Record<string, string> = {}
  if (name.length < 2) fieldErrors.name = 'Enter your name'
  if (!phone) fieldErrors.phone = 'Enter a valid Ethiopian phone number'
  if (message.length < 5) fieldErrors.message = 'Please write a short message'
  if (Object.keys(fieldErrors).length) return { error: 'Please complete the highlighted fields.', fieldErrors }

  const admin = createAdminClient()
  const since = new Date(Date.now() - 3600 * 1000).toISOString()
  const { count } = await admin.from('contact_messages').select('id', { count: 'exact', head: true }).eq('phone', phone!).gte('created_at', since)
  if ((count ?? 0) >= 5) return { error: 'Too many messages. Please call us directly.' }

  const profile = await getCurrentProfile()
  const { error } = await admin.from('contact_messages').insert({
    name: name.slice(0, 120),
    phone: phone!,
    subject: optStr(form, 'subject')?.slice(0, 200) ?? null,
    message: message.slice(0, 4000),
    kind,
    user_id: profile?.id ?? null,
  })
  if (error) {
    console.error('contact insert', error.message)
    return { error: 'We could not send your message. Please call or WhatsApp us.' }
  }
  return { ok: true, message: 'Thank you! Your message was received. Our team will call you back.' }
}
