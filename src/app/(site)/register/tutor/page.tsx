import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BadgeCheck } from 'lucide-react'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { money } from '@/lib/format'
import { AuthShell } from '@/components/site/auth-shell'
import { RegisterForm } from '@/components/auth-forms'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = { title: 'Apply as a tutor' }

export default async function RegisterTutorPage() {
  const [profile, { registration, site, pricing }] = await Promise.all([getCurrentProfile(), getSettings()])
  if (profile) redirect(homeForRole(profile.role))
  const open = registration.tutor_applications_open && registration.tutor_self_registration
  return (
    <AuthShell
      title="Apply as a tutor"
      subtitle="Step 1 of 2: create your account. Next you will complete your profile and upload your documents."
      aside={
        <>
          <h2 className="text-3xl font-semibold">What you will need</h2>
          <ul className="mt-8 space-y-4 text-brand-50/90">
            {['A clear photo of yourself', 'National ID, Kebele ID, passport or student ID', 'Degree, diploma, transcript or student ID', 'A guarantor’s name and phone number'].map((t) => (
              <li key={t} className="flex items-center gap-3"><BadgeCheck className="size-5 text-gold-300" /> {t}</li>
            ))}
          </ul>
        </>
      }
    >
      {open ? (
        <>
          {registration.tutor_fee_enabled && registration.tutor_fee_amount > 0 && (
            <p className="mb-5 rounded-xl bg-gold-50 px-4 py-3 text-sm text-ink">
              Registration fee: <strong>{money(registration.tutor_fee_amount, pricing.currency)}</strong>, paid during your application.
            </p>
          )}
          <RegisterForm role="tutor" />
          <p className="mt-6 border-t border-ink/8 pt-6 text-center text-sm text-muted">
            Already applied? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link>
          </p>
        </>
      ) : (
        <div className="text-center">
          <p className="text-muted">
            {registration.tutor_applications_open
              ? 'Tutors are currently registered by our office. Please contact us to apply.'
              : 'Tutor applications are closed at the moment. Please check back later or contact our office.'}
          </p>
          <ContactButtons site={site} className="mt-6 justify-center" message={`Hello ${site.name}, I would like to apply as a tutor.`} />
        </div>
      )}
    </AuthShell>
  )
}
