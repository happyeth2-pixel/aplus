'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Home, LayoutDashboard, Menu, Phone, Plus, Search, Sparkles, UserRound, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Logo } from './logo'
import { LanguageSwitch } from './language-switch'
import { WhatsAppIcon } from './contact'
import type { Dict, Locale } from '@/lib/i18n/dictionaries'

const NAV = [
  { href: '/tutors', key: 'tutors' },
  { href: '/schools', key: 'schools' },
  { href: '/how-it-works', key: 'how' },
  { href: '/pricing', key: 'pricing' },
] as const

const MORE = [
  { href: '/subjects', key: 'subjects' },
  { href: '/safety', key: 'safety' },
  { href: '/become-a-tutor', key: 'becomeTutor' },
] as const

export function Header({
  siteName,
  phoneHref,
  whatsappHref,
  dashboardHref,
  announcement,
  locale,
  t,
}: {
  siteName: string
  phoneHref: string | null
  phoneLabel?: string
  whatsappHref?: string | null
  dashboardHref: string | null
  announcement?: string
  locale: Locale
  t: Pick<Dict, 'common' | 'nav' | 'fx'>
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
  }, [open])

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')
  const accountHref = dashboardHref ?? '/login'

  return (
    <>
      {announcement && <div className="bg-gold-500 px-4 py-2 text-center text-sm font-semibold text-white">{announcement}</div>}

      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
        <div
          className={cn(
            'mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 rounded-full pr-2 pl-4 transition-all duration-500 sm:pl-5',
            scrolled ? 'bg-white/85 shadow-[0_8px_30px_-12px_rgba(15,30,46,0.25)] ring-1 ring-ink/5 backdrop-blur-xl' : 'bg-white/60 backdrop-blur-md',
          )}
        >
          <Logo name={siteName} tagline={false} />

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition',
                  isActive(item.href) ? 'bg-brand-700 text-white' : 'text-ink/70 hover:bg-ink/5 hover:text-ink',
                )}
              >
                {t.nav[item.key]}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <LanguageSwitch locale={locale} className="hidden sm:inline-grid" />
            <Link
              href={accountHref}
              aria-label={dashboardHref ? t.common.dashboard : t.common.login}
              className="hidden size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink lg:grid"
            >
              {dashboardHref ? <LayoutDashboard className="size-5" /> : <UserRound className="size-5" />}
            </Link>
            <Link href="/request" className="hidden h-11 items-center rounded-full bg-gold-500 px-5 text-sm font-bold whitespace-nowrap text-white shadow-md shadow-gold-500/30 transition hover:bg-gold-600 sm:inline-flex">
              {t.common.requestTutor}
            </Link>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full bg-brand-700 text-white lg:hidden"
              aria-label={open ? t.common.closeMenu : t.common.openMenu}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen menu (phones / tablets) */}
      <div
        className={cn(
          'fixed inset-0 z-30 flex flex-col bg-white px-6 pt-28 pb-28 transition-[opacity,visibility] duration-300 lg:hidden',
          open ? 'visible opacity-100' : 'invisible opacity-0',
        )}
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {[...NAV, ...MORE].map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${i * 45}ms` }}
              className={cn(
                'border-b border-ink/6 py-4 font-display text-3xl font-bold tracking-tight',
                isActive(item.href) ? 'text-gold-500' : 'text-brand-800',
                open && 'animate-fade-up',
              )}
            >
              {t.nav[item.key]}
            </Link>
          ))}
        </nav>
        <div className="mt-8">
          <LanguageSwitch locale={locale} className="text-sm" />
        </div>
      </div>

      {/* Bottom tab bar (phones) */}
      <nav
        aria-label="Quick"
        className="no-print fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 items-end rounded-[1.6rem] bg-white/95 px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-[0_10px_40px_-10px_rgba(15,30,46,0.35)] ring-1 ring-ink/5 backdrop-blur-xl sm:hidden"
      >
        <TabLink href="/" active={pathname === '/'} icon={<Home className="size-5" />} label={t.fx.home} onClick={() => setOpen(false)} />
        <TabLink href="/tutors" active={isActive('/tutors')} icon={<Search className="size-5" />} label={t.nav.tutors} onClick={() => setOpen(false)} />
        <Link href="/request" onClick={() => setOpen(false)} className="-mt-6 flex flex-col items-center gap-1" aria-label={t.common.requestTutor}>
          <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-gold-500 to-sun text-white shadow-lg shadow-gold-500/40 ring-4 ring-white">
            <Plus className="size-7" strokeWidth={2.6} />
          </span>
        </Link>
        {whatsappHref ? (
          <TabLink href={whatsappHref} external icon={<WhatsAppIcon className="size-5 text-[#25D366]" />} label="WhatsApp" />
        ) : phoneHref ? (
          <TabLink href={phoneHref} external icon={<Phone className="size-5" />} label={t.fx.call} />
        ) : (
          <TabLink href="/how-it-works" active={isActive('/how-it-works')} icon={<Sparkles className="size-5" />} label={t.fx.howShort} />
        )}
        <TabLink href={accountHref} active={isActive('/login') || isActive('/parent')} icon={<UserRound className="size-5" />} label={t.fx.account} onClick={() => setOpen(false)} />
      </nav>
    </>
  )
}

function TabLink({ href, icon, label, active = false, external = false, onClick }: { href: string; icon: React.ReactNode; label: string; active?: boolean; external?: boolean; onClick?: () => void }) {
  const cls = cn('flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition', active ? 'text-gold-500' : 'text-ink/55')
  const inner = (
    <>
      <span className={cn('grid h-7 w-12 place-items-center rounded-full transition', active && 'bg-gold-100')}>{icon}</span>
      <span className="max-w-full truncate px-1">{label}</span>
    </>
  )
  return external ? (
    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={cls}>{inner}</a>
  ) : (
    <Link href={href} onClick={onClick} className={cls} aria-current={active ? 'page' : undefined}>{inner}</Link>
  )
}
