'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin, requireRole } from '@/lib/auth'
import { bool, nums, optStr, str } from '@/lib/format'
import type { ActionState } from '@/lib/types'

const fail = (error: string): ActionState => ({ error })
/** Postgres exceptions raised by our functions carry a readable message. */
const dbMessage = (msg: string | undefined, fallback: string) =>
  msg && !/violates|syntax|column|relation|permission denied/i.test(msg) ? msg : fallback

const todayIso = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10) // Addis Ababa (UTC+3)
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

// ---------------------------------------------------------------------------
// Placements (admin)
// ---------------------------------------------------------------------------

export async function createPlacement(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const supabase = await createClient()
  const requestId = str(form, 'request_id') || null
  const tutorId = str(form, 'tutor_id')
  const rateType = str(form, 'rate_type') === 'monthly' ? 'monthly' : 'hourly'
  const rate = Number(str(form, 'parent_rate'))
  const commissionType = str(form, 'commission_type') === 'fixed' ? 'fixed' : 'percent'
  const commission = Number(str(form, 'commission_value'))
  const startDate = str(form, 'start_date') || todayIso()
  const status = str(form, 'status') === 'active' ? 'active' : 'trial'

  const fieldErrors: Record<string, string> = {}
  if (!tutorId) fieldErrors.tutor_id = 'Choose a tutor'
  if (!(rate > 0)) fieldErrors.parent_rate = 'Enter the fee the parent pays'
  if (!(commission >= 0) || (commissionType === 'percent' && commission > 100)) fieldErrors.commission_value = 'Invalid commission'
  if (!isDate(startDate)) fieldErrors.start_date = 'Invalid date'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }

  let parentId: string | null = null
  let subjectIds = nums(form, 'subject_ids')
  let studentName = optStr(form, 'student_name')
  if (requestId) {
    const { data: r } = await supabase.from('tutoring_requests').select('parent_id, subject_ids, student_name').eq('id', requestId).single()
    if (!r) return fail('Request not found.')
    parentId = r.parent_id
    if (!subjectIds.length) subjectIds = r.subject_ids
    studentName ??= r.student_name
  }

  const { data, error } = await supabase
    .from('placements')
    .insert({
      request_id: requestId,
      parent_id: parentId,
      tutor_id: tutorId,
      student_name: studentName,
      subject_ids: subjectIds,
      rate_type: rateType,
      parent_rate: rate,
      commission_type: commissionType,
      commission_value: commission,
      trial_free: bool(form, 'trial_free'),
      schedule_note: optStr(form, 'schedule_note'),
      start_date: startDate,
      status,
      created_by: me.id,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return fail('This request already has an open placement.')
    console.error('createPlacement', error.message)
    return fail('Could not create the placement.')
  }

  if (requestId) {
    await supabase
      .from('tutoring_requests')
      .update({ assigned_tutor_id: tutorId, status: status === 'active' ? 'active' : 'parent_confirmed', status_note: status === 'active' ? 'Lessons have started.' : 'Trial lesson arranged.' })
      .eq('id', requestId)
  }
  const fee = Number(str(form, 'placement_fee'))
  if (bool(form, 'charge_placement_fee') && fee > 0) {
    const { error: feeErr } = await supabase.rpc('issue_placement_fee', { p_placement: data.id, p_amount: fee, p_note: 'One-time placement fee' })
    if (feeErr) console.error('placement fee', feeErr.message)
  }
  revalidatePath('/admin', 'layout')
  redirect(`/admin/placements/${data.id}`)
}

