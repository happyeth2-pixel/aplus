import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { AuthShell } from '@/components/site/auth-shell'
import { LoginForm } from '@/components/auth-forms'

export const metadata: Metadata = { title: 'Log in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; suspended?: string }> }) {
  const sp = await searchParams
  const profile = await getCurrentProfile()
  if (profile?.status === 'active') redirect(homeForRole(profile.role))
  return (
    <AuthShell title="Welcome back" subtitle="Log in with your phone number and password.">
      {sp.suspended && (
        <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">This account is suspended. Please contact our office.</p>
      )}
      <LoginForm next={sp.next} />
      <div className="mt-6 space-y-2 border-t border-ink/8 pt-6 text-center text-sm text-muted">
        <p>New parent? <Link href="/register" className="font-semibold text-brand-700 hover:underline">Create an account</Link></p>
        <p>Want to teach? <Link href="/become-a-tutor" className="font-semibold text-brand-700 hover:underline">Apply as a tutor</Link></p>
      </div>
    </AuthShell>
  )
}
