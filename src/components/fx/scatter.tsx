'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { prefersReducedMotion, seeded, useVisible } from './util'

/**
 * Adey Abeba daisies and letters (Ge'ez, Latin, maths) that sit in front of and behind a
 * headline and scatter away from the cursor, then spring back. Pure DOM transforms.
 */
const GLYPHS = ['ሀ', 'A+', 'π', 'ቁ', '√', 'Ω', '∑', 'ፊ', 'abc', '÷', 'ሐ', '%', 'x²', 'ለ']
const COLORS = ['#2a5073', '#f26b3a', '#10b5a0', '#ffb620', '#8b5cf6', '#f43f7f', '#2f9bff']

type Item = { kind: 'flower' | 'glyph'; x: number; y: number; size: number; rot: number; color: string; text: string; front: boolean; depth: number }

function makeItems(count: number, seed: number): Item[] {
  const r = seeded(seed)
  return Array.from({ length: count }, (_, i) => {
    const flower = i % 3 === 0
    // Keep a calmer band in the middle where the headline sits
    let x = r() * 100
    const y = r() * 100
    if (x > 18 && x < 70 && y > 25 && y < 75) x = x < 44 ? x - 18 : x + 30
    return {
      kind: flower ? 'flower' : 'glyph',
      x: Math.max(2, Math.min(96, x)),
      y: Math.max(4, Math.min(94, y)),
      size: flower ? 22 + r() * 30 : 16 + r() * 22,
      rot: r() * 360,
      color: COLORS[Math.floor(r() * COLORS.length)],
      text: GLYPHS[i % GLYPHS.length],
      front: r() > 0.55,
      depth: 0.4 + r() * 0.8,
    }
  })
}

function Daisy({ size }: { size: number }) {
  // Adey Abeba: yellow petals, warm centre
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      {Array.from({ length: 10 }).map((_, i) => (
        <ellipse key={i} cx="20" cy="9" rx="3.6" ry="8.2" fill="#f3c33b" transform={`rotate(${i * 36} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="5.2" fill="#8a4b1f" />
      <circle cx="18.6" cy="18.6" r="1.6" fill="#b66a32" />
    </svg>
  )
}

export function Scatter({ className, count = 22, seed = 7, layer }: { className?: string; count?: number; seed?: number; layer: 'front' | 'back' }) {
  const ref = useRef<HTMLDivElement>(null)
  const visible = useVisible(ref)
  const items = makeItems(count, seed).filter((it) => (layer === 'front' ? it.front : !it.front))

  useEffect(() => {
    const host = ref.current?.parentElement
    const root = ref.current
    if (!host || !root || !visible || prefersReducedMotion()) return
    const els = Array.from(root.children) as HTMLElement[]
    const state = els.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }))
    let mx = -9999, my = -9999
    let raf = 0
    let t = 0
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      mx = e.clientX - r.left
      my = e.clientY - r.top
    }
    const onLeave = () => { mx = my = -9999 }
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', onLeave)
    const hostRect = () => host.getBoundingClientRect()
    let rect = hostRect()
    const onResize = () => (rect = hostRect())
    addEventListener('resize', onResize)

    const loop = () => {
      t += 0.016
      els.forEach((el, i) => {
        const it = items[i]
        const s = state[i]
        const bx = (it.x / 100) * rect.width, by = (it.y / 100) * rect.height
        const dx = bx + s.x - mx, dy = by + s.y - my
        const d = Math.hypot(dx, dy) || 1
        const R = 170
        if (d < R) {
          const f = ((R - d) / R) ** 2 * 7 * it.depth
          s.vx += (dx / d) * f
          s.vy += (dy / d) * f
        }
        // spring home + gentle bob
        s.vx += -s.x * 0.04
        s.vy += -s.y * 0.04 + Math.sin(t * 1.3 + i) * 0.02
        s.vx *= 0.86
        s.vy *= 0.86
        s.x += s.vx
        s.y += s.vy
        el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) rotate(${(it.rot + s.x * 0.8).toFixed(1)}deg)`
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      removeEventListener('resize', onResize)
    }
    // items are derived from props only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  return (
    <div ref={ref} aria-hidden className={cn('pointer-events-none absolute inset-0', layer === 'front' ? 'z-20' : 'z-0', className)}>
      {items.map((it, i) => (
        <span
          key={i}
          className="absolute block will-change-transform select-none"
          style={{
            left: `${it.x}%`,
            top: `${it.y}%`,
            transform: `rotate(${it.rot}deg)`,
            color: it.color,
            fontSize: it.size,
            opacity: layer === 'back' ? 0.55 : 0.95,
            filter: layer === 'back' ? 'blur(0.5px)' : undefined,
          }}
        >
          {it.kind === 'flower' ? <Daisy size={it.size} /> : <span className="font-display font-bold">{it.text}</span>}
        </span>
      ))}
    </div>
  )
}