export async function updatePlacement(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const rate = Number(str(form, 'parent_rate'))
  const commissionType = str(form, 'commission_type') === 'fixed' ? 'fixed' : 'percent'
  const commission = Number(str(form, 'commission_value'))
  const status = str(form, 'status')
  const endDate = str(form, 'end_date')
  if (!(rate > 0)) return { error: 'Enter the fee.', fieldErrors: { parent_rate: 'Required' } }
  if (!(commission >= 0) || (commissionType === 'percent' && commission > 100)) return { error: 'Invalid commission.', fieldErrors: { commission_value: 'Invalid' } }
  if (!['trial', 'active', 'paused', 'ended'].includes(status)) return fail('Invalid status.')
  if (endDate && !isDate(endDate)) return { error: 'Invalid end date.', fieldErrors: { end_date: 'Invalid' } }
  const id = str(form, 'id')
  const { error } = await supabase
    .from('placements')
    .update({
      rate_type: str(form, 'rate_type') === 'monthly' ? 'monthly' : 'hourly',
      parent_rate: rate,
      commission_type: commissionType,
      commission_value: commission,
      trial_free: bool(form, 'trial_free'),
      schedule_note: optStr(form, 'schedule_note'),
      student_name: optStr(form, 'student_name'),
      status,
      end_date: status === 'ended' ? endDate || todayIso() : endDate || null,
    })
    .eq('id', id)
  if (error) return fail('Could not save the placement.')
  if (status === 'ended') {
    const { data: pl } = await supabase.from('placements').select('request_id').eq('id', id).single()
    if (pl?.request_id) await supabase.from('tutoring_requests').update({ status: 'completed', status_note: 'Tutoring arrangement ended.' }).eq('id', pl.request_id).neq('status', 'cancelled')
  }
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Placement saved. New rates apply to future invoices only.' }
}

