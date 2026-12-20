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
        {eyebrow && <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-gold-600 uppercase">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-brand-800 sm:text-3xl">{title}</h1>
        <span className="mt-2 flex gap-1" aria-hidden>
          <span className="h-1.5 w-10 rounded-full bg-gold-500" /><span className="h-1.5 w-4 rounded-full bg-c3" /><span className="h-1.5 w-2 rounded-full bg-brand-500" />
        </span>
        {description && <p className="mt-2.5 max-w-2xl text-muted">{description}</p>}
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
    <div className="group relative flex h-full flex-col items-start gap-3 overflow-hidden rounded-3xl bg-white p-4 ring-1 ring-ink/8 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:flex-row sm:items-center sm:gap-4 sm:p-5">
      <span className="absolute -top-8 -right-8 size-24 rounded-full opacity-15 transition-transform duration-500 group-hover:scale-150" style={{ background: to }} aria-hidden />
      <div className="relative grid size-10 shrink-0 place-items-center rounded-2xl text-white shadow-md sm:size-12" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
        <Icon className="size-5 sm:size-6" aria-hidden />
      </div>
      <div className="relative min-w-0">
        <p className="font-display text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
        <p className="text-[13px] leading-tight text-muted sm:truncate sm:text-sm">{label}</p>
      </div>
    </div>
  )
  return href ? <Link href={href} className="block h-full rounded-3xl">{inner}</Link> : inner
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
          <h2 className="flex items-center gap-2 font-sans text-base font-bold text-ink">
            <span className="size-2 shrink-0 rounded-full bg-gradient-to-br from-gold-500 to-sun ring-4 ring-gold-100" aria-hidden />
            {title}
          </h2>
          {description && <p className="mt-0.5 pl-4 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

/**
 * Colourful welcome banner for dashboard home pages: greeting, a short line, and
 * a row of quick actions. Decorative shapes only — no data.
 */
export function DashHero({
  greeting,
  title,
  subtitle,
  actions,
  children,
}: {
  greeting?: string
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="relative mb-6 overflow-hidden rounded-[2rem] bg-brand-800 p-5 text-white shadow-[0_20px_50px_-20px_rgba(15,40,70,0.6)] sm:p-8">
      <span className="absolute -top-16 -right-10 size-56 rounded-full bg-gold-500/40 blur-3xl" aria-hidden />
      <span className="absolute -bottom-20 left-1/4 size-56 rounded-full bg-c3/30 blur-3xl" aria-hidden />
      <span className="absolute top-6 right-6 hidden size-28 rounded-full border-[14px] border-white/[0.06] sm:block" aria-hidden />
      <span className="absolute right-24 bottom-6 hidden size-10 rotate-12 rounded-xl bg-sun/80 sm:block" aria-hidden />
      <span className="absolute right-44 top-10 hidden size-4 rounded-full bg-c6 sm:block" aria-hidden />
      <span className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:18px_18px]" aria-hidden />
      <div className="relative">
        {greeting && <p className="mb-1 text-sm font-semibold text-white/70">{greeting}</p>}
        <h1 className="max-w-2xl font-display text-2xl leading-tight font-bold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-white/75">{subtitle}</p>}
        {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
        {children}
      </div>
    </section>
  )
}

const TILE_COLORS = ['#f26b3a', '#2f9bff', '#10b5a0', '#8b5cf6', '#e09a00', '#f43f7f']

/** Big, colourful shortcut tiles. */
export function QuickTiles({ items }: { items: { href: string; label: string; icon: LucideIcon; badge?: number }[] }) {
  return (
    <nav aria-label="Shortcuts" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map(({ href, label, icon: Icon, badge }, i) => {
        const c = TILE_COLORS[i % TILE_COLORS.length]
        return (
          <Link
            key={href}
            href={href}
            className="group relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white p-3.5 ring-1 ring-ink/6 transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98]"
          >
            <span className="absolute -right-6 -bottom-6 size-16 rounded-full opacity-15 transition-transform duration-500 group-hover:scale-[2.2]" style={{ background: c }} aria-hidden />
            <span className="relative grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-md" style={{ background: `linear-gradient(135deg, ${c}, color-mix(in oklab, ${c} 55%, white))` }}>
              <Icon className="size-5" />
            </span>
            <span className="relative min-w-0 text-sm leading-tight font-bold text-ink">{label}</span>
            {badge ? <span className="relative ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{badge}</span> : null}
          </Link>
        )
      })}
    </nav>
  )
}
