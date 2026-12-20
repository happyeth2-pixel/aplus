import Link from 'next/link'
import { Bell, ExternalLink, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/actions/auth'
import { markNotificationsRead } from '@/app/actions/parent'
import { timeAgo } from '@/lib/format'
import { Avatar } from '@/components/ui/misc'
import { LogoMark } from '@/components/site/logo'
import type { Notification, Profile } from '@/lib/types'
import { MenuButton, SidebarNav, type NavItem } from './nav'

const ROLE_LABEL = { super_admin: 'Super admin', admin: 'Administrator', tutor: 'Tutor', parent: 'Parent' } as const

export async function DashboardShell({
  profile,
  nav,
  siteName,
  children,
}: {
  profile: Profile
  nav: NavItem[]
  siteName: string
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(8)
  const notifications = (data ?? []) as Notification[]
  const unread = notifications.filter((n) => !n.read_at).length

  const header = (
    <Link href="/" className="flex items-center gap-2.5">
      <LogoMark light className="h-8" />
      <span className="font-display text-lg font-semibold text-white">{siteName}</span>
    </Link>
  )
  const footer = (
    <div className="space-y-1">
      <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-100/70 hover:bg-white/5 hover:text-white">
        <ExternalLink className="size-[18px]" /> View website
      </Link>
      <form action={logout}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-100/70 hover:bg-white/5 hover:text-white">
          <LogOut className="size-[18px]" /> Log out
        </button>
      </form>
    </div>
  )

  return (
    <div className="min-h-dvh bg-[#f7f4ee] bg-[radial-gradient(60rem_30rem_at_100%_-10%,rgb(242_107_58/0.10),transparent_60%),radial-gradient(50rem_30rem_at_0%_0%,rgb(47_110_170/0.10),transparent_60%),radial-gradient(40rem_30rem_at_50%_110%,rgb(16_181_160/0.08),transparent_60%)] bg-fixed">
      {/* Sidebar, phone tab bar and full menu live here, outside the sticky header. */}
      <SidebarNav items={nav} header={header} footer={footer} />
      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-ink/6 bg-[#f7f4ee] px-3 sm:gap-3 sm:px-6 lg:px-8">
          <MenuButton />
          <Link href="/" className="ml-1 flex items-center gap-2 lg:hidden" aria-label={`${siteName} website`}>
            <LogoMark className="h-8" />
          </Link>
          <div className="flex-1" />
          <details className="group relative">
            <summary className="relative grid size-10 cursor-pointer list-none place-items-center rounded-full hover:bg-ink/5" aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}>
              <Bell className="size-5" />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-red-600 text-[10px] font-bold text-white">{unread}</span>}
            </summary>
            <div className="absolute right-0 z-30 mt-2 w-[min(92vw,22rem)] overflow-hidden rounded-2xl border border-ink/8 bg-white shadow-lift">
              <div className="flex items-center justify-between border-b border-ink/8 px-4 py-3">
                <p className="text-sm font-semibold">Notifications</p>
                {unread > 0 && (
                  <form action={markNotificationsRead}>
                    <button className="text-xs font-medium text-brand-700 hover:underline">Mark all read</button>
                  </form>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted">No notifications yet.</p>
              ) : (
                <ul className="max-h-96 divide-y divide-ink/6 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <Link href={n.link ?? '#'} className={`block px-4 py-3 hover:bg-sand/40 ${n.read_at ? '' : 'bg-brand-50/50'}`}>
                        <p className="text-sm font-semibold">{n.title}</p>
                        {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{n.body}</p>}
                        <p className="mt-1 text-xs text-muted">{timeAgo(n.created_at)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
          <div className="flex items-center gap-3">
            <Avatar name={profile.full_name} size={36} className="ring-2 ring-gold-400 ring-offset-2 ring-offset-[#f7f4ee]" />
            <div className="hidden text-sm leading-tight sm:block">
              <p className="font-semibold">{profile.full_name}</p>
              <p className="text-xs text-muted">{ROLE_LABEL[profile.role]}</p>
            </div>
          </div>
        </header>
        <main id="main" className="px-4 pt-6 pb-32 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">{children}</main>
      </div>
    </div>
  )
}
