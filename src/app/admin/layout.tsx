import type { Metadata } from 'next'
import {
  BookOpen,
  Banknote,
  BarChart3,
  Handshake,
  ReceiptText,
  ClipboardCheck,
  Coins,
  CreditCard,
  FileText,
  Gift,
  GraduationCap,
  History,
  Home,
  Inbox,
  Landmark,
  ListChecks,
  School,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { createClient } from '@/lib/supabase/server'
import { DashboardShell } from '@/components/dashboard/shell'
import type { NavItem } from '@/components/dashboard/nav'

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [profile, { site }] = await Promise.all([requireAdmin(), getSettings()])
  const supabase = await createClient()
  const [apps, reqs, pays, msgs, disputes, rewards, schoolReqs] = await Promise.all([
    supabase.from('tutors').select('id', { count: 'exact', head: true }).eq('application_status', 'pending'),
    supabase.from('tutoring_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('lessons').select('id', { count: 'exact', head: true }).eq('status', 'disputed').is('invoice_id', null),
    supabase.from('referrals').select('id', { count: 'exact', head: true }).eq('status', 'qualified'),
    supabase.from('tutoring_requests').select('id', { count: 'exact', head: true }).eq('status', 'new').eq('client_type', 'school'),
  ])
  const nav: NavItem[] = [
    { href: '/admin', label: 'Overview', short: 'Home', icon: <Home />, exact: true, tab: true },
    { href: '/admin/requests', label: 'Tutoring requests', short: 'Requests', icon: <ListChecks />, badge: reqs.count ?? 0, tab: true },
    { href: '/admin/requests?type=school', label: 'School requests', icon: <School />, badge: schoolReqs.count ?? 0 },
    { href: '/admin/applications', label: 'Tutor applications', icon: <ClipboardCheck />, badge: apps.count ?? 0 },
    { href: '/admin/tutors', label: 'Tutors', icon: <GraduationCap />, tab: true },
    { href: '/admin/parents', label: 'Parents', icon: <Users /> },
    { href: '/admin/placements', label: 'Placements & lessons', icon: <Handshake />, badge: disputes.count ?? 0 },
    { href: '/admin/invoices', label: 'Invoices', icon: <ReceiptText /> },
    { href: '/admin/payments', label: 'Payments', icon: <CreditCard />, badge: pays.count ?? 0, tab: true },
    { href: '/admin/fees', label: 'Tutor fees', icon: <Coins /> },
    { href: '/admin/payouts', label: 'Tutor payouts', icon: <Banknote /> },
    { href: '/admin/finance', label: 'Finance', icon: <BarChart3 /> },
    { href: '/admin/referrals', label: 'Referrals', icon: <Gift />, badge: rewards.count ?? 0 },
    { href: '/admin/payment-methods', label: 'Payment methods', icon: <Landmark /> },
    { href: '/admin/messages', label: 'Messages', icon: <Inbox />, badge: msgs.count ?? 0 },
    { href: '/admin/content', label: 'Website content', icon: <FileText /> },
    { href: '/admin/catalog', label: 'Subjects & areas', icon: <BookOpen /> },
    { href: '/admin/settings', label: 'Settings', icon: <Settings /> },
    ...(profile.role === 'super_admin' ? [{ href: '/admin/users', label: 'Administrators', icon: <ShieldCheck /> }] : []),
    { href: '/admin/audit', label: 'Audit log', icon: <History /> },
  ]
  return (
    <DashboardShell profile={profile} siteName={site.name} nav={nav}>
      {children}
    </DashboardShell>
  )
}
