'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/cn'

export type Room = { title: string; text: string; icon: ReactNode }

const ROOM_TONES = [
  ['#fdf3ee', '#f26b3a'],
  ['#eef3f8', '#2a5073'],
  ['#ecf8f5', '#10b5a0'],
  ['#fdf6e6', '#e09a00'],
  ['#f3f0fd', '#8b5cf6'],
  ['#fdeef4', '#f43f7f'],
  ['#eaf5fd', '#2f9bff'],
  ['#f4f1ea', '#1e3952'],
]

/**
 * Scroll flies the camera through the lit window of the house (the logo's house) and into
 * the first room. Every room is a step; its button walks you into the next room.
 */
export function Walkthrough({ rooms, intro, labels }: { rooms: Room[]; intro: ReactNode; labels: { enter: string; next: string; last: string; step: string } }) {
  const stage = useRef<HTMLDivElement>(null)
  const house = useRef<HTMLDivElement>(null)
  const [p, setP] = useState(0)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { const id = requestAnimationFrame(() => setP(1)); return () => cancelAnimationFrame(id) }
    let raf = 0
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const total = r.height - innerHeight
      setP(Math.min(1, Math.max(0, -r.top / Math.max(1, total))))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [])

  const ease = (t: number) => t * t * t
  const zoom = 1 + ease(p) * 26
  const fade = Math.min(1, Math.max(0, (p - 0.62) / 0.3))
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      <div ref={stage} className="relative h-[260vh]">
        <div className="sticky top-0 flex h-dvh items-center overflow-hidden">
          <div className="container-page relative z-10 grid items-center gap-10 lg:grid-cols-2" style={{ opacity: 1 - Math.min(1, p * 3), transform: `translateY(${-p * 120}px)` }}>
            <div>{intro}</div>
          </div>
          {/* the house */}
          <div
            ref={house}
            aria-hidden
            className="absolute top-1/2 right-[6%] w-[min(78vw,520px)] will-change-transform max-lg:right-1/2 max-lg:translate-x-1/2 max-lg:opacity-15"
            style={{ transform: `translateY(-50%) scale(${zoom})`, transformOrigin: '50% 63%' }}
          >
            <svg viewBox="0 0 400 360" className="w-full">
              <path d="M30 170 200 25l92 78V50h44v92l40 34" fill="none" stroke="#1e3952" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M62 150v190h276V150" fill="#fffdf8" stroke="#1e3952" strokeWidth="16" strokeLinejoin="round" />
              {/* window, the way in */}
              <rect x="160" y="180" width="80" height="94" rx="6" fill="#f3c33b" />
              <rect x="160" y="180" width="80" height="94" rx="6" fill="none" stroke="#1e3952" strokeWidth="10" />
              <path d="M200 182v90M162 227h76" stroke="#1e3952" strokeWidth="6" />
              <path d="M214 205h16M222 197v16" stroke="#f26b3a" strokeWidth="6" strokeLinecap="round" />
              <path d="M88 340V262h44v78" fill="none" stroke="#1e3952" strokeWidth="10" />
            </svg>
          </div>
          {/* inside: first room glow */}
          <div className="pointer-events-none absolute inset-0 bg-[#f3c33b]" style={{ opacity: fade }} aria-hidden />
          <div className="absolute inset-x-0 bottom-8 z-10 flex justify-center" style={{ opacity: 1 - Math.min(1, p * 4) }}>
            <button type="button" onClick={() => go('room-0')} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lift">
              {labels.enter} <ArrowDown className="size-4 animate-bounce" />
            </button>
          </div>
        </div>
      </div>

      {rooms.map((room, i) => {
        const [bg, fg] = ROOM_TONES[i % ROOM_TONES.length]
        const last = i === rooms.length - 1
        return (
          <section
            key={room.title}
            id={`room-${i}`}
            className="relative flex min-h-[88dvh] scroll-mt-0 items-center overflow-hidden"
            style={{ background: i === 0 ? `linear-gradient(#f3c33b, ${bg} 30%)` : bg }}
          >
            {/* doorway frame to the next room */}
            <div aria-hidden className="absolute top-[12%] right-[6%] bottom-0 hidden w-[30%] max-w-sm rounded-t-[999px] border-[14px] border-b-0 lg:block" style={{ borderColor: fg, opacity: 0.12 }} />
            <span aria-hidden className="absolute -bottom-10 -left-4 font-display text-[16rem] leading-none font-bold" style={{ color: fg, opacity: 0.08 }}>{String(i + 1).padStart(2, '0')}</span>
            <div className="container-page relative grid gap-8 py-20 lg:grid-cols-[auto_1fr]" data-reveal>
              <span className="grid size-20 place-items-center rounded-3xl text-white shadow-lift [&>svg]:size-9" style={{ background: fg }}>{room.icon}</span>
              <div className="max-w-2xl">
                <p className="text-xs font-bold tracking-[0.25em] uppercase" style={{ color: fg }}>{labels.step} {i + 1} / {rooms.length}</p>
                <h2 className="mt-3 text-4xl leading-tight font-bold sm:text-5xl">{room.title}</h2>
                <p className="mt-5 text-lg leading-relaxed text-ink/70">{room.text}</p>
                {!last ? (
                  <button
                    type="button"
                    onClick={() => go(`room-${i + 1}`)}
                    className={cn('group mt-8 inline-flex items-center gap-3 rounded-full py-3 pr-3 pl-6 font-semibold text-white transition hover:gap-4')}
                    style={{ background: fg }}
                  >
                    {labels.next}
                    <span className="grid size-9 place-items-center rounded-full bg-white/20 transition group-hover:translate-x-1"><ArrowRight className="size-4" /></span>
                  </button>
                ) : (
                  <p className="mt-8 font-semibold" style={{ color: fg }}>{labels.last}</p>
                )}
              </div>
            </div>
          </section>
        )
      })}
    </>
  )
}
