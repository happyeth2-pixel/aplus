'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { seeded } from './util'

/**
 * Rift transition between two sections. As you scroll, the upper section's colour
 * collapses into thin columns of pixels that tear open onto the next section, with a
 * few glowing cracks. One CSS variable is updated per frame; columns are pure CSS.
 */
export function Rift({ from, to, className, columns = 64, seed = 3 }: { from: string; to: string; className?: string; columns?: number; seed?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const r = seeded(seed)
  const cols = Array.from({ length: columns }, () => ({ k: 0.6 + r() * 1.6, crack: r() > 0.9 }))

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.style.setProperty('--p', '1'); return }
    let raf = 0
    const update = () => {
      raf = 0
      const rect = el.getBoundingClientRect()
      // 0 when the rift enters at the bottom of the screen, 1 when it reaches the top third
      const p = Math.min(1, Math.max(0, (innerHeight - rect.top) / (innerHeight * 0.75)))
      el.style.setProperty('--p', p.toFixed(3))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [])

  return (
    <div ref={ref} aria-hidden className={cn('relative h-28 overflow-hidden sm:h-36', className)} style={{ background: to, ['--p' as string]: 0 }}>
      <div className="absolute inset-0 flex">
        {cols.map((c, i) => (
          <span
            key={i}
            className="relative h-full flex-1 origin-top"
            style={{ background: from, transform: `scaleY(clamp(0, calc(1 - var(--p) * ${c.k.toFixed(2)}), 1))` }}
          >
            {c.crack && (
              <span
                className="absolute inset-x-0 bottom-0 h-6 translate-y-full bg-gradient-to-b from-gold-400 to-transparent"
                style={{ opacity: 'calc(1 - var(--p))' }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
