'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { prefersReducedMotion, useVisible } from './util'

/**
 * A picture cut into a grid of tiles; tiles keep flipping to show the same spot of the
 * next picture, so the collage slowly turns over. Hovering a tile flips it immediately.
 */
export function TileCollage({ images, cols = 4, rows = 5, className, alt }: { images: string[]; cols?: number; rows?: number; className?: string; alt: string }) {
  const n = cols * rows
  const ref = useRef<HTMLDivElement>(null)
  const visible = useVisible(ref)
  const [tiles, setTiles] = useState(() => Array.from({ length: n }, () => ({ front: 0, back: 1 % images.length, flipped: false })))

  const flip = (i: number) =>
    setTiles((ts) =>
      ts.map((t, k) => {
        if (k !== i) return t
        const showing = t.flipped ? t.back : t.front
        const next = (showing + 1) % images.length
        return t.flipped ? { ...t, front: next, flipped: false } : { ...t, back: next, flipped: true }
      }),
    )

  useEffect(() => {
    if (!visible || prefersReducedMotion() || images.length < 2) return
    let k = 0
    const id = setInterval(() => {
      // sweep in a diagonal wave with some randomness
      const i = Math.random() < 0.6 ? (k++ * 7) % n : Math.floor(Math.random() * n)
      flip(i)
    }, 260)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, n, images.length])

  const face = (img: number, i: number): React.CSSProperties => ({
    backgroundImage: `url("${images[img]}")`,
    backgroundSize: `${cols * 100}% ${rows * 100}%`,
    backgroundPosition: `${((i % cols) / (cols - 1)) * 100}% ${(Math.floor(i / cols) / (rows - 1)) * 100}%`,
  })

  return (
    <div ref={ref} role="img" aria-label={alt} className={cn('grid gap-[3px]', className)} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {tiles.map((t, i) => (
        <div key={i} className="tile aspect-square" data-flip={t.flipped} onPointerEnter={() => flip(i)}>
          <div className="tile__inner relative size-full">
            <div className="tile__face absolute inset-0 rounded-[3px] bg-sand" style={face(t.front, i)} />
            <div className="tile__face tile__face--back absolute inset-0 rounded-[3px] bg-sand" style={face(t.back, i)} />
          </div>
        </div>
      ))}
    </div>
  )
}
