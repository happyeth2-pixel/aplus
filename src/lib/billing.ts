import 'server-only'
import type { createClient } from '@/lib/supabase/server'

type Client = Awaited<ReturnType<typeof createClient>>

/** id → { full_name, phone } for a set of profile ids (admins only, via RLS). */
export async function profileMap(supabase: Client, ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((x): x is string => Boolean(x)))]
  if (!unique.length) return new Map<string, { full_name: string; phone: string }>()
  const { data } = await supabase.from('profiles').select('id, full_name, phone').in('id', unique)
  return new Map((data ?? []).map((p) => [p.id as string, { full_name: p.full_name as string, phone: p.phone as string }]))
}

/** Today's date in Addis Ababa (UTC+3), YYYY-MM-DD. */
export const addisToday = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10)

export const sumBy = <T,>(rows: T[], f: (r: T) => number | string | null | undefined) => rows.reduce((s, r) => s + Number(f(r) ?? 0), 0)
