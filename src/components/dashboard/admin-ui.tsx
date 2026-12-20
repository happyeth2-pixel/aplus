import Link from 'next/link'
import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Tabs that link to ?status=… keeping the search query. */
export function StatusTabs({ base, current, tabs, q, extra }: { base: string; current: string; tabs: { value: string; label: string; count?: number }[]; q?: string; extra?: Record<string, string> }) {
  return (
    <nav aria-label="Filter by status" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:rounded-2xl sm:bg-white sm:p-1 sm:shadow-soft">
      {tabs.map((t) => {
        const params = new URLSearchParams()
        if (t.value) params.set('status', t.value)
        if (q) params.set('q', q)
        for (const [k, v] of Object.entries(extra ?? {})) params.set(k, v)
        const href = `${base}${params.toString() ? `?${params}` : ''}`
        return (
          <Link
            key={t.value}
            href={href}
            aria-current={current === t.value ? 'page' : undefined}
            className={cn('shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition', current === t.value ? 'bg-brand-700 text-white shadow-md shadow-brand-700/20' : 'bg-white text-muted ring-1 ring-ink/8 hover:text-ink sm:bg-transparent sm:ring-0')}
          >
            {t.label}
            {t.count !== undefined && <span className="ml-1.5 opacity-60">{t.count}</span>}
          </Link>
        )
      })}
    </nav>
  )
}

export function SearchBox({ action, q, placeholder, hidden }: { action: string; q?: string; placeholder: string; hidden?: Record<string, string | undefined> }) {
  return (
    <form action={action} method="get" role="search" className="relative w-full sm:w-72">
      {hidden && Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <input name="q" defaultValue={q} placeholder={placeholder} className="field-input pl-10" aria-label="Search" />
    </form>
  )
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className="card overflow-hidden">
      {/* Phones: each row becomes a compact two-column card. Larger screens: a normal table. */}
      <div className="sm:overflow-x-auto">
        <table className="w-full text-sm max-sm:block max-sm:[&_tbody]:block max-sm:[&_td]:block max-sm:[&_td]:p-0 max-sm:[&_td:first-child]:col-span-2 max-sm:[&_td:first-child]:text-base max-sm:[&_td:empty]:hidden max-sm:[&_tr]:grid max-sm:[&_tr]:grid-cols-2 max-sm:[&_tr]:items-center max-sm:[&_tr]:gap-x-3 max-sm:[&_tr]:gap-y-2 max-sm:[&_tr]:p-4 sm:min-w-[720px]">
          <thead className="bg-gradient-to-r from-gold-50 via-sand/50 to-c3/10 max-sm:sr-only">
            <tr className="text-left text-xs tracking-wide text-ink/55 uppercase">
              {head.map((h, i) => (
                <th key={i} className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/6">{children}</tbody>
        </table>
      </div>
      {empty}
    </div>
  )
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn('px-4 py-3 align-middle', className)}>{children}</td>
}

/** Escape characters that have meaning in PostgREST filter strings. */
export function cleanSearch(q?: string) {
  return (q ?? '').replace(/[%,()*\\]/g, ' ').trim().slice(0, 60)
}

export function pageFrom(sp: { page?: string }) {
  const n = Number(sp.page)
  return Number.isInteger(n) && n > 0 ? n : 1
}
