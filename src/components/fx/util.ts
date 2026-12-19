'use client'

import { useEffect, useState, type RefObject } from 'react'

export const prefersReducedMotion = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** True while the element is on screen (and the tab is visible). Effects pause otherwise. */
export function useVisible(ref: RefObject<Element | null>, rootMargin = '100px') {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let inView = false
    const update = () => setVisible(inView && document.visibilityState === 'visible')
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; update() }, { rootMargin })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update) }
  }, [ref, rootMargin])
  return visible
}

/** Size a canvas to its CSS box with a capped device-pixel ratio (keeps big canvases cheap). */
export function fitCanvas(canvas: HTMLCanvasElement, maxDpr = 1.5) {
  const dpr = Math.min(devicePixelRatio || 1, maxDpr)
  const { width, height } = canvas.getBoundingClientRect()
  const w = Math.max(1, Math.round(width * dpr))
  const h = Math.max(1, Math.round(height * dpr))
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { ctx, width, height }
}

/** Seeded random so server and client agree on decorative layouts. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}
