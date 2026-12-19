import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from '@/lib/env'

/**
 * Anonymous, cookie-free client for public data (approved tutors, catalog,
 * public settings). Lets public pages be cached and revalidated.
 */
export function createPublicClient() {
  if (!isSupabaseConfigured) return null
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
