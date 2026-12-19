import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/env'
import type { Profile, Role } from '@/lib/types'

/** The signed-in user's profile, or null. Cached per request. */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  // Always render per request: anything that depends on the user must never be cached.
  await connection()
  if (!isSupabaseConfigured) return null
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
  return (data as Profile) ?? null
})

export function homeForRole(role: Role): string {
  if (role === 'admin' || role === 'super_admin') return '/admin'
  if (role === 'tutor') return '/tutor'
  return '/parent'
}

export const isAdminRole = (role: Role | undefined) => role === 'admin' || role === 'super_admin'

/**
 * Use at the top of protected layouts, pages and server actions.
 * Redirects to /login if signed out, and to the user's own area if the role
 * does not match. Suspended accounts are signed out.
 */
export async function requireRole(roles: Role[]): Promise<Profile> {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login')
  if (profile.status !== 'active') redirect('/login?suspended=1')
  if (!roles.includes(profile.role)) redirect(homeForRole(profile.role))
  return profile
}

export const requireAdmin = () => requireRole(['admin', 'super_admin'])
export const requireSuperAdmin = () => requireRole(['super_admin'])
