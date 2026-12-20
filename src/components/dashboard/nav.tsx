'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LayoutGrid, X } from 'lucide-react'
import { cn } from '@/lib/cn'

const NAV_COLORS = ['#f26b3a', '#2f9bff', '#10b5a0', '#ffb620', '#9b85e6', '#f43f7f', '#5fb0e6', '#e09a00']
const OPEN_EVENT = 'aplus:dash-menu'

export interface NavItem {
  href: string
  label: string
  icon: React.ReactNode
  badge?: number
  exact?: boolean
  /** Short label for the phone tab bar. */
  short?: string
  /** Show in the phone tab bar (max 4; defaults to the first four items). */
  tab?: boolean
}

function useActive() {
  const pathname = usePathname()
  return (item: NavItem) => {
    const path = item.href.split('?')[0]
    if (item.href.includes('?')) return false // filtered views (e.g. school requests) live under their parent item
    return item.exact ? pathname === path : pathname === path || pathname.startsWith(path + '/')
  }
}

/** Opens the full menu (phones / tablets). Rendered in the dashboard header. */
export function MenuButton({ label = 'Menu' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-700 pr-4 pl-3 text-sm font-bold text-white shadow-md shadow-brand-700/25 transition active:scale-95 lg:hidden"
      aria-label="Open menu"
    >
      <LayoutGrid className="size-4" /> {label}
    </button>
  )
}

/**
 * Dashboard navigation.
 * - Desktop (lg+): fixed colourful sidebar.
 * - Phones / tablets: bottom tab bar with the first four sections + "More", and a full-screen
 *   grid of every section. Both are rendered at the root of the page (never inside the sticky
 *   header) so nothing can clip or trap them.
 */
export function SidebarNav({ items, header, footer }: { items: NavItem[]; header: React.ReactNode; footer?: React.ReactNode }) {
  const isActive = useActive()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])
  // Close on navigation and lock page scroll while open.
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(false))
    return () => cancelAnimationFrame(id)
  }, [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const color = (i: number) => NAV_COLORS[i % NAV_COLORS.length]
  const pinned = items.filter((it) => it.tab)
  const tabs = (pinned.length ? pinned : items).slice(0, 4)
  const moreBadge = items.filter((it) => !tabs.includes(it)).reduce((n, it) => n + (it.badge ?? 0), 0)

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-brand-950 bg-[radial-gradient(ellipse_at_top_left,rgb(58_101_141/0.5),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgb(242_107_58/0.28),transparent_55%)] p-4 lg:flex">
        <div className="px-2 pt-2 pb-6">{header}</div>
        <nav aria-label="Dashboard" className="-mr-2 flex flex-1 flex-col gap-0.5 overflow-y-auto pr-2 [scrollbar-width:thin]">
          {items.map((item, i) => {
            const active = isActive(item)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition',
                  active ? 'bg-gradient-to-r from-white/15 to-white/[0.03] text-white' : 'text-brand-100/70 hover:bg-white/5 hover:text-white',
                )}
              >
                {active && <span className="absolute top-2 bottom-2 left-0 w-1 rounded-full bg-gold-400" aria-hidden />}
                <span
                  className="grid size-7 place-items-center rounded-lg transition group-hover:scale-110 [&>svg]:size-4"
                  style={{ background: `color-mix(in oklab, ${color(i)} ${active ? 90 : 26}%, transparent)`, color: active ? '#fff' : color(i) }}
                  aria-hidden
                >
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                {item.badge ? <span className="rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold text-ink">{item.badge}</span> : null}
              </Link>
            )
          })}
        </nav>
        {footer && <div className="mt-2 border-t border-white/10 pt-4">{footer}</div>}
      </aside>

      {/* ── Phone / tablet bottom tab bar ── */}
      <nav
        aria-label="Dashboard quick"
        className="no-print fixed inset-x-2 bottom-2 z-40 grid grid-cols-5 rounded-[1.4rem] bg-brand-950/95 px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-[0_12px_40px_-8px_rgba(10,25,40,0.55)] backdrop-blur-xl lg:hidden"
      >
        {tabs.map((item) => {
          const i = items.indexOf(item)
          const active = isActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn('relative flex flex-col items-center gap-0.5 rounded-2xl py-1 text-[10px] font-bold transition', active ? 'text-white' : 'text-white/55')}
            >
              <span
                className="grid h-8 w-12 place-items-center rounded-full transition [&>svg]:size-[18px]"
                style={active ? { background: color(i), color: '#fff' } : { color: color(i) }}
              >
                {item.icon}
              </span>
              <span className="max-w-full truncate px-0.5">{item.short ?? item.label.split(' ')[0]}</span>
              {item.badge ? <span className="absolute top-0 right-2 grid min-w-4 place-items-center rounded-full bg-gold-400 px-1 text-[9px] leading-4 font-bold text-ink">{item.badge}</span> : null}
            </Link>
          )
        })}
        <button type="button" onClick={() => setOpen(true)} className="relative flex flex-col items-center gap-0.5 rounded-2xl py-1 text-[10px] font-bold text-white/80" aria-label="All sections">
          <span className="grid h-8 w-12 place-items-center rounded-full bg-gradient-to-br from-gold-500 to-sun text-white shadow-md shadow-gold-500/30">
            <LayoutGrid className="size-[18px]" />
          </span>
          More
          {moreBadge ? <span className="absolute top-0 right-2 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] leading-4 font-bold text-white">{moreBadge}</span> : null}
        </button>
      </nav>

      {/* ── Full menu: every section as a colourful tile ── */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cn('no-print fixed inset-0 z-50 lg:hidden', open ? 'visible' : 'invisible')}
      >
        <div className={cn('absolute inset-0 bg-brand-950/60 backdrop-blur-sm transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[2rem] bg-brand-950 bg-[radial-gradient(ellipse_at_top_left,rgb(58_101_141/0.55),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgb(242_107_58/0.3),transparent_55%)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl transition-transform duration-300 ease-out',
            open ? 'translate-y-0' : 'translate-y-full',
          )}
        >
          <span className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/25" aria-hidden />
          <div className="flex items-center justify-between px-1 pb-4">
            {header}
            <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="All sections" className="grid grid-cols-3 gap-2.5 overflow-y-auto pb-4 sm:grid-cols-4">
            {items.map((item, i) => {
              const active = isActive(item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  style={{ animationDelay: open ? `${Math.min(i, 12) * 25}ms` : undefined }}
                  className={cn(
                    'relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl p-2 text-center text-[12px] leading-tight font-bold text-white transition active:scale-95',
                    active ? 'bg-white/20 ring-2 ring-gold-400' : 'bg-white/[0.07] hover:bg-white/[0.12]',
                    open && 'animate-fade-up',
                  )}
                >
                  <span className="grid size-11 place-items-center rounded-2xl text-white shadow-lg [&>svg]:size-5" style={{ background: `linear-gradient(135deg, ${color(i)}, color-mix(in oklab, ${color(i)} 60%, white))` }}>
                    {item.icon}
                  </span>
                  <span className="line-clamp-2">{item.label}</span>
                  {item.badge ? <span className="absolute top-2 right-2 rounded-full bg-gold-400 px-1.5 text-[10px] leading-4 font-bold text-ink">{item.badge}</span> : null}
                </Link>
              )
            })}
          </nav>
          {footer && <div className="border-t border-white/10 pt-3">{footer}</div>}
        </div>
      </div>
    </>
  )
}
