'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { seeded } from './util'

export type ShelfBook = { id: number; name: string; group: string }
type Labels = { findTutors: string; request: string; close: string; hint: string }

const SPINES = [
  ['#1e3952', '#f3c33b'],
  ['#f26b3a', '#fff4e8'],
  ['#10b5a0', '#eafff9'],
  ['#ffb620', '#2a1d05'],
  ['#8b5cf6', '#f2edff'],
  ['#f43f7f', '#fff0f5'],
  ['#2f9bff', '#06223a'],
  ['#2a5073', '#e5825a'],
]

export function BookShelf({ books, labels }: { books: ShelfBook[]; labels: Labels }) {
  const [open, setOpen] = useState<ShelfBook | null>(null)
  const [flipped, setFlipped] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const r = seeded(11)
  const shaped = books.map((b, i) => ({ ...b, h: 78 + Math.round(r() * 22), w: 44 + Math.round(r() * 18), tilt: r() > 0.85 ? -4 : 0, color: SPINES[i % SPINES.length] }))

  useEffect(() => {
    if (!open) return
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setFlipped(true)))
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { cancelAnimationFrame(id); removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open])

  function close() {
    setFlipped(false)
    setTimeout(() => setOpen(null), 450)
  }

  const current = open && shaped.find((b) => b.id === open.id)

  return (
    <>
      <p className="mb-4 text-sm text-muted">{labels.hint}</p>
      {/* every row of books stands on its own plank */}
      <div
        className="flex flex-wrap items-end gap-x-1.5 gap-y-[44px] pb-[44px]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0 220px, #c79566 220px 228px, #8c623c 228px 236px, transparent 236px 264px)',
        }}
      >
        {shaped.map((b) => (
          <div key={b.id} className="book flex h-[220px] items-end">
            <button
              type="button"
              onClick={() => setOpen(b)}
              className="book__body relative flex flex-col items-center justify-between rounded-[4px_6px_6px_4px] px-1 py-3 shadow-[inset_-6px_0_10px_rgba(0,0,0,0.18),inset_3px_0_0_rgba(255,255,255,0.18)] focus-visible:outline-offset-4"
              style={{ height: `${b.h * 2.2}px`, width: b.w, background: b.color[0], color: b.color[1], transform: b.tilt ? `rotate(${b.tilt}deg)` : undefined }}
              aria-label={b.name}
            >
              <span className="h-1 w-3/4 rounded-full opacity-60" style={{ background: b.color[1] }} />
              <span className="line-clamp-1 rotate-180 font-display text-sm font-bold tracking-wide whitespace-nowrap [writing-mode:vertical-rl]">{b.name}</span>
              <span className="h-1 w-3/4 rounded-full opacity-60" style={{ background: b.color[1] }} />
            </button>
          </div>
        ))}
      </div>

      {open && current && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={open.name}>
          <div className={cn('absolute inset-0 bg-ink/60 backdrop-blur-sm transition-opacity duration-500', flipped ? 'opacity-100' : 'opacity-0')} onClick={close} />
          <div className="book relative w-full max-w-3xl" data-open={flipped}>
            <div className="relative grid min-h-[26rem] overflow-hidden rounded-2xl bg-[#fffdf8] shadow-2xl sm:grid-cols-2" style={{ perspective: '1800px' }}>
              {/* left page */}
              <div className="book__page relative hidden border-r border-ink/10 bg-[linear-gradient(90deg,#fffdf8,#f3ede0)] p-8 sm:block">
                <BookOpen className="size-8" style={{ color: current.color[0] }} aria-hidden />
                <p className="mt-6 text-xs font-bold tracking-[0.2em] text-muted uppercase">{open.group}</p>
                <p className="mt-2 font-display text-4xl leading-tight font-bold" style={{ color: current.color[0] }}>{open.name}</p>
                <div className="absolute right-8 bottom-8 left-8 space-y-2" aria-hidden>
                  {Array.from({ length: 6 }).map((_, i) => <span key={i} className="block h-1.5 rounded-full bg-ink/[0.06]" style={{ width: `${90 - i * 9}%` }} />)}
                </div>
              </div>
              {/* right page */}
              <div className="book__page relative flex flex-col justify-center gap-4 bg-[linear-gradient(270deg,#fffdf8,#f6f1e6)] p-8">
                <p className="font-display text-3xl font-bold sm:hidden" style={{ color: current.color[0] }}>{open.name}</p>
                <Link href={`/tutors?subject=${open.id}`} className="group inline-flex items-center justify-between rounded-2xl bg-brand-700 px-5 py-4 font-semibold text-white transition hover:bg-brand-800">
                  {labels.findTutors} <ArrowRight className="size-5 transition group-hover:translate-x-1" />
                </Link>
                <Link href={`/request?subject=${open.id}`} className="inline-flex items-center justify-between rounded-2xl border border-ink/15 px-5 py-4 font-semibold transition hover:border-gold-400 hover:bg-gold-50">
                  {labels.request} <ArrowRight className="size-5" />
                </Link>
              </div>
              {/* the cover that swings open */}
              <div
                className="book__cover absolute inset-y-0 right-0 z-10 hidden w-1/2 items-center justify-center rounded-r-2xl sm:flex"
                style={{ background: current.color[0], color: current.color[1], transformOrigin: 'left center' }}
                aria-hidden
              >
                <span className="font-display text-3xl font-bold">{open.name}</span>
              </div>
            </div>
            <button ref={closeRef} type="button" onClick={close} className="absolute -top-3 -right-3 z-20 grid size-10 place-items-center rounded-full bg-white shadow-lg hover:bg-sand" aria-label={labels.close}>
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
