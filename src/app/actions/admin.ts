'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin, requireSuperAdmin } from '@/lib/auth'
import { normalizePhone, phoneToAuthEmail } from '@/lib/phone'
import { parseTutorForm, saveTutorLinks } from '@/lib/tutor-form'
import { AVAILABILITY_SLOTS, REQUEST_STATUSES } from '@/lib/constants'
import { bool, nums, optStr, str, strs } from '@/lib/format'
import type { ActionState } from '@/lib/types'

const fail = (error: string): ActionState => ({ error })

function randomPassword() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

// ---------------------------------------------------------------------------
// Tutor applications & profiles
// ---------------------------------------------------------------------------

export async function reviewApplication(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const id = str(form, 'id')
  const decision = str(form, 'decision')
  const note = optStr(form, 'note')
  let update: Record<string, unknown>
  if (decision === 'approve') {
    update = { application_status: 'approved', is_verified: bool(form, 'verify'), is_published: bool(form, 'publish'), correction_notes: null, rejection_reason: null }
  } else if (decision === 'needs_correction') {
    if (!note) return fail('Write what the tutor should correct.')
    update = { application_status: 'needs_correction', correction_notes: note, is_published: false }
  } else if (decision === 'reject') {
    update = { application_status: 'rejected', rejection_reason: note, is_published: false, is_verified: false }
  } else if (decision === 'reopen') {
    update = { application_status: 'pending' }
  } else return fail('Unknown decision.')

  const { error } = await supabase.from('tutors').update(update).eq('id', id)
  if (error) return fail('Could not update the application.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function setTutorFlag(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const field = str(form, 'field')
  if (!['is_published', 'is_verified'].includes(field)) return fail('Invalid field.')
  const value = str(form, 'value') === 'true'
  if (field === 'is_published' && value) {
    const { data } = await supabase.from('tutors').select('application_status').eq('id', str(form, 'id')).single()
    if (data?.application_status !== 'approved') return fail('Only approved tutors can be published.')
  }
  const { error } = await supabase.from('tutors').update({ [field]: value }).eq('id', str(form, 'id'))
  if (error) return fail('Could not update.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function adminSaveTutor(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const id = str(form, 'tutor_id')
  const parsed = parseTutorForm(form)
  if (Object.keys(parsed.fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors: parsed.fieldErrors }
  const { error } = await supabase.from('tutors').update(parsed.row).eq('id', id)
  if (error) return fail('Could not save the tutor.')
  const linkErr = await saveTutorLinks(supabase, id, parsed)
  if (linkErr) return fail('Saved, but subjects / grades / areas could not be updated.')
  await supabase.from('profiles').update({ full_name: `${parsed.row.first_name} ${parsed.row.last_name}`.slice(0, 120) }).eq('id', id)
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Tutor profile saved.' }
}

export async function reviewDocument(form: FormData): Promise<ActionState> {
  const admin = await requireAdmin()
  const supabase = await createClient()
  const status = str(form, 'status')
  if (!['approved', 'rejected', 'pending'].includes(status)) return fail('Invalid status.')
  const { error } = await supabase
    .from('tutor_documents')
    .update({ status, admin_comment: optStr(form, 'comment'), reviewed_at: new Date().toISOString(), reviewed_by: admin.id })
    .eq('id', str(form, 'id'))
  if (error) return fail('Could not update the document.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function adminCreateUser(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const role = str(form, 'role')
  if (!['parent', 'tutor', 'admin'].includes(role)) return fail('Choose a role.')
  if (role === 'admin' && me.role !== 'super_admin') return fail('Only a super administrator can create administrators.')
  const fullName = str(form, 'full_name')
  const phone = normalizePhone(str(form, 'phone'))
  const fieldErrors: Record<string, string> = {}
  if (fullName.length < 3) fieldErrors.full_name = 'Enter the full name'
  if (!phone) fieldErrors.phone = 'Enter a valid Ethiopian phone number'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }

  const service = createAdminClient()
  const { data: existing } = await service.from('profiles').select('id').eq('phone', phone!).maybeSingle()
  if (existing) return { error: 'A user with this phone number already exists.', fieldErrors: { phone: 'Already registered' } }

  const password = str(form, 'password') || randomPassword()
  if (password.length < 6) return { error: 'Password must be at least 6 characters.', fieldErrors: { password: 'Too short' } }
  const { data, error } = await service.auth.admin.createUser({
    email: phoneToAuthEmail(phone!),
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone, role: role === 'tutor' ? 'tutor' : 'parent' },
  })
  if (error || !data.user) return fail('Could not create the account.')
  const userId = data.user.id

  // Staff-created accounts: the office has spoken with the person.
  const supabase = await createClient()
  await supabase.from('profiles').update({ phone_verified: true, ...(role === 'admin' ? { role: 'admin' } : {}) }).eq('id', userId)
  if (role === 'tutor' && bool(form, 'approve')) {
    await supabase.from('tutors').update({ application_status: 'approved' }).eq('id', userId)
  }
  revalidatePath('/admin', 'layout')
  const generated = !str(form, 'password')
  return {
    ok: true,
    message: `Account created for ${fullName} (${phone}).${generated ? ` Temporary password: ${password} — tell the user by phone and ask them to change it.` : ''}`,
    link: role === 'tutor' ? `/admin/tutors/${userId}` : role === 'parent' ? `/admin/parents/${userId}` : '/admin/users',
  }
}

export async function resetPassword(form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const id = str(form, 'id')
  const service = createAdminClient()
  const { data: target } = await service.from('profiles').select('role').eq('id', id).single()
  if (!target) return fail('User not found.')
  if ((target.role === 'admin' || target.role === 'super_admin') && me.role !== 'super_admin') return fail('Only a super administrator can reset an administrator’s password.')
  const password = randomPassword()
  const { error } = await service.auth.admin.updateUserById(id, { password })
  if (error) return fail('Could not reset the password.')
  await service.from('audit_logs').insert({ actor_id: me.id, action: 'PASSWORD_RESET', entity: 'profiles', entity_id: id })
  return { ok: true, message: `New temporary password: ${password} — read it to the user by phone and ask them to change it.` }
}

export async function setAccountStatus(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const status = str(form, 'status') === 'suspended' ? 'suspended' : 'active'
  const { error } = await supabase.from('profiles').update({ status }).eq('id', str(form, 'id'))
  if (error) return fail(error.message.includes('administrator') ? error.message : 'Could not change the account status.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function setPhoneVerified(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ phone_verified: str(form, 'value') === 'true' }).eq('id', str(form, 'id'))
  if (error) return fail('Could not update.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function setUserRole(form: FormData): Promise<ActionState> {
  await requireSuperAdmin()
  const role = str(form, 'role')
  if (!['admin', 'super_admin', 'parent'].includes(role)) return fail('Invalid role.')
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
  if (error) return fail(error.message)
  if (role === 'parent') await supabase.from('parents').upsert({ id }, { onConflict: 'id', ignoreDuplicates: true })
  revalidatePath('/admin/users')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Tutoring requests
// ---------------------------------------------------------------------------

export async function updateRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const supabase = await createClient()
  const id = str(form, 'id')
  const status = str(form, 'status')
  if (!REQUEST_STATUSES.some((s) => s.value === status)) return fail('Invalid status.')
  const note = optStr(form, 'note')
  const isPublic = bool(form, 'public')
  const tutorId = str(form, 'assigned_tutor_id') || null

  const { data: current } = await supabase.from('tutoring_requests').select('status, assigned_tutor_id').eq('id', id).single()
  if (!current) return fail('Request not found.')
  if (['tutor_proposed', 'parent_confirmed', 'payment_pending', 'active'].includes(status) && !tutorId) {
    return { error: 'Assign a tutor before moving to this stage.', fieldErrors: { assigned_tutor_id: 'Required for this stage' } }
  }

  const statusChanged = current.status !== status
  const update: Record<string, unknown> = { status, assigned_tutor_id: tutorId }
  if (statusChanged) update.status_note = isPublic ? note : null
  const { error } = await supabase.from('tutoring_requests').update(update).eq('id', id)
  if (error) return fail('Could not update the request.')

  // Notes without a status change (or internal notes) go to the timeline directly.
  if (note && (!statusChanged || !isPublic)) {
    await supabase.from('request_events').insert({ request_id: id, note, is_public: isPublic, actor_id: me.id })
  }
  revalidatePath('/admin', 'layout')
  return { ok: true, message: 'Request updated.' }
}

export async function adminCreateRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const phone = normalizePhone(str(form, 'contact_phone'))
  const name = str(form, 'contact_name')
  const fieldErrors: Record<string, string> = {}
  if (name.length < 2) fieldErrors.contact_name = 'Required'
  if (!phone) fieldErrors.contact_phone = 'Invalid phone number'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }
  const source = str(form, 'source')
  const gender = str(form, 'gender_preference')
  const { data: parent } = await supabase.from('profiles').select('id').eq('phone', phone!).eq('role', 'parent').maybeSingle()
  const { data, error } = await supabase
    .from('tutoring_requests')
    .insert({
      contact_name: name,
      contact_phone: phone,
      parent_id: parent?.id ?? null,
      location_id: Number(str(form, 'location_id')) || null,
      area_detail: optStr(form, 'area_detail'),
      grade_id: Number(str(form, 'grade_id')) || null,
      subject_ids: nums(form, 'subject_ids'),
      student_name: optStr(form, 'student_name'),
      gender_preference: gender === 'male' || gender === 'female' ? gender : null,
      sessions_per_week: Number(str(form, 'sessions_per_week')) || null,
      preferred_times: strs(form, 'preferred_times').filter((t) => AVAILABILITY_SLOTS.some((s) => s.value === t)),
      budget_note: optStr(form, 'budget_note'),
      wants_trial: bool(form, 'wants_trial'),
      notes: optStr(form, 'notes'),
      source: ['phone', 'whatsapp', 'walk_in', 'referral', 'admin'].includes(source) ? source : 'phone',
      status: 'contacted',
    })
    .select('id')
    .single()
  if (error) return fail('Could not create the request.')
  redirect(`/admin/requests/${data.id}`)
}

export async function addAdminNote(form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const note = str(form, 'note')
  if (!note) return fail('Write a note.')
  const entity = str(form, 'entity')
  if (!['tutor', 'parent', 'request', 'payment', 'placement', 'invoice'].includes(entity)) return fail('Invalid entity.')
  const supabase = await createClient()
  const { error } = await supabase.from('admin_notes').insert({ entity, entity_id: str(form, 'entity_id'), note: note.slice(0, 4000), author_id: me.id })
  if (error) return fail('Could not save the note.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

export async function reviewPayment(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const decision = str(form, 'decision')
  if (!['approved', 'rejected', 'pending'].includes(decision)) return fail('Invalid decision.')
  const note = optStr(form, 'note')
  if (decision === 'rejected' && !note) return fail('Give the reason for rejecting — the payer will see it.')
  const { error } = await supabase.from('payments').update({ status: decision, admin_note: note }).eq('id', str(form, 'id'))
  if (error) return fail('Could not update the payment.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function adminRecordPayment(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const supabase = await createClient()
  const phone = normalizePhone(str(form, 'payer_phone'))
  const amount = Number(str(form, 'amount'))
  const purpose = str(form, 'purpose')
  const fieldErrors: Record<string, string> = {}
  if (!phone) fieldErrors.payer_phone = 'Invalid phone number'
  if (!(amount > 0)) fieldErrors.amount = 'Enter the amount'
  if (!['tutor_registration', 'parent_registration', 'placement_fee', 'tuition', 'other'].includes(purpose)) fieldErrors.purpose = 'Choose'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }
  const { data: payer } = await supabase.from('profiles').select('id').eq('phone', phone!).maybeSingle()
  if (!payer) return { error: 'No account with this phone number. Create the account first.', fieldErrors: { payer_phone: 'No account found' } }
  const requestRef = str(form, 'request_reference')
  let requestId: string | null = null
  if (requestRef) {
    const { data: r } = await supabase.from('tutoring_requests').select('id').eq('reference', requestRef.toUpperCase()).maybeSingle()
    if (!r) return { error: 'Request reference not found.', fieldErrors: { request_reference: 'Not found' } }
    requestId = r.id
  }
  const { data, error } = await supabase
    .from('payments')
    .insert({
      payer_id: payer.id,
      created_by: me.id,
      purpose,
      amount,
      request_id: requestId,
      method_id: Number(str(form, 'method_id')) || null,
      transaction_ref: optStr(form, 'transaction_ref'),
      payer_note: optStr(form, 'payer_note'),
      status: 'pending',
    })
    .select('id')
    .single()
  if (error) return fail(error.code === '23505' ? 'This transaction reference was already used.' : 'Could not record the payment.')
  if (bool(form, 'verified_now')) {
    await supabase.from('payments').update({ status: 'approved', admin_note: 'Received at office' }).eq('id', data.id)
  }
  redirect(`/admin/payments/${data.id}`)
}

export async function savePaymentMethod(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const name = str(form, 'name')
  if (name.length < 2) return { error: 'Enter a name.', fieldErrors: { name: 'Required' } }
  const row = {
    name,
    kind: 'manual',
    account_name: optStr(form, 'account_name'),
    account_number: optStr(form, 'account_number'),
    instructions: optStr(form, 'instructions'),
    is_active: bool(form, 'is_active'),
    requires_reference: bool(form, 'requires_reference'),
    requires_proof: bool(form, 'requires_proof'),
    sort_order: Number(str(form, 'sort_order')) || 0,
  }
  const id = Number(str(form, 'id'))
  const { error } = id ? await supabase.from('payment_methods').update(row).eq('id', id) : await supabase.from('payment_methods').insert(row)
  if (error) return fail('Could not save the payment method.')
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Payment method saved.' }
}

export async function deletePaymentMethod(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.from('payment_methods').delete().eq('id', Number(str(form, 'id')))
  if (error) return fail('Could not delete. Deactivate it instead if it has payments.')
  revalidatePath('/', 'layout')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const num = (form: FormData, key: string) => Math.max(0, Number(str(form, key)) || 0)

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const supabase = await createClient()
  const key = str(form, 'key')
  let value: Record<string, unknown>

  switch (key) {
    case 'site': {
      const phoneRaw = str(form, 'phone')
      const waRaw = str(form, 'whatsapp')
      const phone = phoneRaw ? normalizePhone(phoneRaw) : ''
      const whatsapp = waRaw ? normalizePhone(waRaw) : ''
      if (phone === null || whatsapp === null) {
        return { error: 'Enter valid Ethiopian phone numbers.', fieldErrors: { ...(phone === null && { phone: 'Invalid' }), ...(whatsapp === null && { whatsapp: 'Invalid' }) } }
      }
      value = {
        name: str(form, 'name') || 'A Plus Tutors',
        tagline: str(form, 'tagline'),
        phone,
        whatsapp,
        telegram: str(form, 'telegram'),
        email: str(form, 'email'),
        address: str(form, 'address'),
        office_hours: str(form, 'office_hours'),
        callback_promise: str(form, 'callback_promise'),
      }
      break
    }
    case 'registration':
      value = {
        tutor_applications_open: bool(form, 'tutor_applications_open'),
        tutor_self_registration: bool(form, 'tutor_self_registration'),
        tutor_fee_enabled: bool(form, 'tutor_fee_enabled'),
        tutor_fee_amount: num(form, 'tutor_fee_amount'),
        parent_registration_open: bool(form, 'parent_registration_open'),
        parent_fee_enabled: bool(form, 'parent_fee_enabled'),
        parent_fee_amount: num(form, 'parent_fee_amount'),
        guest_requests_enabled: bool(form, 'guest_requests_enabled'),
        max_guest_requests_per_phone_per_day: Math.max(1, num(form, 'max_guest_requests_per_phone_per_day')),
      }
      if (value.tutor_fee_enabled && !(Number(value.tutor_fee_amount) > 0)) return { error: 'Enter the tutor fee amount, or turn the fee off.', fieldErrors: { tutor_fee_amount: 'Required' } }
      if (value.parent_fee_enabled && !(Number(value.parent_fee_amount) > 0)) return { error: 'Enter the parent fee amount, or turn the fee off.', fieldErrors: { parent_fee_amount: 'Required' } }
      break
    case 'business': {
      const type = str(form, 'commission_type') === 'fixed' ? 'fixed' : 'percent'
      const commission = num(form, 'commission_value')
      if (type === 'percent' && commission > 100) return { error: 'Commission percentage cannot exceed 100.', fieldErrors: { commission_value: 'Max 100' } }
      value = {
        placement_fee_enabled: bool(form, 'placement_fee_enabled'),
        placement_fee_amount: num(form, 'placement_fee_amount'),
        commission_type: type,
        commission_value: commission,
        trial_lesson_enabled: bool(form, 'trial_lesson_enabled'),
        trial_lesson_free: bool(form, 'trial_lesson_free'),
        replacement_enabled: bool(form, 'replacement_enabled'),
        referral_enabled: bool(form, 'referral_enabled'),
        referral_reward_amount: num(form, 'referral_reward_amount'),
      }
      break
    }
    case 'pricing': {
      const names = form.getAll('tier_name').map(String)
      const froms = form.getAll('tier_from').map((v) => Math.max(0, Number(v) || 0))
      const units = form.getAll('tier_unit').map(String)
      const descs = form.getAll('tier_description').map(String)
      value = {
        currency: str(form, 'currency') || 'ETB',
        intro: str(form, 'intro'),
        show_tutor_rates: bool(form, 'show_tutor_rates'),
        tiers: names
          .map((n, i) => ({ name: n.trim(), from: froms[i] ?? 0, unit: units[i]?.trim() || 'per month', description: descs[i]?.trim() ?? '' }))
          .filter((t) => t.name),
      }
      break
    }
    case 'policies':
      value = { trial: str(form, 'trial'), replacement: str(form, 'replacement'), cancellation: str(form, 'cancellation'), refund: str(form, 'refund'), safety: str(form, 'safety') }
      break
    case 'home':
      value = {
        hero_title: str(form, 'hero_title'),
        hero_subtitle: str(form, 'hero_subtitle'),
        announcement: str(form, 'announcement'),
        hero_title_am: str(form, 'hero_title_am'),
        hero_subtitle_am: str(form, 'hero_subtitle_am'),
        announcement_am: str(form, 'announcement_am'),
        hero_title_om: str(form, 'hero_title_om'),
        hero_subtitle_om: str(form, 'hero_subtitle_om'),
        announcement_om: str(form, 'announcement_om'),
      }
      break
    default:
      return fail('Unknown settings section.')
  }

  const { error } = await supabase
    .from('settings')
    .upsert({ key, value, is_public: key !== 'business', updated_by: me.id })
  if (error) return fail('Could not save settings.')
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Settings saved.' }
}

// ---------------------------------------------------------------------------
// Catalog, content, messages, reviews
// ---------------------------------------------------------------------------

const CATALOG_TABLES = ['subjects', 'grades', 'locations'] as const

export async function saveCatalogItem(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const table = str(form, 'table') as (typeof CATALOG_TABLES)[number]
  if (!CATALOG_TABLES.includes(table)) return fail('Invalid table.')
  const name = str(form, 'name')
  if (!name) return { error: 'Enter a name.', fieldErrors: { name: 'Required' } }
  const row: Record<string, unknown> = { name, name_am: optStr(form, 'name_am'), sort_order: Number(str(form, 'sort_order')) || 0 }
  if (table === 'subjects') row.category = str(form, 'extra') || 'general'
  if (table === 'grades') row.level = str(form, 'extra') || 'other'
  if (table === 'locations') row.city = str(form, 'extra') || 'Addis Ababa'
  const supabase = await createClient()
  const id = Number(str(form, 'id'))
  const { error } = id ? await supabase.from(table).update(row).eq('id', id) : await supabase.from(table).insert(row)
  if (error) return fail(error.code === '23505' ? 'This name already exists.' : 'Could not save.')
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Saved.' }
}

export async function toggleCatalogItem(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const table = str(form, 'table') as (typeof CATALOG_TABLES)[number]
  if (!CATALOG_TABLES.includes(table)) return fail('Invalid table.')
  const supabase = await createClient()
  const { error } = await supabase.from(table).update({ is_active: str(form, 'value') === 'true' }).eq('id', Number(str(form, 'id')))
  if (error) return fail('Could not update.')
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function saveFaq(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const question = str(form, 'question')
  const answer = str(form, 'answer')
  if (!question || !answer) return fail('Enter both a question and an answer.')
  const supabase = await createClient()
  const row = { question, answer, category: str(form, 'category') || 'general', is_published: bool(form, 'is_published'), sort_order: Number(str(form, 'sort_order')) || 0 }
  const id = Number(str(form, 'id'))
  const { error } = id ? await supabase.from('faqs').update(row).eq('id', id) : await supabase.from('faqs').insert(row)
  if (error) return fail('Could not save.')
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Saved.' }
}

export async function saveTestimonial(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const author = str(form, 'author_name')
  const body = str(form, 'body')
  if (!author || !body) return fail('Enter the author and the testimonial text.')
  if (!form.get('consent')) return fail('Confirm that this is a real testimonial and the person agreed to publish it.')
  const supabase = await createClient()
  const rating = Number(str(form, 'rating'))
  const row = { author_name: author, author_role: optStr(form, 'author_role'), body, rating: rating >= 1 && rating <= 5 ? rating : null, is_published: bool(form, 'is_published'), sort_order: Number(str(form, 'sort_order')) || 0 }
  const id = Number(str(form, 'id'))
  const { error } = id ? await supabase.from('testimonials').update(row).eq('id', id) : await supabase.from('testimonials').insert(row)
  if (error) return fail('Could not save.')
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Saved.' }
}

export async function deleteContent(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const table = str(form, 'table')
  if (!['faqs', 'testimonials', 'reviews'].includes(table)) return fail('Invalid table.')
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.from(table).delete().eq('id', table === 'reviews' ? id : Number(id))
  if (error) return fail('Could not delete.')
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function moderateReview(form: FormData): Promise<ActionState> {
  await requireAdmin()
  const status = str(form, 'status')
  if (!['approved', 'rejected', 'pending'].includes(status)) return fail('Invalid status.')
  const supabase = await createClient()
  const { error } = await supabase.from('reviews').update({ status, reviewed_at: new Date().toISOString() }).eq('id', str(form, 'id'))
  if (error) return fail('Could not update.')
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function setMessageStatus(form: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const status = str(form, 'status')
  if (!['new', 'in_progress', 'resolved'].includes(status)) return fail('Invalid status.')
  const supabase = await createClient()
  const { error } = await supabase.from('contact_messages').update({ status, handled_by: me.id }).eq('id', str(form, 'id'))
  if (error) return fail('Could not update.')
  revalidatePath('/admin', 'layout')
  return { ok: true }
}
