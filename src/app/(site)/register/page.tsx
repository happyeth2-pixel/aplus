import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { getBusinessSettings, getSettings } from '@/lib/settings'
import { money } from '@/lib/format'
import { AuthShell } from '@/components/site/auth-shell'
import { RegisterForm } from '@/components/auth-forms'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = { title: 'Create a parent account' }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [profile, { registration, site, pricing }, business, { ref }] = await Promise.all([getCurrentProfile(), getSettings(), getBusinessSettings(), searchParams])
  if (profile) redirect(homeForRole(profile.role))
  return (
    <AuthShell
      title="Create a parent account"
      subtitle={
        <>
          Optional — you can <Link href="/request" className="font-semibold text-brand-700 underline">request a tutor without an account</Link>. An account lets you save tutors, track requests and see payments.
        </>
      }
    >
      {registration.parent_registration_open ? (
        <>
          {registration.parent_fee_enabled && registration.parent_fee_amount > 0 && (
            <p className="mb-5 rounded-xl bg-gold-50 px-4 py-3 text-sm text-ink">
              A one-time registration fee of <strong>{money(registration.parent_fee_amount, pricing.currency)}</strong> applies. You can pay after creating your account.
            </p>
          )}
          <RegisterForm role="parent" referral={{ enabled: business.referral_enabled, code: ref?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) }} />
          <p className="mt-6 border-t border-ink/8 pt-6 text-center text-sm text-muted">
            Already have an account? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link>
          </p>
        </>
      ) : (
        <div className="text-center">
          <p className="text-muted">Online registration is closed right now. Please contact our office and we will help you.</p>
          <ContactButtons site={site} className="mt-6 justify-center" />
        </div>
      )}
    </AuthShell>
  )
}
