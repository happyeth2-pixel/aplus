'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { saveSettings } from '@/app/actions/admin'
import { ActionForm, PhoneField, SelectField, SubmitButton, TextArea, TextField, Toggle } from '@/components/ui/form'
import type { BusinessSettings, HomeSettings, PolicySettings, PricingSettings, RegistrationSettings, SiteSettings } from '@/lib/settings'

function Key({ k }: { k: string }) {
  return <input type="hidden" name="key" value={k} />
}

export function SiteForm({ v }: { v: SiteSettings }) {
  return (
    <ActionForm action={saveSettings} className="space-y-5">
      <Key k="site" />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Agency name" name="name" required defaultValue={v.name} />
        <TextField label="Tagline" name="tagline" defaultValue={v.tagline} />
        <PhoneField label="Main phone number" name="phone" defaultValue={v.phone.replace('+251', '0')} hint="Shown on every page with a Call button." />
        <PhoneField label="WhatsApp number" name="whatsapp" defaultValue={v.whatsapp.replace('+251', '0')} hint="Leave empty to use the main phone number." />
        <TextField label="Telegram username (optional)" name="telegram" defaultValue={v.telegram} placeholder="@yourchannel" />
        <TextField label="Email (optional)" name="email" type="email" defaultValue={v.email} />
        <TextField label="Office address" name="address" defaultValue={v.address} />
        <TextField label="Office hours" name="office_hours" defaultValue={v.office_hours} />
      </div>
      <TextField label="Call-back promise" name="callback_promise" defaultValue={v.callback_promise} hint="Shown after a request is sent, e.g. “We call you back within 24 hours”." />
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  )
}

export function RegistrationForm({ v }: { v: RegistrationSettings }) {
  return (
    <ActionForm action={saveSettings} className="space-y-4">
      <Key k="registration" />
      <h3 className="pt-2 text-sm font-semibold tracking-wide text-muted uppercase">Tutors</h3>
      <Toggle name="tutor_applications_open" label="Tutor applications are open" description="When closed, the website says applications are closed and nobody can submit." defaultChecked={v.tutor_applications_open} />
      <Toggle name="tutor_self_registration" label="Tutors can register themselves online" description="When off, tutors must contact the office and an admin creates their account." defaultChecked={v.tutor_self_registration} />
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Toggle name="tutor_fee_enabled" label="Charge a tutor registration fee" defaultChecked={v.tutor_fee_enabled} />
        <TextField label="Tutor fee (ETB)" name="tutor_fee_amount" type="number" min={0} defaultValue={v.tutor_fee_amount} />
      </div>
      <h3 className="pt-4 text-sm font-semibold tracking-wide text-muted uppercase">Parents</h3>
      <Toggle name="parent_registration_open" label="Parents can create accounts online" defaultChecked={v.parent_registration_open} />
      <Toggle name="guest_requests_enabled" label="Allow requests without an account" description="Recommended. Parents only enter their name and phone number." defaultChecked={v.guest_requests_enabled} />
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Toggle name="parent_fee_enabled" label="Charge a parent registration fee" defaultChecked={v.parent_fee_enabled} />
        <TextField label="Parent fee (ETB)" name="parent_fee_amount" type="number" min={0} defaultValue={v.parent_fee_amount} />
      </div>
      <TextField label="Max guest requests per phone per day" name="max_guest_requests_per_phone_per_day" type="number" min={1} defaultValue={v.max_guest_requests_per_phone_per_day} className="max-w-xs" />
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  )
}

export function BusinessForm({ v }: { v: BusinessSettings }) {
  return (
    <ActionForm action={saveSettings} className="space-y-4">
      <Key k="business" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Commission type" name="commission_type" defaultValue={v.commission_type} options={[{ value: 'percent', label: 'Percentage of tutoring fee' }, { value: 'fixed', label: 'Fixed amount per placement / month' }]} />
        <TextField label="Commission value" name="commission_value" type="number" min={0} step="0.01" defaultValue={v.commission_value} hint="Percent (e.g. 15) or ETB amount." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Toggle name="placement_fee_enabled" label="Charge a one-time placement fee" defaultChecked={v.placement_fee_enabled} />
        <TextField label="Placement fee (ETB)" name="placement_fee_amount" type="number" min={0} defaultValue={v.placement_fee_amount} />
      </div>
      <Toggle name="trial_lesson_enabled" label="Offer trial lessons" description="Shows the trial option on the request form." defaultChecked={v.trial_lesson_enabled} />
      <Toggle name="trial_lesson_free" label="Trial lesson is free if the parent does not continue" defaultChecked={v.trial_lesson_free} />
      <Toggle name="replacement_enabled" label="Free tutor replacement" defaultChecked={v.replacement_enabled} />
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Toggle name="referral_enabled" label="Referral rewards" defaultChecked={v.referral_enabled} />
        <TextField label="Referral reward (ETB)" name="referral_reward_amount" type="number" min={0} defaultValue={v.referral_reward_amount} />
      </div>
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  )
}

