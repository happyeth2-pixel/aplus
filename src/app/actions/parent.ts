'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { normalizePhone } from '@/lib/phone'
import { optStr, str } from '@/lib/format'
import type { ActionState } from '@/lib/types'

export async function toggleFavorite(tutorId: string, makeFavorite: boolean): Promise<ActionState> {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  if (makeFavorite) {
    const { error } = await supabase.from('favorites').upsert({ parent_id: profile.id, tutor_id: tutorId })
    if (error) return { error: 'Could not save tutor.' }
  } else {
    await supabase.from('favorites').delete().eq('parent_id', profile.id).eq('tutor_id', tutorId)
  }
  revalidatePath('/parent/favorites')
  return { ok: true }
}

export async function updateParentProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const fullName = str(form, 'full_name')
  if (fullName.length < 3) return { error: 'Enter your full name', fieldErrors: { full_name: 'Enter your full name' } }
  const waRaw = str(form, 'whatsapp_phone')
  const wa = waRaw ? normalizePhone(waRaw) : null
  if (waRaw && !wa) return { error: 'Invalid WhatsApp number', fieldErrors: { whatsapp_phone: 'Invalid number' } }

  const [a, b] = await Promise.all([
    supabase.from('profiles').update({ full_name: fullName.slice(0, 120) }).eq('id', profile.id),
    supabase
      .from('parents')
      .update({
        location_id: Number(str(form, 'location_id')) || null,
        address_detail: optStr(form, 'address_detail')?.slice(0, 300) ?? null,
        whatsapp_phone: wa,
      })
      .eq('id', profile.id),
  ])
  if (a.error || b.error) return { error: 'Could not save your profile.' }
  revalidatePath('/parent', 'layout')
  return { ok: true, message: 'Profile saved.' }
}

export async function saveChild(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const name = str(form, 'full_name')
  if (name.length < 1) return { error: 'Enter the child’s name', fieldErrors: { full_name: 'Required' } }
  const gender = str(form, 'gender')
  const row = {
    parent_id: profile.id,
    full_name: name.slice(0, 120),
    grade_id: Number(str(form, 'grade_id')) || null,
    school: optStr(form, 'school')?.slice(0, 200) ?? null,
    gender: gender === 'male' || gender === 'female' ? gender : null,
    notes: optStr(form, 'notes')?.slice(0, 1000) ?? null,
  }
  const id = str(form, 'id')
  const { error } = id
    ? await supabase.from('children').update(row).eq('id', id)
    : await supabase.from('children').insert(row)
  if (error) return { error: 'Could not save.' }
  revalidatePath('/parent/children')
  return { ok: true, message: id ? 'Saved.' : 'Child added.' }
}

export async function deleteChild(form: FormData): Promise<ActionState> {
  await requireRole(['parent'])
  const supabase = await createClient()
  const { error } = await supabase.from('children').delete().eq('id', str(form, 'id'))
  if (error) return { error: 'Could not remove.' }
  revalidatePath('/parent/children')
  return { ok: true }
}

export async function cancelRequest(form: FormData): Promise<ActionState> {
  await requireRole(['parent'])
  const supabase = await createClient()
  const id = str(form, 'id')
  const { data, error } = await supabase
    .from('tutoring_requests')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .in('status', ['new', 'contacted', 'reviewing'])
    .select('id')
  if (error || !data?.length) return { error: 'This request can no longer be cancelled online. Please call our office.' }
  revalidatePath('/parent', 'layout')
  return { ok: true }
}

export async function markNotificationsRead(): Promise<void> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return
  await supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null).eq('user_id', data.claims.sub)
  revalidatePath('/', 'layout')
}
