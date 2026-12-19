import Link from 'next/link'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

const tones = {
  green: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  amber: 'bg-gold-50 text-gold-600 ring-gold-500/30',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  gray: 'bg-ink/5 text-muted ring-ink/10',
  dark: 'bg-ink text-white ring-ink',
} as const
export type Tone = keyof typeof tones

export function Badge({ tone = 'gray', children, className }: { tone?: Tone | string; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap', tones[(tone as Tone) in tones ? (tone as Tone) : 'gray'], className)}>
      {children}
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center rounded-2xl border border-dashed border-ink/15 bg-white/60 px-6 py-14 text-center', className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="size-7" aria-hidden />
      </div>
      <h3 className="font-sans text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Pagination({
  page,
  total,
  pageSize,
  hrefFor,
}: {
  page: number
  total: number
  pageSize: number
  hrefFor: (page: number) => string
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  const nums: (number | '…')[] = []
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i)
    else if (nums[nums.length - 1] !== '…') nums.push('…')
  }
  const item = 'grid size-10 place-items-center rounded-full text-sm font-medium transition'
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={cn(item, 'hover:bg-ink/5')} aria-label="Previous page"><ChevronLeft className="size-4" /></Link>
      ) : (
        <span className={cn(item, 'opacity-30')} aria-hidden><ChevronLeft className="size-4" /></span>
      )}
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`e${i}`} className="px-1 text-muted">…</span>
        ) : (
          <Link
            key={n}
            href={hrefFor(n)}
            aria-current={n === page ? 'page' : undefined}
            className={cn(item, n === page ? 'bg-ink text-white' : 'hover:bg-ink/5')}
          >
            {n}
          </Link>
        ),
      )}
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className={cn(item, 'hover:bg-ink/5')} aria-label="Next page"><ChevronRight className="size-4" /></Link>
      ) : (
        <span className={cn(item, 'opacity-30')} aria-hidden><ChevronRight className="size-4" /></span>
      )}
    </nav>
  )
}

export function Avatar({ src, name, size = 48, className }: { src?: string | null; name: string; size?: number; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} width={size} height={size} loading="lazy" className={cn('shrink-0 rounded-full object-cover', className)} style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-800 font-display font-semibold text-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  )
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

const STAT_TONES = {
  green: ['#10b5a0', '#5fe0c9'],
  amber: ['#f26b3a', '#ffb620'],
  blue: ['#2f6eaa', '#2f9bff'],
  red: ['#f43f7f', '#ff8fb3'],
} as const

export function StatCard({ label, value, icon: Icon, href, tone = 'green' }: { label: string; value: ReactNode; icon: LucideIcon; href?: string; tone?: 'green' | 'amber' | 'blue' | 'red' }) {
  const [from, to] = STAT_TONES[tone]
  const inner = (
    <div className="group relative flex items-center gap-4 overflow-hidden rounded-3xl bg-white p-5 ring-1 ring-ink/8 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <span className="absolute -top-8 -right-8 size-24 rounded-full opacity-15 transition-transform duration-500 group-hover:scale-150" style={{ background: to }} aria-hidden />
      <div className="relative grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-md" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
        <Icon className="size-6" aria-hidden />
      </div>
      <div className="relative min-w-0">
        <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
        <p className="truncate text-sm text-muted">{label}</p>
      </div>
    </div>
  )
  return href ? <Link href={href} className="block rounded-3xl">{inner}</Link> : inner
}

export function DefinitionList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-ink/8">
      {items.map(([k, v]) => (
        <div key={k} className="grid grid-cols-3 gap-4 py-2.5 text-sm">
          <dt className="text-muted">{k}</dt>
          <dd className="col-span-2 font-medium break-words">{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Section({ title, description, children, actions, className }: { title: string; description?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={cn('card p-5 sm:p-6', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
