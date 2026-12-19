'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin, requireRole } from '@/lib/auth'
import { optStr, str } from '@/lib/format'
import type { ActionState } from '@/lib/types'

const fail = (error: string): ActionState => ({ error })
const clip = (v: string | null, n: number) => (v ? v.slice(0, n) : null)
const score = (form: FormData, key: string) => {
  const n = Number(str(form, key))
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null
}

// ---------------------------------------------------------------------------
// Progress reports (tutor)
// ---------------------------------------------------------------------------

export async function saveProgressReport(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireRole(['tutor'])
  const supabase = await createClient()
  const id = str(form, 'id')
  const month = str(form, 'month')
  const summary = str(form, 'summary')
  const share = str(form, 'intent') === 'share'
  const fieldErrors: Record<string, string> = {}
  if (!id && !/^\d{4}-\d{2}$/.test(month)) fieldErrors.month = 'Choose the month'
  if (summary.length < 10) fieldErrors.summary = 'Write at least a couple of sentences'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }

  const row = {
    summary: summary.slice(0, 4000),
    strengths: clip(optStr(form, 'strengths'), 2000),
    improvements: clip(optStr(form, 'improvements'), 2000),
    next_steps: clip(optStr(form, 'next_steps'), 2000),
    effort: score(form, 'effort'),
    understanding: score(form, 'understanding'),
    ...(share ? { status: 'shared' } : {}),
  }
  const { error } = id
    ? await supabase.from('progress_reports').update(row).eq('id', id).eq('tutor_id', me.id)
    : await supabase.from('progress_reports').insert({ ...row, placement_id: str(form, 'placement_id'), tutor_id: me.id, period_start: `${month}-01` })
  if (error) {
    if (error.code === '23505') return { error: 'You already wrote a report for this month. Edit it below.', fieldErrors: { month: 'Already exists' } }
    return fail(error.message.includes('already shared') ? error.message : 'Could not save the report.')
  }
  revalidatePath('/tutor', 'layout')
  return { ok: true, message: share ? 'Report shared with the family.' : 'Draft saved. Share it when it is ready.' }
}

export async function deleteProgressReport(form: FormData): Promise<ActionState> {
  await requireRole(['tutor'])
  const supabase = await createClient()
  const { data, error } = await supabase.from('progress_reports').delete().eq('id', str(form, 'id')).eq('status', 'draft').select('id')
  if (error || !data?.length) return fail('Only drafts can be deleted.')
  revalidatePath('/tutor', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Reviews (parent)
// ---------------------------------------------------------------------------

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireRole(['parent'])
  const rating = score(form, 'rating')
  if (!rating) return { error: 'Choose a rating from 1 to 5 stars.', fieldErrors: { rating: 'Required' } }
  const comment = clip(optStr(form, 'comment'), 1500)
  const supabase = await createClient()
  const { error } = await supabase.from('reviews').insert({
    tutor_id: str(form, 'tutor_id'),
    parent_id: me.id,
    placement_id: str(form, 'placement_id') || null,
    rating,
    comment,
  })
  if (error) {
    if (error.code === '23505') return fail('You already reviewed this tutor.')
    return fail('You can review a tutor after at least one confirmed lesson.')
  }
  revalidatePath('/parent', 'layout')
  return { ok: true, message: 'Thank you! Your review will appear on the tutor’s profile after a quick check by our office.' }
}

export async function deleteMyReview(form: FormData): Promise<ActionState> {
  await requireRole(['parent'])
  const supabase = await createClient()
  const { data, error } = await supabase.from('reviews').delete().eq('id', str(form, 'id')).eq('status', 'pending').select('id')
  if (error || !data?.length) return fail('Only reviews that are still waiting for approval can be withdrawn.')
  revalidatePath('/parent', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Referrals (admin)
// ---------------------------------------------------------------------------

export async function updateReferral(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const status = str(form, 'status')
  if (!['pending', 'qualified', 'rewarded', 'rejected'].includes(status)) return fail('Invalid status.')
  const note = optStr(form, 'note')
  if (status === 'rewarded' && !note) return fail('Write how the reward was given (e.g. “500 ETB discount on INV-2004” or “cash, receipt 12”).')
  const amount = Number(str(form, 'reward_amount'))
  const supabase = await createClient()
  const { error } = await supabase
    .from('referrals')
    .update({
      status,
      ...(note ? { reward_note: note.slice(0, 500) } : {}),
      ...(amount > 0 ? { reward_amount: amount } : {}),
      ...(status === 'rewarded' ? { rewarded_at: new Date().toISOString() } : {}),
      ...(status === 'qualified' ? { qualified_at: new Date().toISOString() } : {}),
    })
    .eq('id', str(form, 'id'))
  if (error) return fail('Could not update the referral.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function adminAddReferral(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('apply_referral', { p_referred: str(form, 'referred_id'), p_code: str(form, 'code') })
  if (error) return fail('Could not add the referral.')
  if (!data) return { error: 'Code not found, self-referral, or this family is already linked to a referrer.', fieldErrors: { code: 'Not applied' } }
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Referral linked.' }
}
