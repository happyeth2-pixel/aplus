import 'server-only'
import { cache } from 'react'
import { createPublicClient } from '@/lib/supabase/public'

export interface SiteSettings {
  name: string
  tagline: string
  phone: string
  whatsapp: string
  telegram: string
  email: string
  address: string
  office_hours: string
  callback_promise: string
}
export interface RegistrationSettings {
  tutor_applications_open: boolean
  tutor_self_registration: boolean
  tutor_fee_enabled: boolean
  tutor_fee_amount: number
  parent_registration_open: boolean
  parent_fee_enabled: boolean
  parent_fee_amount: number
  guest_requests_enabled: boolean
  max_guest_requests_per_phone_per_day: number
}
export interface BusinessSettings {
  placement_fee_enabled: boolean
  placement_fee_amount: number
  commission_type: 'percent' | 'fixed'
  commission_value: number
  trial_lesson_enabled: boolean
  trial_lesson_free: boolean
  replacement_enabled: boolean
  referral_enabled: boolean
  referral_reward_amount: number
}
export interface PricingTier { name: string; from: number; unit: string; description: string }
export interface PricingSettings { currency: string; intro: string; tiers: PricingTier[]; show_tutor_rates: boolean }
export interface PolicySettings { trial: string; replacement: string; cancellation: string; refund: string; safety: string }
export interface HomeSettings {
  hero_title: string
  hero_subtitle: string
  announcement: string
  hero_title_am: string
  hero_subtitle_am: string
  announcement_am: string
  hero_title_om: string
  hero_subtitle_om: string
  announcement_om: string
}

export interface PublicSettings {
  site: SiteSettings
  registration: RegistrationSettings
  pricing: PricingSettings
  policies: PolicySettings
  home: HomeSettings
}

export const DEFAULT_SETTINGS: PublicSettings & { business: BusinessSettings } = {
  site: {
    name: 'A Plus Tutors',
    tagline: 'Trusted home tutors for every Ethiopian family',
    phone: '',
    whatsapp: '',
    telegram: '',
    email: '',
    address: 'Addis Ababa, Ethiopia',
    office_hours: 'Mon – Sat, 8:30 AM – 6:00 PM',
    callback_promise: 'We call you back within 24 hours',
  },
  registration: {
    tutor_applications_open: true,
    tutor_self_registration: true,
    tutor_fee_enabled: false,
    tutor_fee_amount: 0,
    parent_registration_open: true,
    parent_fee_enabled: false,
    parent_fee_amount: 0,
    guest_requests_enabled: true,
    max_guest_requests_per_phone_per_day: 3,
  },
  business: {
    placement_fee_enabled: false,
    placement_fee_amount: 0,
    commission_type: 'percent',
    commission_value: 15,
    trial_lesson_enabled: true,
    trial_lesson_free: true,
    replacement_enabled: true,
    referral_enabled: false,
    referral_reward_amount: 0,
  },
  pricing: {
    currency: 'ETB',
    intro: 'Fees depend on grade, subject, number of sessions and location. We confirm the exact fee with you by phone before tutoring starts.',
    tiers: [],
    show_tutor_rates: true,
  },
  policies: {
    trial: '',
    replacement: '',
    cancellation: '',
    refund: '',
    safety: '',
  },
  home: {
    hero_title: 'The right home tutor for your child — verified, matched and supported.',
    hero_subtitle: 'We interview and verify every tutor, match them to your child’s grade and needs, and stay with you after lessons begin.',
    announcement: '',
    hero_title_am: 'ለልጅዎ ትክክለኛውን የቤት አስጠኚ — የተረጋገጠ፣ የተመረጠና ክትትል የሚደረግለት።',
    hero_subtitle_am: 'እያንዳንዱን አስጠኚ ቃለ መጠይቅ አድርገን እናረጋግጣለን፣ ከልጅዎ ክፍልና ፍላጎት ጋር እናገናኛለን፣ ትምህርቱ ከተጀመረ በኋላም ከጎንዎ እንሆናለን።',
    announcement_am: '',
    hero_title_om: 'Barsiisaa manaa sirrii mucaa keetiif — mirkanaa’e, filatamee fi hordofame.',
    hero_subtitle_om: 'Barsiisaa hunda af-gaaffiidhaan qoranne mirkaneessina, kutaa fi fedhii mucaa keetiin walsimsiifna, erga barumsi jalqabee booda illee si bira jirra.',
    announcement_om: '',
  },
}

/** Public settings merged over defaults. Cached per request. */
export const getSettings = cache(async (): Promise<PublicSettings> => {
  const supabase = createPublicClient()
  const result: PublicSettings = structuredClone({
    site: DEFAULT_SETTINGS.site,
    registration: DEFAULT_SETTINGS.registration,
    pricing: DEFAULT_SETTINGS.pricing,
    policies: DEFAULT_SETTINGS.policies,
    home: DEFAULT_SETTINGS.home,
  })
  if (!supabase) return result
  const { data, error } = await supabase.from('settings').select('key, value').eq('is_public', true)
  if (error) {
    console.error('Failed to load settings', error.message)
    return result
  }
  for (const row of data ?? []) {
    const key = row.key as keyof PublicSettings
    if (key in result) {
      Object.assign(result[key], row.value)
    }
  }
  return result
})

/**
 * Private business rules (commission etc.). Server-only; read with the
 * service role because the "business" row is not public.
 */
export const getBusinessSettings = cache(async (): Promise<BusinessSettings> => {
  const result = { ...DEFAULT_SETTINGS.business }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return result
  const { createAdminClient } = await import('@/lib/supabase/admin')
  const { data } = await createAdminClient().from('settings').select('value').eq('key', 'business').maybeSingle()
  return { ...result, ...(data?.value ?? {}) }
})
