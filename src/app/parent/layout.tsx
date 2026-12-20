import type { Metadata } from 'next'
import { CalendarCheck, CreditCard, Gift, Heart, Home, ListChecks, Plus, ReceiptText, User, Users } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { DashboardShell } from '@/components/dashboard/shell'
import { getDict } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Parent dashboard', robots: { index: false } }

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const [profile, { site }, { t: dict }] = await Promise.all([requireRole(['parent']), getSettings(), getDict()])
  const n = dict.parentNav
  return (
    <DashboardShell
      profile={profile}
      siteName={site.name}
      nav={[
        { href: '/parent', label: n.overview, short: dict.fx.home, icon: <Home />, exact: true, tab: true },
        { href: '/parent/requests', label: n.requests, icon: <ListChecks />, tab: true },
        { href: '/parent/placements', label: n.lessons, icon: <CalendarCheck />, tab: true },
        { href: '/parent/invoices', label: n.invoices, icon: <ReceiptText />, tab: true },
        { href: '/request', label: n.newRequest, icon: <Plus /> },
        { href: '/parent/children', label: n.children, icon: <Users /> },
        { href: '/parent/favorites', label: n.saved, icon: <Heart /> },
        { href: '/parent/payments', label: n.payments, icon: <CreditCard /> },
        { href: '/parent/referrals', label: n.refer, icon: <Gift /> },
        { href: '/parent/profile', label: n.profile, icon: <User /> },
      ]}
    >
      {children}
    </DashboardShell>
  )
}