export function PricingForm({ v }: { v: PricingSettings }) {
  const blank = () => ({ key: Math.random().toString(36).slice(2), name: '', from: 0, unit: 'per month', description: '' })
  const [tiers, setTiers] = useState(() => (v.tiers.length ? v.tiers.map((t, i) => ({ ...t, key: `t${i}` })) : [blank()]))
  return (
    <ActionForm action={saveSettings} className="space-y-5">
      <Key k="pricing" />
      <div className="grid gap-5 sm:grid-cols-[120px_1fr]">
        <TextField label="Currency" name="currency" defaultValue={v.currency} />
        <TextArea label="Introduction" name="intro" rows={2} defaultValue={v.intro} />
      </div>
      <Toggle name="show_tutor_rates" label="Show tutors’ indicative hourly rates publicly" defaultChecked={v.show_tutor_rates} />
      <div className="space-y-3">
        <p className="field-label">Price tiers (0 = “Call for a quote”)</p>
        {tiers.map((t) => (
          <div key={t.key} className="grid gap-2 rounded-xl border border-ink/10 p-3 sm:grid-cols-[1fr_120px_140px_auto]">
            <input name="tier_name" defaultValue={t.name} placeholder="e.g. Grade 9 – 12" className="field-input" aria-label="Tier name" />
            <input name="tier_from" type="number" min={0} defaultValue={t.from} className="field-input" aria-label="From price" />
            <input name="tier_unit" defaultValue={t.unit} className="field-input" aria-label="Unit" />
            <button type="button" onClick={() => setTiers(tiers.filter((x) => x.key !== t.key))} className="grid size-11 place-items-center rounded-xl text-muted hover:bg-red-50 hover:text-red-600" aria-label="Remove tier"><Trash2 className="size-4" /></button>
            <input name="tier_description" defaultValue={t.description} placeholder="Description" className="field-input sm:col-span-4" aria-label="Description" />
          </div>
        ))}
        <button type="button" onClick={() => setTiers([...tiers, blank()])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700"><Plus className="size-4" /> Add tier</button>
      </div>
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  )
}

export function PoliciesForm({ v }: { v: PolicySettings }) {
  return (
    <ActionForm action={saveSettings} className="space-y-4">
      <Key k="policies" />
      <TextArea label="Safety statement" name="safety" rows={2} defaultValue={v.safety} />
      <TextArea label="Trial lesson policy" name="trial" rows={2} defaultValue={v.trial} />
      <TextArea label="Replacement policy" name="replacement" rows={2} defaultValue={v.replacement} />
      <TextArea label="Cancellation policy" name="cancellation" rows={2} defaultValue={v.cancellation} />
      <TextArea label="Refund policy" name="refund" rows={2} defaultValue={v.refund} />
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  )
}

export function HomeForm({ v }: { v: HomeSettings }) {
  return (
    <ActionForm action={saveSettings} className="space-y-4">
      <Key k="home" />
      <TextField label="Homepage headline" name="hero_title" defaultValue={v.hero_title} />
      <TextArea label="Homepage sub-heading" name="hero_subtitle" rows={2} defaultValue={v.hero_subtitle} />
      <TextField label="Announcement bar (optional)" name="announcement" defaultValue={v.announcement} hint="Shown at the top of every page, e.g. “Grade 12 exam prep groups now open”." />
      <p className="border-t border-ink/8 pt-4 text-sm font-semibold">Amharic version (shown when visitors choose አማርኛ)</p>
      <TextField label="Headline (Amharic)" name="hero_title_am" lang="am" defaultValue={v.hero_title_am} />
      <TextArea label="Sub-heading (Amharic)" name="hero_subtitle_am" lang="am" rows={2} defaultValue={v.hero_subtitle_am} />
      <TextField label="Announcement (Amharic, optional)" name="announcement_am" lang="am" defaultValue={v.announcement_am} hint="Leave empty to show the English announcement." />
      <TextField label="Headline (Afaan Oromoo)" name="hero_title_om" lang="om" defaultValue={v.hero_title_om} />
      <TextArea label="Sub-heading (Afaan Oromoo)" name="hero_subtitle_om" lang="om" rows={2} defaultValue={v.hero_subtitle_om} />
      <TextField label="Announcement (Afaan Oromoo, optional)" name="announcement_om" lang="om" defaultValue={v.announcement_om} hint="Leave empty to show the English announcement." />
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  )
}
