'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { DOCUMENT_TYPES } from '@/lib/constants'
import { str } from '@/lib/format'
import { parseTutorForm, saveTutorLinks } from '@/lib/tutor-form'
import type { ActionState } from '@/lib/types'
import { applicationChecklist } from '@/lib/checklist'

export async function saveTutorProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const parsed = parseTutorForm(form)
  if (Object.keys(parsed.fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors: parsed.fieldErrors }

  const { error } = await supabase.from('tutors').update(parsed.row).eq('id', profile.id)
  if (error) {
    console.error('saveTutorProfile', error.message)
    return { error: error.message.includes('locked') ? 'Your application is locked while it is reviewed.' : 'Could not save your profile.' }
  }
  const linkErr = await saveTutorLinks(supabase, profile.id, parsed)
  if (linkErr) return { error: 'Profile saved, but subjects/grades/areas could not be updated.' }

  await supabase.from('profiles').update({ full_name: `${parsed.row.first_name} ${parsed.row.last_name}`.slice(0, 120) }).eq('id', profile.id)
  revalidatePath('/tutor', 'layout')
  return { ok: true, message: 'Profile saved.' }
}

/** Called after the browser uploaded the photo to tutor-photos/<uid>/… */
export async function recordPhoto(path: string): Promise<ActionState> {
  const profile = await requireRole(['tutor'])
  if (!path.startsWith(`${profile.id}/`) || path.includes('..')) return { error: 'Invalid file.' }
  const supabase = await createClient()
  const { data: current } = await supabase.from('tutors').select('photo_path').eq('id', profile.id).single()
  const { error } = await supabase.from('tutors').update({ photo_path: path }).eq('id', profile.id)
  if (error) return { error: 'Could not save photo.' }
  if (current?.photo_path && current.photo_path !== path) {
    await supabase.storage.from('tutor-photos').remove([current.photo_path])
  }
  revalidatePath('/tutor', 'layout')
  return { ok: true, message: 'Photo updated.' }
}

export async function recordDocument(input: { path: string; docType: string; title?: string }): Promise<ActionState> {
  const profile = await requireRole(['tutor'])
  if (!input.path.startsWith(`${profile.id}/`) || input.path.includes('..')) return { error: 'Invalid file.' }
  if (!DOCUMENT_TYPES.some((d) => d.value === input.docType)) return { error: 'Choose a document type.' }
  const supabase = await createClient()
  const { error } = await supabase.from('tutor_documents').insert({
    tutor_id: profile.id,
    doc_type: input.docType,
    title: input.title?.slice(0, 120) || null,
    file_path: input.path,
  })
  if (error) return { error: 'Could not save document.' }
  revalidatePath('/tutor/application')
  return { ok: true, message: 'Document uploaded.' }
}

export async function deleteDocument(form: FormData): Promise<ActionState> {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const id = str(form, 'id')
  const { data: doc } = await supabase.from('tutor_documents').select('file_path, status').eq('id', id).eq('tutor_id', profile.id).single()
  if (!doc) return { error: 'Document not found.' }
  if (doc.status === 'approved') return { error: 'Approved documents cannot be removed. Contact our office.' }
  const { error } = await supabase.from('tutor_documents').delete().eq('id', id)
  if (error) return { error: 'Could not remove document.' }
  await supabase.storage.from('tutor-documents').remove([doc.file_path])
  revalidatePath('/tutor/application')
  return { ok: true }
}

/** Checks completeness and moves the application to "pending". */
export async function submitApplication(): Promise<ActionState> {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const { registration } = await getSettings()
  if (!registration.tutor_applications_open) return { error: 'Applications are closed at the moment.' }

  const [{ data: t }, { data: docs }, subj, grd, loc, { data: pays }] = await Promise.all([
    supabase.from('tutors').select('*').eq('id', profile.id).single(),
    supabase.from('tutor_documents').select('doc_type').eq('tutor_id', profile.id),
    supabase.from('tutor_subjects').select('subject_id', { count: 'exact', head: true }).eq('tutor_id', profile.id),
    supabase.from('tutor_grades').select('grade_id', { count: 'exact', head: true }).eq('tutor_id', profile.id),
    supabase.from('tutor_locations').select('location_id', { count: 'exact', head: true }).eq('tutor_id', profile.id),
    supabase.from('payments').select('status').eq('payer_id', profile.id).eq('purpose', 'tutor_registration').in('status', ['pending', 'approved']),
  ])
  if (!t) return { error: 'Profile not found.' }
  if (!['draft', 'needs_correction'].includes(t.application_status)) return { error: 'Your application has already been submitted.' }

  const missing = applicationChecklist({
    tutor: t,
    docTypes: (docs ?? []).map((d) => d.doc_type),
    subjects: subj.count ?? 0,
    grades: grd.count ?? 0,
    locations: loc.count ?? 0,
    feeRequired: registration.tutor_fee_enabled && registration.tutor_fee_amount > 0,
    feePaid: (pays ?? []).length > 0,
  }).filter((c) => !c.done)
  if (missing.length) return { error: `Please complete: ${missing.map((m) => m.label.toLowerCase()).join(', ')}.` }

  const { error } = await supabase.from('tutors').update({ application_status: 'pending' }).eq('id', profile.id)
  if (error) return { error: 'Could not submit your application.' }
  revalidatePath('/tutor', 'layout')
  return { ok: true, message: 'Application submitted! Our team will review it and call you.' }
}
