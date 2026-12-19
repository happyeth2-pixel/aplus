// Tiny .env.local loader for the CLI scripts (no dependencies).
import fs from 'node:fs'

export function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    if (!fs.existsSync(file)) continue
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.')
    process.exit(1)
  }
  return { url, key, domain: process.env.AUTH_EMAIL_DOMAIN || 'phone.aplustutors.et' }
}

export function normalizePhone(input) {
  let d = String(input ?? '').replace(/[^\d+]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  if (d.startsWith('00251')) d = d.slice(2)
  if (d.startsWith('251')) d = d.slice(3)
  if (d.startsWith('0')) d = d.slice(1)
  return /^[79]\d{8}$/.test(d) ? `+251${d}` : null
}
