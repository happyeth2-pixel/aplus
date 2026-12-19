import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { applicationChecklist } from '@/lib/checklist'
import type { Payment, Tutor, TutorDocument } from '@/lib/types'

/** Everything the tutor dashboard needs about the signed-in tutor. */
export async function loadOwnTutor(userId: string) {
  const supabase = await createClient()
  const [{ registration }, t, docs, subj, grd, loc, pays] = await Promise.all([
    getSettings(),
    supabase.from('tutors').select('*').eq('id', userId).single(),
    supabase.from('tutor_documents').select('*').eq('tutor_id', userId).order('created_at'),
    supabase.from('tutor_subjects').select('subject_id').eq('tutor_id', userId),
    supabase.from('tutor_grades').select('grade_id').eq('tutor_id', userId),
    supabase.from('tutor_locations').select('location_id').eq('tutor_id', userId),
    supabase.from('payments').select('*').eq('payer_id', userId).order('created_at', { ascending: false }),
  ])
  const tutor = t.data as Tutor
  const documents = (docs.data ?? []) as TutorDocument[]
  const payments = (pays.data ?? []) as Payment[]
  const subjectIds = (subj.data ?? []).map((r) => r.subject_id as number)
  const gradeIds = (grd.data ?? []).map((r) => r.grade_id as number)
  const locationIds = (loc.data ?? []).map((r) => r.location_id as number)
  const feeRequired = registration.tutor_fee_enabled && registration.tutor_fee_amount > 0
  const feePayment = payments.find((p) => p.purpose === 'tutor_registration' && p.status !== 'rejected') ?? null
  const checklist = applicationChecklist({
    tutor,
    docTypes: documents.map((d) => d.doc_type),
    subjects: subjectIds.length,
    grades: gradeIds.length,
    locations: locationIds.length,
    feeRequired,
    feePaid: Boolean(feePayment),
  })
  return { tutor, documents, payments, subjectIds, gradeIds, locationIds, checklist, feeRequired, feePayment, registration }
}
