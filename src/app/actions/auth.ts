'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { normalizePhone, phoneToAuthEmail } from '@/lib/phone'
import { homeForRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { str } from '@/lib/format'
import type { ActionState, Role } from '@/lib/types'

const safeNext = (next: string) => (next.startsWith('/') && !next.startsWith('//') ? next : null)

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const phone = normalizePhone(str(form, 'phone'))
  const password = str(form, 'password')
  if (!phone) return { error: 'Enter a valid Ethiopian phone number.', fieldErrors: { phone: 'Invalid phone number' } }
  if (!password) return { error: 'Enter your password.', fieldErrors: { password: 'Required' } }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email: phoneToAuthEmail(phone), password })
  if (error || !data.user) return { error: 'Phone number or password is incorrect.' }

  const { data: profile } = await supabase.from('profiles').select('role, status').eq('id', data.user.id).single()
  if (!profile) {
    await supabase.auth.signOut()
    return { error: 'Your account is not set up correctly. Please contact our office.' }
  }
  if (profile.status !== 'active') {
    await supabase.auth.signOut()
    return { error: 'This account is suspended. Please contact our office.' }
  }
  redirect(safeNext(str(form, 'next')) ?? homeForRole(profile.role as Role))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}

const passwordSchema = z.string().min(6, 'At least 6 characters').max(72, 'Too long')
const nameSchema = z.string().trim().min(3, 'Enter your full name').max(120)

async function createAccount(role: 'parent' | 'tutor', form: FormData): Promise<ActionState | { userId: string; email: string; password: string }> {
  if (str(form, 'website')) return { error: 'Something went wrong.' } // honeypot
  const phone = normalizePhone(str(form, 'phone'))
  const fullName = nameSchema.safeParse(str(form, 'full_name'))
  const password = passwordSchema.safeParse(str(form, 'password'))
  const fieldErrors: Record<string, string> = {}
  if (!fullName.success) fieldErrors.full_name = fullName.error.issues[0].message
  if (!phone) fieldErrors.phone = 'Enter a valid Ethiopian mobile number (09… or 07…)'
  if (!password.success) fieldErrors.password = password.error.issues[0].message
  else if (password.data !== str(form, 'confirm_password')) fieldErrors.confirm_password = 'Passwords do not match'
  if (role === 'parent' && !form.get('accept')) fieldErrors.accept = 'Please accept to continue'
  if (Object.keys(fieldErrors).length) return { error: 'Please correct the highlighted fields.', fieldErrors }

  const admin = createAdminClient()
  const { data: existing } = await admin.from('profiles').select('id').eq('phone', phone!).maybeSingle()
  if (existing) {
    return { error: 'An account with this phone number already exists. Log in instead, or call our office if you forgot your password.', fieldErrors: { phone: 'Already registered' } }
  }
  const email = phoneToAuthEmail(phone!)
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: password.data!,
    email_confirm: true,
    user_metadata: { full_name: fullName.data, phone, role },
  })
  if (error || !data.user) {
    console.error('createUser', error?.message)
    return { error: 'We could not create your account. Please try again or contact our office.' }
  }
  return { userId: data.user.id, email, password: password.data! }
}

export async function registerParent(_: ActionState, form: FormData): Promise<ActionState> {
  const { registration } = await getSettings()
  if (!registration.parent_registration_open) return { error: 'Online parent registration is currently closed. Please call our office.' }
  const referral = str(form, 'referral_code').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (referral) {
    const { data: referrer } = await createAdminClient().from('parents').select('id').eq('referral_code', referral).maybeSingle()
    if (!referrer) return { error: 'This referral code was not found.', fieldErrors: { referral_code: 'Check the code, or leave it empty' } }
  }
  const res = await createAccount('parent', form)
  if (res && 'error' in res) return res
  const { email, password, userId } = res as { email: string; password: string; userId: string }
  if (referral) {
    const { error } = await createAdminClient().rpc('apply_referral', { p_referred: userId, p_code: referral })
    if (error) console.error('apply_referral', error.message)
  }
  const supabase = await createClient()
  await supabase.auth.signInWithPassword({ email, password })
  redirect('/parent?welcome=1')
}

export async function registerTutor(_: ActionState, form: FormData): Promise<ActionState> {
  const { registration } = await getSettings()
  if (!registration.tutor_applications_open || !registration.tutor_self_registration) {
    return { error: 'Tutor applications are not open right now.' }
  }
  if (!form.get('accept')) return { error: 'Please accept the tutor terms to continue.', fieldErrors: { accept: 'Required' } }
  const res = await createAccount('tutor', form)
  if (res && 'error' in res) return res
  const { email, password } = res as { email: string; password: string }
  const supabase = await createClient()
  await supabase.auth.signInWithPassword({ email, password })
  redirect('/tutor/application?welcome=1')
}

export async function changePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const password = passwordSchema.safeParse(str(form, 'password'))
  if (!password.success) return { error: password.error.issues[0].message, fieldErrors: { password: password.error.issues[0].message } }
  if (password.data !== str(form, 'confirm_password')) return { error: 'Passwords do not match', fieldErrors: { confirm_password: 'Passwords do not match' } }
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: password.data })
  if (error) return { error: 'Could not change password. Please log in again and retry.' }
  return { ok: true, message: 'Password changed.' }
}
