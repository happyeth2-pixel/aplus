import 'server-only'
import { createPublicClient } from '@/lib/supabase/public'
import { PAGE_SIZE } from '@/lib/constants'
import type { PublicTutor } from '@/lib/types'

export interface TutorFilters {
  q?: string
  subject?: number
  grade?: number
  location?: number
  gender?: 'male' | 'female'
  minExp?: number
  maxRate?: number
  availability?: string
  sort?: 'recommended' | 'experience' | 'rate_low' | 'rate_high' | 'newest'
  page?: number
}

const int = (v: unknown) => {
  const n = Number(Array.isArray(v) ? v[0] : v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined
}
const text = (v: unknown) => {
  const s = Array.isArray(v) ? v[0] : v
  return typeof s === 'string' && s.trim() ? s.trim().slice(0, 80) : undefined
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): TutorFilters {
  const gender = text(sp.gender)
  const sort = text(sp.sort)
  return {
    q: text(sp.q),
    subject: int(sp.subject),
    grade: int(sp.grade),
    location: int(sp.location),
    gender: gender === 'male' || gender === 'female' ? gender : undefined,
    minExp: int(sp.minExp),
    maxRate: int(sp.maxRate),
    availability: text(sp.availability),
    sort: (['recommended', 'experience', 'rate_low', 'rate_high', 'newest'] as const).find((s) => s === sort) ?? 'recommended',
    page: int(sp.page) ?? 1,
  }
}

export function filtersToQuery(f: TutorFilters, overrides: Partial<TutorFilters> = {}) {
  const merged = { ...f, ...overrides }
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(merged)) {
    if (v === undefined || v === '' || (k === 'page' && v === 1) || (k === 'sort' && v === 'recommended')) continue
    params.set(k, String(v))
  }
  const s = params.toString()
  return s ? `?${s}` : ''
}

export async function searchTutors(f: TutorFilters): Promise<{ tutors: PublicTutor[]; total: number; error?: string }> {
  const supabase = createPublicClient()
  if (!supabase) return { tutors: [], total: 0 }
  const page = f.page ?? 1
  let query = supabase.from('public_tutors').select('*', { count: 'exact' })
  if (f.subject) query = query.contains('subject_ids', [f.subject])
  if (f.grade) query = query.contains('grade_ids', [f.grade])
  if (f.location) query = query.contains('location_ids', [f.location])
  if (f.gender) query = query.eq('gender', f.gender)
  if (f.minExp) query = query.gte('years_experience', f.minExp)
  if (f.maxRate) query = query.lte('hourly_rate', f.maxRate)
  if (f.availability) query = query.contains('availability', [f.availability])
  if (f.q) {
    const term = f.q.replace(/[%,()*]/g, ' ')
    query = query.or(
      `display_name.ilike.%${term}%,institution.ilike.%${term}%,field_of_study.ilike.%${term}%,bio.ilike.%${term}%`,
    )
  }
  switch (f.sort) {
    case 'experience':
      query = query.order('years_experience', { ascending: false })
      break
    case 'rate_low':
      query = query.order('hourly_rate', { ascending: true, nullsFirst: false })
      break
    case 'rate_high':
      query = query.order('hourly_rate', { ascending: false, nullsFirst: false })
      break
    case 'newest':
      query = query.order('created_at', { ascending: false })
      break
    default:
      // Real profiles before demo profiles; verified first; then rating & experience.
      query = query
        .order('is_sample', { ascending: true })
        .order('is_verified', { ascending: false })
        .order('rating', { ascending: false, nullsFirst: false })
        .order('years_experience', { ascending: false })
  }
  query = query.order('id').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
  const { data, count, error } = await query
  if (error) {
    console.error('searchTutors', error.message)
    return { tutors: [], total: 0, error: 'We could not load tutors right now. Please try again.' }
  }
  return { tutors: (data ?? []) as PublicTutor[], total: count ?? 0 }
}

export async function getFeaturedTutors(limit = 6): Promise<PublicTutor[]> {
  const { tutors } = await searchTutors({ sort: 'recommended', page: 1 })
  return tutors.slice(0, limit)
}

export async function getPublicTutor(slug: string): Promise<PublicTutor | null> {
  const supabase = createPublicClient()
  if (!supabase) return null
  const { data } = await supabase.from('public_tutors').select('*').eq('slug', slug).maybeSingle()
  return (data as PublicTutor) ?? null
}

export async function getTutorReviews(tutorId: string) {
  const supabase = createPublicClient()
  if (!supabase) return []
  const { data } = await supabase
    .from('public_reviews')
    .select('*')
    .eq('tutor_id', tutorId)
    .order('created_at', { ascending: false })
    .limit(20)
  return (data ?? []) as { id: string; rating: number; comment: string | null; created_at: string; parent_first_name: string }[]
}
