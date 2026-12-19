import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { getBusinessSettings, getSettings } from '@/lib/settings'
import { money } from '@/lib/format'
import { AuthShell } from '@/components/site/auth-shell'
import { RegisterForm } from '@/components/auth-forms'
import { ContactButtons } from '@/components/site/contact'
import { getDict } from '@/lib/i18n/server'
import { fmt } from '@/lib/i18n/dictionaries'

export const metadata: Metadata = { title: 'Create a parent account' }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [profile, { registration, site, pricing }, business, { ref }, { locale, t: dict }] = await Promise.all([getCurrentProfile(), getSettings(), getBusinessSettings(), searchParams, getDict()])
  const t = dict.auth
  if (profile) redirect(homeForRole(profile.role))
  return (
    <AuthShell
      title={t.registerTitle}
      t={t}
      subtitle={
        locale === 'am' ? (
          <>{t.registerSubtitle} <Link href="/request" className="font-semibold text-brand-700 underline">{dict.common.requestTutor}</Link></>
        ) : (
        <>
          Optional — you can <Link href="/request" className="font-semibold text-brand-700 underline">request a tutor without an account</Link>. An account lets you save tutors, track requests and see payments.
        </>
        )
      }
    >
      {registration.parent_registration_open ? (
        <>
          {registration.parent_fee_enabled && registration.parent_fee_amount > 0 && (
            <p className="mb-5 rounded-xl bg-gold-50 px-4 py-3 text-sm text-ink">
              {fmt(t.feeNote, { amount: money(registration.parent_fee_amount, pricing.currency) })}
            </p>
          )}
          <RegisterForm role="parent" t={t} referral={{ enabled: business.referral_enabled, code: ref?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) }} />
          <p className="mt-6 border-t border-ink/8 pt-6 text-center text-sm text-muted">
            {t.haveAccount} <Link href="/login" className="font-semibold text-brand-700 hover:underline">{dict.common.login}</Link>
          </p>
        </>
      ) : (
        <div className="text-center">
          <p className="text-muted">{t.closed}</p>
          <ContactButtons site={site} className="mt-6 justify-center" t={dict.common} />
        </div>
      )}
    </AuthShell>
  )
}
