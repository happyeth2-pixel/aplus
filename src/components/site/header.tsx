'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LayoutDashboard, Menu, Phone, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { buttonClass } from '@/components/ui/button'
import { Logo } from './logo'
import { LanguageSwitch } from './language-switch'
import type { Dict, Locale } from '@/lib/i18n/dictionaries'

const NAV = [
  { href: '/tutors', key: 'tutors' },
  { href: '/how-it-works', key: 'how' },
  { href: '/subjects', key: 'subjects' },
  { href: '/pricing', key: 'pricing' },
  { href: '/safety', key: 'safety' },
  { href: '/become-a-tutor', key: 'becomeTutor' },
] as const

export function Header({
  siteName,
  phoneHref,
  phoneLabel,
  dashboardHref,
  announcement,
  locale,
  t,
}: {
  siteName: string
  phoneHref: string | null
  phoneLabel: string
  dashboardHref: string | null
  announcement?: string
  locale: Locale
  t: Pick<Dict, 'common' | 'nav'>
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

  return (
    <>
      {announcement && (
        <div className="bg-brand-800 px-4 py-2 text-center text-sm text-brand-50">{announcement}</div>
      )}
      <header
        className={cn(
          'sticky top-0 z-40 transition-all duration-300',
          scrolled ? 'border-b border-ink/8 bg-cream/85 backdrop-blur-xl' : 'bg-transparent',
        )}
      >
        <div className="container-page flex h-18 items-center justify-between gap-6">
          <Logo name={siteName} />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-full px-3.5 py-2 text-sm font-medium transition',
                    active ? 'bg-brand-50 text-brand-700' : 'text-ink/75 hover:bg-ink/5 hover:text-ink',
                  )}
                >
                  {t.nav[item.key]}
                </Link>
              )
            })}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSwitch locale={locale} label={t.common.switchTo} />
            {phoneHref && (
              <a href={phoneHref} className="mr-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                <Phone className="size-4" /> {phoneLabel}
              </a>
            )}
            {dashboardHref ? (
              <Link href={dashboardHref} className={buttonClass('secondary', 'sm')}>
                <LayoutDashboard className="size-4" /> {t.common.dashboard}
              </Link>
            ) : (
              <Link href="/login" className={buttonClass('ghost', 'sm')}>{t.common.login}</Link>
            )}
            <Link href="/request" className={buttonClass('primary', 'sm')}>{t.common.requestTutor}</Link>
          </div>
          <div className="flex items-center lg:hidden">
          <LanguageSwitch locale={locale} label={t.common.switchTo} className="px-2.5" />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full hover:bg-ink/5 lg:hidden"
            aria-label={open ? t.common.closeMenu : t.common.openMenu}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={cn(
          'fixed inset-0 z-30 bg-cream pt-24 transition-all duration-300 lg:hidden',
          open ? 'visible opacity-100' : 'invisible opacity-0',
        )}
      >
        <nav aria-label="Mobile" className="container-page flex flex-col gap-1">
          {NAV.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${i * 40}ms` }}
              className={cn('rounded-2xl px-4 py-3.5 font-display text-2xl', open && 'animate-fade-up')}
            >
              {t.nav[item.key]}
            </Link>
          ))}
          <div className="mt-6 grid gap-3 border-t border-ink/10 pt-6">
            <Link href="/request" onClick={() => setOpen(false)} className={buttonClass('primary', 'lg')}>{t.common.requestTutor}</Link>
            {dashboardHref ? (
              <Link href={dashboardHref} onClick={() => setOpen(false)} className={buttonClass('secondary', 'lg')}>{t.common.myDashboard}</Link>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} className={buttonClass('secondary', 'lg')}>{t.common.login}</Link>
            )}
            {phoneHref && (
              <a href={phoneHref} className={buttonClass('ghost', 'lg')}><Phone className="size-5" /> {t.common.callNumber.replace('{phone}', phoneLabel)}</a>
            )}
          </div>
        </nav>
      </div>
    </>
  )
}
