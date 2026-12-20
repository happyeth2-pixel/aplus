import type { Metadata } from 'next'
import { Briefcase, CalendarCheck, ClipboardList, CreditCard, Home, KeyRound, Wallet } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { createClient } from '@/lib/supabase/server'
import { DashboardShell } from '@/components/dashboard/shell'

export const metadata: Metadata = { title: 'Tutor dashboard', robots: { index: false } }

export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const [profile, { site }] = await Promise.all([requireRole(['tutor']), getSettings()])
  const supabase = await createClient()
  // Unpaid fees to the agency (0 if the schools migration has not run yet).
  const { count: fees } = await supabase.from('tutor_charges').select('id', { count: 'exact', head: true }).eq('status', 'open')
  return (
    <DashboardShell
      profile={profile}
      siteName={site.name}
      nav={[
        { href: '/tutor', label: 'Overview', short: 'Home', icon: <Home />, exact: true, tab: true },
        { href: '/tutor/application', label: 'My profile & application', short: 'Profile', icon: <ClipboardList /> },
        { href: '/tutor/assignments', label: 'Assignments', icon: <Briefcase /> },
        { href: '/tutor/placements', label: 'Students & lessons', short: 'Lessons', icon: <CalendarCheck />, tab: true },
        { href: '/tutor/earnings', label: 'Earnings', icon: <Wallet />, tab: true },
        { href: '/tutor/payments', label: 'Fees to A Plus', short: 'Fees', icon: <CreditCard />, badge: fees ?? 0, tab: true },
        { href: '/tutor/account', label: 'Account', icon: <KeyRound /> },
      ]}
    >
      {children}
    </DashboardShell>
  )
}
