import type { Metadata } from 'next'
import Link from 'next/link'
import { getSettings } from '@/lib/settings'
import { AuthShell } from '@/components/site/auth-shell'
import { ContactButtons } from '@/components/site/contact'

export const metadata: Metadata = { title: 'Forgot password', robots: { index: false } }

export default async function ForgotPasswordPage() {
  const { site } = await getSettings()
  return (
    <AuthShell title="Forgot your password?" subtitle="We do not use SMS or email codes. Our office resets passwords after confirming who you are.">
      <ol className="space-y-3 text-sm text-muted">
        <li><strong className="text-ink">1.</strong> Call or WhatsApp our office from the phone number you registered with.</li>
        <li><strong className="text-ink">2.</strong> Our staff will confirm your identity and give you a temporary password.</li>
        <li><strong className="text-ink">3.</strong> Log in and change your password from your dashboard.</li>
      </ol>
      <ContactButtons site={site} className="mt-6" message={`Hello ${site.name}, I forgot my password. My registered phone number is this one.`} />
      <p className="mt-6 border-t border-ink/8 pt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">Back to log in</Link>
      </p>
    </AuthShell>
  )
}
