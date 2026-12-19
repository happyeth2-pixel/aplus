'use client'

import Image, { type StaticImageData } from 'next/image'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { fitCanvas, prefersReducedMotion } from './util'

/**
 * A photo that first appears as a grid of glowing dots, then sharpens into the real image.
 * Afterwards, moving the cursor over it drags the picture like liquid; it settles back when
 * the cursor stops.
 */
export function LiquidPhoto({
  src,
  alt,
  className,
  sizes = '(min-width: 1024px) 45vw, 100vw',
  priority = false,
  dotColor = '#f26b3a',
  imgClassName,
}: {
  imgClassName?: string
  src: StaticImageData
  alt: string
  className?: string
  sizes?: string
  priority?: boolean
  dotColor?: string
}) {
  const id = useId().replace(/:/g, '')
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const disp = useRef<SVGFEDisplacementMapElement>(null)
  const turb = useRef<SVGFETurbulenceElement>(null)
  const [phase, setPhase] = useState<'dots' | 'sharp'>('dots')
  const [liquid, setLiquid] = useState(false)

  // 1) Dot-matrix reveal
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    if (prefersReducedMotion()) { const id = requestAnimationFrame(() => setPhase('sharp')); return () => cancelAnimationFrame(id) }
    let raf = 0
    let cancelled = false
    const img = new window.Image()
    img.decoding = 'async'
    // A ~3 KB thumbnail from the image optimizer is enough to colour the dots.
    img.src = `/_next/image?url=${encodeURIComponent(src.src)}&w=128&q=50`
    img.onerror = () => { if (src.blurDataURL && img.src !== src.blurDataURL) img.src = src.blurDataURL; else setPhase('sharp') }
    img.onload = () => {
      if (cancelled) return
      const { ctx, width, height } = fitCanvas(c, 1.5)
      const sample = document.createElement('canvas')
      const gap = width < 500 ? 9 : 11
      const cols = Math.ceil(width / gap), rows = Math.ceil(height / gap)
      sample.width = cols; sample.height = rows
      const sctx = sample.getContext('2d', { willReadFrequently: true })!
      // cover-fit the sample like object-cover
      const ir = img.width / img.height, cr = cols / rows
      const sw = ir > cr ? img.height * cr : img.width
      const sh = ir > cr ? img.height : img.width / cr
      sctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, cols, rows)
      const data = sctx.getImageData(0, 0, cols, rows).data
      const start = performance.now()
      const DURATION = 1300
      const draw = (now: number) => {
        const p = Math.min(1, (now - start) / DURATION)
        ctx.clearRect(0, 0, width, height)
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const i = (y * cols + x) * 4
            const lum = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255
            // dots light up in a diagonal wave
            const wave = Math.min(1, Math.max(0, p * 1.8 - (x / cols + y / rows) * 0.5))
            const r = (0.6 + (1 - lum) * 0.5 * wave) * gap * 0.5 * (0.35 + wave * 0.65)
            ctx.fillStyle = wave < 0.85 ? dotColor : `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`
            ctx.globalAlpha = 0.35 + wave * 0.65
            ctx.beginPath()
            ctx.arc(x * gap + gap / 2, y * gap + gap / 2, Math.max(0.6, r), 0, Math.PI * 2)
            ctx.fill()
          }
        }
        ctx.globalAlpha = 1
        if (p < 1) raf = requestAnimationFrame(draw)
        else setPhase('sharp')
      }
      raf = requestAnimationFrame(draw)
    }
    return () => { cancelled = true; cancelAnimationFrame(raf) }
  }, [src, dotColor])

  // 2) Liquid drag
  useEffect(() => {
    const el = wrap.current
    const host = el?.parentElement ?? el
    if (!el || !host || phase !== 'sharp' || prefersReducedMotion() || !matchMedia('(pointer: fine)').matches) return
    let raf = 0
    let last = { x: 0, y: 0, t: 0 }
    let force = 0, ox = 0, oy = 0, tox = 0, toy = 0, seed = 0
    const onMove = (e: PointerEvent) => {
      const now = performance.now()
      const dt = Math.max(16, now - last.t)
      const vx = (e.clientX - last.x) / dt, vy = (e.clientY - last.y) / dt
      if (last.t) {
        force = Math.min(60, force + Math.hypot(vx, vy) * 18)
        tox = Math.max(-14, Math.min(14, tox + vx * 6))
        toy = Math.max(-14, Math.min(14, toy + vy * 6))
      }
      last = { x: e.clientX, y: e.clientY, t: now }
      if (!raf) { setLiquid(true); raf = requestAnimationFrame(tick) }
    }
    const tick = () => {
      force *= 0.92
      tox *= 0.9; toy *= 0.9
      ox += (tox - ox) * 0.15; oy += (toy - oy) * 0.15
      seed += 0.02
      disp.current?.setAttribute('scale', force.toFixed(2))
      turb.current?.setAttribute('baseFrequency', `${(0.008 + Math.sin(seed) * 0.002).toFixed(4)} ${(0.012 + Math.cos(seed) * 0.002).toFixed(4)}`)
      const img = el.querySelector('img')
      if (img) img.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(1.06)`
      if (force > 0.3 || Math.abs(ox) > 0.1 || Math.abs(oy) > 0.1) raf = requestAnimationFrame(tick)
      else { raf = 0; setLiquid(false); if (img) img.style.transform = 'scale(1.06)' }
    }
    host.addEventListener('pointermove', onMove, { passive: true })
    return () => { host.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [phase])

  return (
    <div ref={wrap} className={cn('relative overflow-hidden', className)}>
      <svg className="absolute size-0" aria-hidden>
        <filter id={`liquid-${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.008 0.012" numOctaves={2} seed={4} result="noise" />
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="noise" scale={0} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <Image
        src={src}
        alt={alt}
        sizes={sizes}
        priority={priority}
        placeholder="blur"
        className={cn(
          'size-full scale-[1.06] object-cover transition-[opacity,filter] duration-700',
          imgClassName,
          phase === 'dots' ? 'opacity-0 blur-md' : 'opacity-100 blur-0',
        )}
        style={liquid ? { filter: `url(#liquid-${id})` } : undefined}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className={cn('pointer-events-none absolute inset-0 size-full transition-opacity duration-700', phase === 'sharp' ? 'opacity-0' : 'opacity-100')}
      />
    </div>
  )
}
