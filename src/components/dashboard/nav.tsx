'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/cn'

const NAV_COLORS = ['#e5825a', '#2f9bff', '#10b5a0', '#ffb620', '#9b85e6', '#e0679a', '#82a2c3']

export interface NavItem {
  href: string
  label: string
  icon: React.ReactNode
  badge?: number
  exact?: boolean
}

export function SidebarNav({ items, header, footer }: { items: NavItem[]; header: React.ReactNode; footer?: React.ReactNode }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const list = (
    <nav aria-label="Dashboard" className="flex flex-col gap-0.5">
      {items.map((item, i) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + '/')
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              active ? 'bg-gradient-to-r from-white/15 to-white/[0.03] text-white' : 'text-brand-100/70 hover:bg-white/5 hover:text-white',
            )}
          >
            {active && <span className="absolute top-2 bottom-2 left-0 w-1 rounded-full bg-gold-400" aria-hidden />}
            <span
              className="grid size-7 place-items-center rounded-lg transition group-hover:scale-110 [&>svg]:size-4"
              style={{ background: `color-mix(in oklab, ${NAV_COLORS[i % NAV_COLORS.length]} ${active ? 90 : 28}%, transparent)`, color: active ? '#fff' : NAV_COLORS[i % NAV_COLORS.length] }}
              aria-hidden
            >
              {item.icon}
            </span>
            <span className="flex-1">{item.label}</span>
            {item.badge ? (
              <span className="rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold text-ink">{item.badge}</span>
            ) : null}
          </Link>
        )
      })}
    </nav>
  )

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-brand-950 bg-[radial-gradient(ellipse_at_top_left,rgb(58_101_141/0.45),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgb(208_106_66/0.25),transparent_55%)] p-4 lg:flex">
        <div className="px-2 pt-2 pb-6">{header}</div>
        <div className="flex-1 overflow-y-auto">{list}</div>
        {footer && <div className="border-t border-white/10 pt-4">{footer}</div>}
      </aside>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>
      <div className={cn('fixed inset-0 z-40 lg:hidden', open ? 'visible' : 'invisible')}>
        <div className={cn('absolute inset-0 bg-ink/50 transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <aside className={cn('absolute inset-y-0 left-0 flex w-72 flex-col bg-brand-950 p-4 transition-transform', open ? 'translate-x-0' : '-translate-x-full')}>
          <div className="flex items-center justify-between px-2 pt-2 pb-6">
            {header}
            <button type="button" onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{list}</div>
          {footer && <div className="border-t border-white/10 pt-4">{footer}</div>}
        </aside>
      </div>
    </>
  )
}
