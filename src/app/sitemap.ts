import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/env'
import { createPublicClient } from '@/lib/supabase/public'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['', '/tutors', '/how-it-works', '/subjects', '/pricing', '/about', '/contact', '/faq', '/safety', '/become-a-tutor', '/request']
  const entries: MetadataRoute.Sitemap = pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: 'weekly', priority: p === '' ? 1 : 0.7 }))
  const supabase = createPublicClient()
  if (supabase) {
    const { data } = await supabase.from('public_tutors').select('slug, created_at').eq('is_sample', false).limit(5000)
    for (const t of data ?? []) entries.push({ url: `${SITE_URL}/tutors/${t.slug}`, lastModified: t.created_at, changeFrequency: 'monthly', priority: 0.6 })
  }
  return entries
}
