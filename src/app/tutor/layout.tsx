import type { Metadata } from 'next'
import { Briefcase, CalendarCheck, ClipboardList, CreditCard, Home, KeyRound, Wallet } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { DashboardShell } from '@/components/dashboard/shell'

export const metadata: Metadata = { title: 'Tutor dashboard', robots: { index: false } }

export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const [profile, { site }] = await Promise.all([requireRole(['tutor']), getSettings()])
  return (
    <DashboardShell
      profile={profile}
      siteName={site.name}
      nav={[
        { href: '/tutor', label: 'Overview', icon: <Home />, exact: true },
        { href: '/tutor/application', label: 'My profile & application', icon: <ClipboardList /> },
        { href: '/tutor/assignments', label: 'Assignments', icon: <Briefcase /> },
        { href: '/tutor/placements', label: 'Students & lessons', icon: <CalendarCheck /> },
        { href: '/tutor/earnings', label: 'Earnings', icon: <Wallet /> },
        { href: '/tutor/payments', label: 'Registration fee', icon: <CreditCard /> },
        { href: '/tutor/account', label: 'Account', icon: <KeyRound /> },
      ]}
    >
      {children}
    </DashboardShell>
  )
}
