import 'server-only'
import { cache } from 'react'
import { createPublicClient } from '@/lib/supabase/public'
import type { Grade, Location, Subject } from '@/lib/types'

export interface Catalog {
  subjects: Subject[]
  grades: Grade[]
  locations: Location[]
}

/** Active subjects, grades and locations, for forms and filters. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const supabase = createPublicClient()
  if (!supabase) return { subjects: [], grades: [], locations: [] }
  const [s, g, l] = await Promise.all([
    supabase.from('subjects').select('*').eq('is_active', true).order('sort_order'),
    supabase.from('grades').select('*').eq('is_active', true).order('sort_order'),
    supabase.from('locations').select('*').eq('is_active', true).order('sort_order'),
  ])
  return {
    subjects: (s.data ?? []) as Subject[],
    grades: (g.data ?? []) as Grade[],
    locations: (l.data ?? []) as Location[],
  }
})

export function nameById<T extends { id: number; name: string }>(items: T[], id: number | null | undefined) {
  return items.find((i) => i.id === id)?.name ?? '—'
}
