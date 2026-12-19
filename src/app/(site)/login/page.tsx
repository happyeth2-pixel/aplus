import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { AuthShell } from '@/components/site/auth-shell'
import { LoginForm } from '@/components/auth-forms'
import { getDict } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Log in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; suspended?: string }> }) {
  const sp = await searchParams
  const [profile, { t: dict }] = await Promise.all([getCurrentProfile(), getDict()])
  const t = dict.auth
  if (profile?.status === 'active') redirect(homeForRole(profile.role))
  return (
    <AuthShell title={t.welcome} subtitle={t.loginSubtitle} t={t}>
      {sp.suspended && (
        <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{t.suspended}</p>
      )}
      <LoginForm next={sp.next} t={t} />
      <div className="mt-6 space-y-2 border-t border-ink/8 pt-6 text-center text-sm text-muted">
        <p>{t.newParent} <Link href="/register" className="font-semibold text-brand-700 hover:underline">{t.createAccount}</Link></p>
        <p>{t.wantTeach} <Link href="/become-a-tutor" className="font-semibold text-brand-700 hover:underline">{t.applyTutor}</Link></p>
      </div>
    </AuthShell>
  )
}
