import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL } from '@/lib/env'

/**
 * Service-role client. BYPASSES Row Level Security.
 * Only use on the server, only after checking the caller's permission, and
 * only for: creating auth users, resetting passwords, and inserting guest
 * requests / contact messages. Never import this from a Client Component.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!SUPABASE_URL || !key) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set on the server.')
  }
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
