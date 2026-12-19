import Link from 'next/link'
import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Tabs that link to ?status=… keeping the search query. */
export function StatusTabs({ base, current, tabs, q }: { base: string; current: string; tabs: { value: string; label: string; count?: number }[]; q?: string }) {
  return (
    <nav aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-2xl bg-white p-1 shadow-soft">
      {tabs.map((t) => {
        const params = new URLSearchParams()
        if (t.value) params.set('status', t.value)
        if (q) params.set('q', q)
        const href = `${base}${params.toString() ? `?${params}` : ''}`
        return (
          <Link
            key={t.value}
            href={href}
            aria-current={current === t.value ? 'page' : undefined}
            className={cn('rounded-xl px-3.5 py-2 text-sm font-medium transition', current === t.value ? 'bg-ink text-white' : 'text-muted hover:text-ink')}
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-sand/40">
            <tr className="text-left text-xs tracking-wide text-muted uppercase">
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
