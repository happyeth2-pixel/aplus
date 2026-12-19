'use client'

import { useEffect, useRef } from 'react'
import { fitCanvas, prefersReducedMotion, useVisible } from './util'
import { cn } from '@/lib/cn'

/**
 * A wireframe grid that bends into a gravity well and pulses. The well follows the
 * cursor (springy) and drifts slowly on its own on touch devices.
 */
export function WarpedGrid({ className, spacing = 34 }: { className?: string; spacing?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const visible = useVisible(ref)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !visible) return
    const reduce = prefersReducedMotion()
    let { ctx, width, height } = fitCanvas(canvas)
    const well = { x: width * 0.68, y: height * 0.42, tx: width * 0.68, ty: height * 0.42 }
    let pointer = false
    let raf = 0
    const t0 = performance.now()

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      well.tx = e.clientX - r.left
      well.ty = e.clientY - r.top
      pointer = true
    }
    const onResize = () => ({ ctx, width, height } = fitCanvas(canvas))
    const host = canvas.parentElement!
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', () => (pointer = false))
    addEventListener('resize', onResize)

    const draw = (now: number) => {
      const t = (now - t0) / 1000
      if (!pointer) {
        well.tx = width * (0.66 + Math.sin(t * 0.35) * 0.12)
        well.ty = height * (0.42 + Math.cos(t * 0.27) * 0.14)
      }
      well.x += (well.tx - well.x) * 0.06
      well.y += (well.ty - well.y) * 0.06
      const pulse = 1 + Math.sin(t * 2.1) * 0.12
      const R = Math.min(width, height) * 0.34 * pulse
      const R2 = R * R
      const strength = 0.55

      const warp = (x: number, y: number): [number, number] => {
        const dx = well.x - x, dy = well.y - y
        const d2 = dx * dx + dy * dy
        const f = strength * Math.exp(-d2 / R2)
        return [x + dx * f, y + dy * f]
      }

      ctx.clearRect(0, 0, width, height)
      ctx.lineWidth = 1
      const step = 10
      // Lines get warmer and stronger near the well.
      const line = (pts: [number, number][], warm: number) => {
        ctx.strokeStyle = `rgba(${Math.round(42 + warm * 166)}, ${Math.round(80 + warm * 26)}, ${Math.round(115 - warm * 49)}, ${0.1 + warm * 0.35})`
        ctx.beginPath()
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.stroke()
      }
      for (let gx = -spacing; gx <= width + spacing; gx += spacing) {
        const pts: [number, number][] = []
        for (let y = -step; y <= height + step; y += step) pts.push(warp(gx, y))
        line(pts, Math.exp(-((gx - well.x) ** 2) / (R2 * 1.4)))
      }
      for (let gy = -spacing; gy <= height + spacing; gy += spacing) {
        const pts: [number, number][] = []
        for (let x = -step; x <= width + step; x += step) pts.push(warp(x, gy))
        line(pts, Math.exp(-((gy - well.y) ** 2) / (R2 * 1.4)))
      }
      // The well's core
      const g = ctx.createRadialGradient(well.x, well.y, 0, well.x, well.y, R * 0.55)
      g.addColorStop(0, 'rgba(229,130,90,0.28)')
      g.addColorStop(1, 'rgba(229,130,90,0)')
      ctx.fillStyle = g
      ctx.fillRect(well.x - R, well.y - R, R * 2, R * 2)

      if (!reduce) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      host.removeEventListener('pointermove', onMove)
      removeEventListener('resize', onResize)
    }
  }, [visible, spacing])

  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none absolute inset-0 size-full', className)} />
}
