import type { Metadata } from 'next'
import { CalendarCheck, CreditCard, Gift, Heart, Home, ListChecks, Plus, ReceiptText, User, Users } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { DashboardShell } from '@/components/dashboard/shell'

export const metadata: Metadata = { title: 'Parent dashboard', robots: { index: false } }

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const [profile, { site }] = await Promise.all([requireRole(['parent']), getSettings()])
  return (
    <DashboardShell
      profile={profile}
      siteName={site.name}
      nav={[
        { href: '/parent', label: 'Overview', icon: <Home />, exact: true },
        { href: '/parent/requests', label: 'My requests', icon: <ListChecks /> },
        { href: '/parent/placements', label: 'Tutors & lessons', icon: <CalendarCheck /> },
        { href: '/parent/invoices', label: 'Invoices', icon: <ReceiptText /> },
        { href: '/request', label: 'New request', icon: <Plus /> },
        { href: '/parent/children', label: 'Children', icon: <Users /> },
        { href: '/parent/favorites', label: 'Saved tutors', icon: <Heart /> },
        { href: '/parent/payments', label: 'Payments', icon: <CreditCard /> },
        { href: '/parent/referrals', label: 'Refer a family', icon: <Gift /> },
        { href: '/parent/profile', label: 'My profile', icon: <User /> },
      ]}
    >
      {children}
    </DashboardShell>
  )
}