export async function adminSetLessonStatus(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const status = str(form, 'status')
  if (status === 'delete') {
    const { error } = await supabase.from('lessons').delete().eq('id', str(form, 'id')).is('invoice_id', null)
    if (error) return fail('Could not delete the lesson.')
  } else {
    if (!['logged', 'confirmed', 'disputed'].includes(status)) return fail('Invalid status.')
    const { error } = await supabase.from('lessons').update({ status }).eq('id', str(form, 'id')).is('invoice_id', null)
    if (error) return fail('Could not update the lesson.')
  }
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function adminConfirmAllLessons(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.from('lessons').update({ status: 'confirmed' }).eq('placement_id', str(form, 'placement_id')).eq('status', 'logged').is('invoice_id', null)
  if (error) return fail('Could not confirm lessons.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Invoices (admin)
// ---------------------------------------------------------------------------

export async function generateInvoice(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const month = str(form, 'month') // YYYY-MM
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: 'Choose a month.', fieldErrors: { month: 'Required' } }
  const adjustment = Number(str(form, 'adjustment') || '0')
  if (!Number.isFinite(adjustment)) return { error: 'Invalid adjustment.', fieldErrors: { adjustment: 'Invalid' } }
  const due = str(form, 'due_date')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('generate_invoice', {
    p_placement: str(form, 'placement_id'),
    p_month: `${month}-01`,
    p_adjustment: adjustment,
    p_note: optStr(form, 'note'),
    p_due: due && isDate(due) ? due : null,
  })
  if (error) return fail(dbMessage(error.message, 'Could not generate the invoice.'))
  revalidatePath('/admin', 'layout')
  redirect(`/admin/invoices/${data}`)
}

export async function issuePlacementFee(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('issue_placement_fee', {
    p_placement: str(form, 'placement_id'),
    p_amount: Number(str(form, 'amount')),
    p_note: optStr(form, 'note') ?? 'Placement fee',
  })
  if (error) return fail(dbMessage(error.message, 'Could not issue the fee.'))
  revalidatePath('/admin', 'layout')
  redirect(`/admin/invoices/${data}`)
}

export async function cancelInvoice(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('cancel_invoice', { p_invoice: str(form, 'id') })
  if (error) return fail(dbMessage(error.message, 'Could not cancel the invoice.'))
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

/** Admin records money received for an invoice (cash at office, confirmed transfer). */
export async function recordInvoicePayment(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const supabase = await createClient()
  const { data: inv } = await supabase.from('invoices').select('id, kind, total, paid_amount, parent_id, status, placements(request_id)').eq('id', str(form, 'invoice_id')).single()
  if (!inv) return fail('Invoice not found.')
  if (inv.status !== 'issued') return fail('This invoice is not open.')
  const amount = Number(str(form, 'amount'))
  if (!(amount > 0)) return { error: 'Enter the amount received.', fieldErrors: { amount: 'Required' } }
  const placement = inv.placements as unknown as { request_id: string | null } | null
  const { data, error } = await supabase
    .from('payments')
    .insert({
      payer_id: inv.parent_id,
      created_by: me.id,
      purpose: inv.kind === 'placement_fee' ? 'placement_fee' : 'tuition',
      amount,
      invoice_id: inv.id,
      request_id: placement?.request_id ?? null,
      method_id: Number(str(form, 'method_id')) || null,
      transaction_ref: optStr(form, 'transaction_ref'),
      payer_note: optStr(form, 'note'),
      status: 'pending',
    })
    .select('id')
    .single()
  if (error) return fail(error.code === '23505' ? 'This transaction reference was already used.' : 'Could not record the payment.')
  // Staff recorded money they received or confirmed themselves → verify now (the update sets reviewer + time).
  await supabase.from('payments').update({ status: 'approved', admin_note: 'Recorded by staff' }).eq('id', data.id)
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Payment recorded and verified.' }
}

// ---------------------------------------------------------------------------
// Payouts (admin)
// ---------------------------------------------------------------------------

export async function createPayout(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const invoiceIds = form.getAll('invoice_ids').map(String).filter(Boolean)
  const method = str(form, 'method')
  if (!invoiceIds.length) return fail('Select at least one invoice to pay out.')
  if (!['cash', 'bank_transfer', 'mobile_money'].includes(method)) return { error: 'Choose how you paid.', fieldErrors: { method: 'Required' } }
  const paidAt = str(form, 'paid_at')
  const supabase = await createClient()
  const { error } = await supabase.rpc('create_payout', {
    p_tutor: str(form, 'tutor_id'),
    p_invoices: invoiceIds,
    p_method: method,
    p_ref: optStr(form, 'transaction_ref'),
    p_note: optStr(form, 'note'),
    p_paid_at: paidAt && isDate(paidAt) ? paidAt : todayIso(),
  })
  if (error) return fail(dbMessage(error.message, 'Could not record the payout.'))
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Payout recorded. The tutor has been notified.' }
}

// ---------------------------------------------------------------------------
// Tutors: lesson log
// ---------------------------------------------------------------------------

export async function logLesson(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireRole(['tutor'])
  const supabase = await createClient()
  const placementId = str(form, 'placement_id')
  const date = str(form, 'lesson_date')
  const hours = Number(str(form, 'hours'))
  const fieldErrors: Record<string, string> = {}
  if (!isDate(date)) fieldErrors.lesson_date = 'Choose the date'
  else if (date > todayIso()) fieldErrors.lesson_date = 'Lessons can only be logged after they happen'
  if (!(hours > 0 && hours <= 8)) fieldErrors.hours = 'Between 0.5 and 8 hours'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }

  const { data: pl } = await supabase.from('tutor_placements').select('start_date, status').eq('id', placementId).maybeSingle()
  if (!pl || !['trial', 'active'].includes(pl.status)) return fail('This placement is not open for new lessons.')
  if (date < pl.start_date) return { error: 'The date is before the placement started.', fieldErrors: { lesson_date: 'Before start date' } }

  const { error } = await supabase.from('lessons').insert({
    placement_id: placementId,
    tutor_id: me.id,
    lesson_date: date,
    hours,
    is_trial: bool(form, 'is_trial'),
    topic: optStr(form, 'topic')?.slice(0, 200) ?? null,
    notes: optStr(form, 'notes')?.slice(0, 2000) ?? null,
  })
  if (error) return fail('Could not save the lesson.')
  revalidatePath('/tutor', 'layout')
  return { ok: true, message: 'Lesson logged. The parent will be asked to confirm it.' }
}

export async function deleteLesson(form: FormData): Promise<ActionState> {
  await requireRole(['tutor'])
  const supabase = await createClient()
  const { data, error } = await supabase.from('lessons').delete().eq('id', str(form, 'id')).eq('status', 'logged').is('invoice_id', null).select('id')
  if (error || !data?.length) return fail('Only unconfirmed lessons can be removed.')
  revalidatePath('/tutor', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Parents: confirm / dispute lessons
// ---------------------------------------------------------------------------

export async function reviewLesson(form: FormData): Promise<ActionState> {
  await requireRole(['parent'])
  const status = str(form, 'status')
  if (!['confirmed', 'disputed'].includes(status)) return fail('Invalid choice.')
  const comment = optStr(form, 'comment')
  if (status === 'disputed' && !comment) return fail('Tell us what was wrong with this lesson.')
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('lessons')
    .update({ status, parent_comment: comment?.slice(0, 500) ?? null })
    .eq('id', str(form, 'id'))
    .is('invoice_id', null)
    .select('id')
  if (error || !data?.length) return fail('This lesson can no longer be changed. Please contact the agency.')
  revalidatePath('/parent', 'layout')
  return { ok: true }
}

export async function confirmAllLessons(form: FormData): Promise<ActionState> {
  await requireRole(['parent'])
  const supabase = await createClient()
  const { error } = await supabase.from('lessons').update({ status: 'confirmed' }).eq('placement_id', str(form, 'placement_id')).eq('status', 'logged').is('invoice_id', null)
  if (error) return fail('Could not confirm lessons.')
  revalidatePath('/parent', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Fees tutors pay the agency (e.g. after a school placement)
// ---------------------------------------------------------------------------

const CHARGE_KIND_VALUES = ['school_placement', 'family_placement', 'listing', 'other']

export async function issueTutorCharge(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const supabase = await createClient()
  const tutorId = str(form, 'tutor_id')
  const kind = str(form, 'kind')
  const amount = Number(str(form, 'amount'))
  const description = str(form, 'description')
  const due = str(form, 'due_date')
  const fieldErrors: Record<string, string> = {}
  if (!tutorId) fieldErrors.tutor_id = 'Choose a tutor'
  if (!CHARGE_KIND_VALUES.includes(kind)) fieldErrors.kind = 'Choose'
  if (!(amount > 0) || amount > 1_000_000) fieldErrors.amount = 'Enter a positive amount'
  if (description.length < 2) fieldErrors.description = 'Say what this fee is for'
  if (due && !isDate(due)) fieldErrors.due_date = 'Invalid date'
  if (Object.keys(fieldErrors).length) return { error: 'Please complete the highlighted fields.', fieldErrors }

  const { error } = await supabase.from('tutor_charges').insert({
    tutor_id: tutorId,
    kind,
    amount: Math.round(amount * 100) / 100,
    description: description.slice(0, 300),
    request_id: str(form, 'request_id') || null,
    due_date: due || null,
    created_by: me.id,
  })
  if (error) {
    console.error('issueTutorCharge', error.message)
    return fail(/relation|does not exist/i.test(error.message) ? 'Run the latest database migration (schools & tutor fees) first.' : 'Could not issue the fee.')
  }
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Fee issued. The tutor was notified and can pay from their dashboard.' }
}

export async function cancelTutorCharge(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const id = str(form, 'id')
  const { data: pending } = await supabase.from('payments').select('id').eq('charge_id', id).in('status', ['pending', 'approved'])
  if (pending?.length) return fail('This fee has payments. Reject them first.')
  const { error } = await supabase.from('tutor_charges').update({ status: 'cancelled' }).eq('id', id).eq('status', 'open')
  if (error) return fail('Could not cancel the fee.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}
