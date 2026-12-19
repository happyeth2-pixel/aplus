// Creates (or promotes) the first SUPER ADMIN.
// Usage: npm run create-admin -- 0911234567 "Full Name" "StrongPassword"
import { createClient } from '@supabase/supabase-js'
import { loadEnv, normalizePhone } from './_env.mjs'

const { url, key, domain } = loadEnv()
const [rawPhone, fullName, password] = process.argv.slice(2)
const phone = normalizePhone(rawPhone)
if (!phone || !fullName || !password || password.length < 8) {
  console.error('Usage: npm run create-admin -- <phone> "<full name>" "<password, 8+ chars>"')
  process.exit(1)
}
const supabase = createClient(url, key, { auth: { persistSession: false } })

const { data: existing } = await supabase.from('profiles').select('id').eq('phone', phone).maybeSingle()
let id = existing?.id
if (!id) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `${phone.slice(1)}@${domain}`,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone, role: 'parent' },
  })
  if (error) throw error
  id = data.user.id
} else {
  const { error } = await supabase.auth.admin.updateUserById(id, { password })
  if (error) throw error
}
const { error } = await supabase.from('profiles').update({ role: 'super_admin', full_name: fullName, phone_verified: true, status: 'active' }).eq('id', id)
if (error) throw error
console.log(`✓ ${fullName} (${phone}) is now a super administrator. Log in at /login with this phone number.`)
