// Adds Sheger City areas (listed first) to the locations catalogue. Safe to re-run.
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from './_env.mjs'
const { url, key } = loadEnv()
const sb = createClient(url, key, { auth: { persistSession: false } })
const SHEGER = [
  ['Burayu', 'ቡራዩ'], ['Ashewa Meda', 'አሸዋ ሜዳ'], ['Sebeta', 'ሰበታ'], ['Sululta', 'ሱሉልታ'],
  ['Gebriel', 'ገብርኤል'], ['Guje', 'ጉጄ'], ['Anfo', 'አንፎ'], ['Kela', 'ቀላ'], ['Holeta', 'ሆለታ'],
  ['Gelan', 'ገላን'], ['Lege Tafo', 'ለገ ጣፎ'], ['Koye Feche', 'ኮዬ ፈጬ'],
]
const { data: addis } = await sb.from('locations').select('id, sort_order').eq('city', 'Addis Ababa')
for (const l of addis ?? []) if (l.sort_order < 100) await sb.from('locations').update({ sort_order: 100 + l.sort_order }).eq('id', l.id)
for (const [i, [name, name_am]] of SHEGER.entries()) {
  const { error } = await sb.from('locations').upsert({ name, name_am, city: 'Sheger City', sort_order: i + 1, is_active: true }, { onConflict: 'city,name' })
  console.log(error ? `✗ ${name}: ${error.message}` : `✓ ${name}`)
}
