'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { fitCanvas, prefersReducedMotion, useVisible } from './util'

const PALETTE = ['#2a5073', '#f26b3a', '#10b5a0', '#ffb620', '#8b5cf6', '#2f9bff']
// One sculpture per step, drawn in a 24×24 icon space: ask → call → home tutor → care.
type Shape = { paths: string[]; fill?: boolean; text?: string }
const SHAPES: Shape[] = [
  { paths: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'], text: '?' },
  { paths: ['M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z'] },
  { paths: ['M2 11 12 3l6 4.8V4h3v6.2l1 .8', 'M4.5 9.5V21h15V9.5', 'M9 19l3-8 3 8', 'M10 16.5h4', 'M17 12.5v3M15.5 14h3'] },
  { paths: ['M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'], fill: true },
]

function samplePoints(shape: Shape, w: number, h: number, n: number) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const size = Math.min(w, h) * 0.66
  const k = size / 24
  ctx.translate((w - size) / 2, (h - size) / 2)
  ctx.scale(k, k)
  ctx.strokeStyle = ctx.fillStyle = '#000'
  ctx.lineWidth = 2.6
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const d of shape.paths) {
    const path = new Path2D(d)
    if (shape.fill) ctx.fill(path)
    else ctx.stroke(path)
  }
  if (shape.text) {
    ctx.font = '800 9px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(shape.text, 12, 10)
  }
  const data = ctx.getImageData(0, 0, w, h).data
  const pts: [number, number][] = []
  const gap = 2
  for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) if (data[(y * w + x) * 4 + 3] > 128) pts.push([x, y])
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]] }
  return Array.from({ length: n }, (_, i) => pts[i % Math.max(1, pts.length)] ?? [w / 2, h / 2])
}

export function ParticleSteps({ steps, labels, compact = false }: { steps: { title: string; text: string }[]; labels?: { step: string }; compact?: boolean }) {
  const section = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const visible = useVisible(canvas)

  // Which step is in the middle of the screen
  useEffect(() => {
    const items = section.current?.querySelectorAll('[data-step]')
    if (!items) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { const i = Number((e.target as HTMLElement).dataset.step); activeRef.current = i; setActive(i) } }),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    items.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const c = canvas.current
    if (!c || !visible) return
    const reduce = prefersReducedMotion()
    let { ctx, width, height } = fitCanvas(c, 1.5)
    const N = width < 400 ? 700 : 1300
    const targets = SHAPES.map((s) => samplePoints(s, Math.round(width), Math.round(height), N))
    const ps = Array.from({ length: N }, (_, i) => ({
      x: Math.random() * width, y: Math.random() * height, vx: 0, vy: 0,
      r: 1 + Math.random() * 1.6, c: PALETTE[i % PALETTE.length],
    }))
    let shown = -1
    let mx = -999, my = -999
    const onMove = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }
    const onLeave = () => { mx = my = -999 }
    c.addEventListener('pointermove', onMove)
    c.addEventListener('pointerleave', onLeave)
    let raf = 0
    const loop = () => {
      const a = activeRef.current
      if (a !== shown) {
        // burst before reforming
        if (shown !== -1) ps.forEach((p) => { const ang = Math.random() * Math.PI * 2, f = 6 + Math.random() * 10; p.vx += Math.cos(ang) * f; p.vy += Math.sin(ang) * f })
        shown = a
      }
      const tgt = targets[a % targets.length]
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < N; i++) {
        const p = ps[i]
        const [tx, ty] = tgt[i]
        p.vx += (tx - p.x) * 0.012
        p.vy += (ty - p.y) * 0.012
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy
        if (d2 < 3600) { const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * 2.4; p.vy += (dy / d) * 2.4 }
        p.vx *= 0.86; p.vy *= 0.86
        p.x += p.vx; p.y += p.vy
        ctx.fillStyle = p.c
        ctx.fillRect(p.x, p.y, p.r * 1.4, p.r * 1.4)
      }
      if (!reduce) raf = requestAnimationFrame(loop)
    }
    if (reduce) { ps.forEach((p, i) => { [p.x, p.y] = targets[0][i] }); loop() } else raf = requestAnimationFrame(loop)
    const onResize = () => ({ ctx, width, height } = fitCanvas(c, 1.5))
    addEventListener('resize', onResize)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); c.removeEventListener('pointermove', onMove); c.removeEventListener('pointerleave', onLeave) }
  }, [visible])

  return (
    <div ref={section} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:h-[min(34rem,calc(100dvh-9rem))]">
        <div className="relative aspect-square w-full overflow-hidden rounded-[2rem] bg-white ring-1 ring-ink/8 lg:aspect-auto lg:h-full">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
          <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
          <p className="absolute bottom-5 left-6 font-display text-7xl font-bold text-brand-700/10 tabular-nums">{String(active + 1).padStart(2, '0')}</p>
        </div>
      </div>
      <ol className={cn('space-y-4', compact ? 'lg:space-y-[16vh] lg:py-[12vh]' : 'lg:space-y-[28vh] lg:py-[18vh]')}>
        {steps.map((s, i) => (
          <li
            key={s.title}
            data-step={i}
            className={cn(
              'rounded-3xl border p-6 transition-all duration-500 sm:p-7',
              active === i ? 'border-gold-300 bg-white shadow-lift' : 'border-transparent bg-white/50 opacity-60',
            )}
          >
            <span className="text-xs font-bold tracking-[0.2em] text-gold-600 uppercase">{labels?.step ?? 'Step'} {i + 1}</span>
            <h3 className="mt-2 text-2xl font-bold">{s.title}</h3>
            {!compact && <p className="mt-3 leading-relaxed text-muted">{s.text}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}
