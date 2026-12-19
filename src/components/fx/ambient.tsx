'use client'

import { useEffect, useRef } from 'react'

/**
 * Site-wide motion layer, one rAF loop:
 *  - a soft, transparent glow that trails the cursor behind the content
 *  - a thin scroll-progress bar
 *  - reveals [data-reveal] elements as they scroll into view
 * Everything is skipped for reduced-motion users; the glow only runs on mouse devices.
 */
export function Ambient() {
  const glow = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

    // Reveal on scroll
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    const scan = (root: ParentNode) => root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => io.observe(el))
    const mo = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => n instanceof Element && (n.matches('[data-reveal]') ? io.observe(n) : scan(n)))
    })
    // Start only after the streamed page has hydrated, so React never sees our classes.
    let idle = 0
    const start = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200))
      idle = ric(() => { scan(document); mo.observe(document.body, { childList: true, subtree: true }) }, { timeout: 800 }) as number
    }
    if (document.readyState === 'complete') start()
    else addEventListener('load', start, { once: true })

    const stopIdle = () => { removeEventListener('load', start); if (idle) (window.cancelIdleCallback ?? clearTimeout)(idle) }
    if (reduce) return () => { stopIdle(); io.disconnect(); mo.disconnect() }

    const fine = matchMedia('(pointer: fine)').matches
    let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty
    let raf = 0
    let lastScroll = -1
    const onMove = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY }
    if (fine) addEventListener('pointermove', onMove, { passive: true })

    const loop = () => {
      if (fine && glow.current) {
        x += (tx - x) * 0.08
        y += (ty - y) * 0.08
        glow.current.style.transform = `translate3d(${x - 300}px, ${y - 300}px, 0)`
      }
      const sy = scrollY
      if (sy !== lastScroll && bar.current) {
        lastScroll = sy
        const max = document.documentElement.scrollHeight - innerHeight
        bar.current.style.transform = `scaleX(${max > 0 ? sy / max : 0})`
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', onMove)
      stopIdle()
      io.disconnect()
      mo.disconnect()
    }
  }, [])

  return (
    <>
      <div
        ref={bar}
        style={{ transform: 'scaleX(0)' }}
        aria-hidden
        className="no-print pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand-600 via-gold-500 to-c3"
      />
      <div
        ref={glow}
        aria-hidden
        className="no-print pointer-events-none fixed top-0 left-0 -z-10 hidden size-[600px] rounded-full blur-3xl [@media(pointer:fine)]:block"
        style={{ background: 'radial-gradient(circle at 40% 40%, rgb(229 130 90 / 0.22), rgb(58 101 141 / 0.16) 45%, transparent 70%)' }}
      />
    </>
  )
}

export function Preloader() {
  return (
    <div className="preloader no-print pointer-events-none" aria-hidden>
      <div className="preloader__mark">
        <div className="preloader__dots" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="preloader__img size-full object-contain" src="/brand/mark.png" alt="" width={92} height={84} />
      </div>
      <div className="preloader__bar" />
    </div>
  )
}
