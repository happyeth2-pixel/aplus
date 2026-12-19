import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { DICTIONARIES, LOCALES, type Dict, type Locale } from './dictionaries'
import type { Catalog } from '@/lib/catalog'
import type { PublicTutor } from '@/lib/types'

export const LOCALE_COOKIE = 'lang'

export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value
  return (LOCALES as readonly string[]).includes(v ?? '') ? (v as Locale) : 'en'
})

export async function getDict(): Promise<{ locale: Locale; t: Dict }> {
  const locale = await getLocale()
  return { locale, t: DICTIONARIES[locale] }
}

/** Use the Amharic names of subjects, grades and areas when available. */
export function localizeCatalog(catalog: Catalog, locale: Locale): Catalog {
  // Only Amharic names are stored in the catalog; Afaan Oromoo uses the English names.
  if (locale !== 'am') return catalog
  const am = <T extends { name: string; name_am: string | null }>(xs: T[]) => xs.map((x) => ({ ...x, name: x.name_am || x.name }))
  return { subjects: am(catalog.subjects), grades: am(catalog.grades), locations: am(catalog.locations) }
}

/** Rebuild a tutor's subject / grade / area names from the (localized) catalog. */
export function localizeTutor(t: PublicTutor, catalog: Catalog, locale: Locale): PublicTutor {
  if (locale !== 'am') return t
  const pick = (ids: number[], items: { id: number; name: string }[], fallback: string[]) => {
    const names = ids.map((id) => items.find((i) => i.id === id)?.name).filter((n): n is string => Boolean(n))
    return names.length === ids.length ? names : fallback
  }
  return {
    ...t,
    subject_names: pick(t.subject_ids, catalog.subjects, t.subject_names),
    grade_names: pick(t.grade_ids, catalog.grades, t.grade_names),
    location_names: pick(t.location_ids, catalog.locations, t.location_names),
  }
}
