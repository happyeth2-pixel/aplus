/**
 * Small, dependency-free SVG charts (server-rendered, CSS-animated).
 * Categorical order is fixed (validated: CVD-separable on white). Text always uses ink colours;
 * colour only marks identity. Every mark has a hover label and a <title> for screen readers.
 */
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const SERIES = ['#22568a', '#f26b3a', '#10b5a0', '#8b5cf6', '#e09a00', '#f43f7f'] as const

export type Point = { label: string; value: number }

const nice = (max: number) => {
  if (max <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(max))
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max) ?? max
}

export function ChartCard({ title, value, sub, children, className, accent = SERIES[0] }: { title: string; value?: ReactNode; sub?: ReactNode; children: ReactNode; className?: string; accent?: string }) {
  return (
    <section className={cn('relative overflow-hidden rounded-3xl bg-white p-5 ring-1 ring-ink/8 sm:p-6', className)}>
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-sm font-bold text-muted">{title}</h2>
          {value !== undefined && <p className="mt-1 font-display text-3xl font-bold text-ink">{value}</p>}
          {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** Vertical bars, one series. */
export function BarChart({ data, color = SERIES[0], format = String, height = 180 }: { data: Point[]; color?: string; format?: (n: number) => string; height?: number }) {
  const W = 320, H = height, pad = { t: 22, b: 22, l: 4, r: 4 }
  const max = nice(Math.max(0, ...data.map((d) => d.value)))
  const bw = (W - pad.l - pad.r) / Math.max(1, data.length)
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  const empty = data.every((d) => d.value === 0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={data.map((d) => `${d.label}: ${format(d.value)}`).join(', ')}>
      {[0.5, 1].map((f) => (
        <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="currentColor" className="text-ink/8" strokeDasharray="3 4" />
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="currentColor" className="text-ink/15" />
      {data.map((d, i) => {
        const x = pad.l + i * bw + bw * 0.18
        const w = bw * 0.64
        const top = y(d.value)
        const h = Math.max(d.value > 0 ? 3 : 0, y(0) - top)
        const last = i === data.length - 1
        return (
          <g key={d.label} className="group">
            <title>{`${d.label}: ${format(d.value)}`}</title>
            <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
            <path
              className="chart-bar transition-opacity group-hover:opacity-80"
              style={{ ['--i' as string]: i }}
              d={h > 0 ? `M${x},${y(0)} V${y(0) - h + 4} q0,-4 4,-4 h${w - 8} q4,0 4,4 V${y(0)} Z` : ''}
              fill={color}
            />
            <text x={x + w / 2} y={y(0) - h - 6} textAnchor="middle" className={cn('fill-ink text-[10px] font-bold transition-opacity', last && !empty ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>
              {format(d.value)}
            </text>
            <text x={x + w / 2} y={H - 6} textAnchor="middle" className="fill-muted text-[10px]">{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Line + soft area, one series. */
export function AreaChart({ data, color = SERIES[1], format = String, height = 180, id }: { data: Point[]; color?: string; format?: (n: number) => string; height?: number; id: string }) {
  const W = 320, H = height, pad = { t: 22, b: 22, l: 8, r: 8 }
  const max = nice(Math.max(0, ...data.map((d) => d.value)))
  const x = (i: number) => pad.l + (data.length > 1 ? (i * (W - pad.l - pad.r)) / (data.length - 1) : (W - pad.l - pad.r) / 2)
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ')
  const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`
  const last = data[data.length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={data.map((d) => `${d.label}: ${format(d.value)}`).join(', ')}>
      <defs>
        <linearGradient id={`g-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.5, 1].map((f) => (
        <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="currentColor" className="text-ink/8" strokeDasharray="3 4" />
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="currentColor" className="text-ink/15" />
      <path d={area} fill={`url(#g-${id})`} className="animate-fade-in" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="chart-draw" style={{ ['--len' as string]: 1200 }} />
      {data.map((d, i) => (
        <g key={d.label} className="group">
          <title>{`${d.label}: ${format(d.value)}`}</title>
          <rect x={x(i) - 20} y={pad.t} width={40} height={H - pad.t - pad.b} fill="transparent" />
          <line x1={x(i)} x2={x(i)} y1={pad.t} y2={y(0)} stroke="currentColor" className="text-ink/15 opacity-0 group-hover:opacity-100" />
          <circle cx={x(i)} cy={y(d.value)} r="4.5" fill={color} stroke="white" strokeWidth="2" className={i === data.length - 1 ? '' : 'opacity-0 group-hover:opacity-100'} />
          <text x={x(i)} y={y(d.value) - 10} textAnchor="middle" className={cn('fill-ink text-[10px] font-bold', d === last ? '' : 'opacity-0 group-hover:opacity-100')}>{format(d.value)}</text>
          <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted text-[10px]">{d.label}</text>
        </g>
      ))}
    </svg>
  )
}

/** Donut with a legend that carries every label and value (identity never by colour alone). */
export function Donut({ data, center, centerLabel }: { data: { label: string; value: number }[]; center: ReactNode; centerLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const R = 52, C = 2 * Math.PI * R, gap = total > 0 && data.filter((d) => d.value).length > 1 ? 3 : 0
  let acc = 0
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="size-36 shrink-0 -rotate-90" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}`).join(', ')}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="currentColor" strokeWidth="16" className="text-ink/6" />
        {total > 0 &&
          data.map((d, i) => {
            const len = (d.value / total) * C
            const el = d.value ? (
              <circle
                key={d.label}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={SERIES[i % SERIES.length]}
                strokeWidth="16"
                strokeDasharray={`${Math.max(0, len - gap)} ${C}`}
                strokeDashoffset={-acc}
                className="chart-ring transition-[stroke-width] hover:[stroke-width:20]"
                style={{ ['--i' as string]: i }}
              >
                <title>{`${d.label}: ${d.value}`}</title>
              </circle>
            ) : null
            acc += len
            return el
          })}
        <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}>
          <text x="70" y="70" textAnchor="middle" className="fill-ink font-display text-[26px] font-bold">{center}</text>
          <text x="70" y="88" textAnchor="middle" className="fill-muted text-[9px] font-semibold uppercase">{centerLabel}</text>
        </g>
      </svg>
      <ul className="min-w-40 flex-1 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: SERIES[i % SERIES.length] }} aria-hidden />
            <span className="flex-1 text-ink/75">{d.label}</span>
            <span className="font-bold text-ink tabular-nums">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Ranked horizontal bars (top N), single hue so rank isn't mistaken for identity. */
export function RankBars({ data, color = SERIES[2], format = String }: { data: Point[]; color?: string; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label} title={`${d.label}: ${format(d.value)}`}>
          <div className="flex justify-between text-sm">
            <span className="font-medium text-ink/80">{d.label}</span>
            <span className="font-bold text-ink tabular-nums">{format(d.value)}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/6">
            <div className="chart-hbar h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: color, ['--i' as string]: i }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Helpers to bucket rows into the last N months. */
export function lastMonths(n: number) {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString('en', { month: 'short' }), start: d }
  })
}
export function bucketByMonth<T>(rows: T[], months: ReturnType<typeof lastMonths>, date: (r: T) => string, value: (r: T) => number = () => 1): Point[] {
  const sums = new Map(months.map((m) => [m.key, 0]))
  for (const r of rows) {
    const d = new Date(date(r))
    const k = `${d.getFullYear()}-${d.getMonth()}`
    if (sums.has(k)) sums.set(k, sums.get(k)! + value(r))
  }
  return months.map((m) => ({ label: m.label, value: sums.get(m.key)! }))
}
