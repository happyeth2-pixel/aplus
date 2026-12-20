'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight, ArrowDownWideNarrow, Check, Plus, Sparkles, UserRound, Users } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { PublicTutor } from '@/lib/types'
import type { Dict } from '@/lib/i18n/dictionaries'
import { TutorCard, type OfficeContact } from './tutor-card'

type Gender = 'all' | 'female' | 'male'

/**
 * Choose a tutor right on the home page: filter by gender and subject, sort by hourly
 * price. Cards re-deal with a staggered animation whenever the filter changes.
 */
export function TutorPicker({
  tutors,
  showRate,
  currency,
  t,
  card,
  requestLabel,
  office,
  select,
  limit = 9,
  showSeeAll = true,
}: {
  tutors: PublicTutor[]
  showRate: boolean
  currency: string
  t: Dict['fx']
  card: Dict['card']
  requestLabel: string
  office?: OfficeContact | null
  /** Selection mode (schools): each card gets an Add / Added toggle instead of the contact buttons. */
  select?: { selected: string[]; onToggle: (slug: string) => void; addLabel: string; addedLabel: string }
  limit?: number
  showSeeAll?: boolean
}) {
  const [gender, setGender] = useState<Gender>('all')
  const [subject, setSubject] = useState<string | null>(null)
  const [cheapest, setCheapest] = useState(false)

  const subjects = useMemo(() => {
    const count = new Map<string, number>()
    tutors.forEach((tu) => tu.subject_names.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1)))
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s]) => s)
  }, [tutors])

  const list = useMemo(() => {
    let xs = tutors.filter((tu) => (gender === 'all' || tu.gender === gender) && (!subject || tu.subject_names.includes(subject)))
    if (cheapest) xs = [...xs].sort((a, b) => (a.hourly_rate ?? Infinity) - (b.hourly_rate ?? Infinity))
    return xs
  }, [tutors, gender, subject, cheapest])

  const key = `${gender}-${subject}-${cheapest}`
  const chip = (active: boolean) =>
    cn(
      'inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95',
      active ? 'bg-brand-700 text-white shadow-md shadow-brand-700/25' : 'bg-white text-ink/75 ring-1 ring-ink/10 hover:ring-ink/25',
    )

  if (tutors.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-gold-50 via-white to-c3/10 p-8 text-center ring-1 ring-ink/8 sm:p-12">
        <Sparkles className="mx-auto size-10 text-gold-500" aria-hidden />
        <p className="mx-auto mt-4 max-w-md text-lg font-semibold">{t.emptyPicker}</p>
        <Link href="/request" className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold-500 px-7 py-3.5 font-bold text-white shadow-lg shadow-gold-500/30 transition hover:bg-gold-600">
          {requestLabel} <ArrowRight className="size-5" />
        </Link>
      </div>
    )
  }

  return (
    <div>
      {/* gender */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Gender">
        {([
          ['all', t.all, Users],
          ['female', t.female, UserRound],
          ['male', t.male, UserRound],
        ] as const).map(([g, label, Icon]) => (
          <button key={g} type="button" aria-pressed={gender === g} onClick={() => setGender(g)} className={chip(gender === g)}>
            <Icon className={cn('size-4', g === 'female' && 'text-c6', g === 'male' && 'text-c7', gender === g && 'text-white')} aria-hidden /> {label}
          </button>
        ))}
        {showRate && (
          <button type="button" aria-pressed={cheapest} onClick={() => setCheapest((c) => !c)} className={cn(chip(cheapest), 'sm:ml-auto')}>
            <ArrowDownWideNarrow className="size-4" aria-hidden /> {t.lowestPrice}
          </button>
        )}
      </div>

      {/* subjects: one swipeable row on phones */}
      {subjects.length > 1 && (
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {subjects.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={subject === s}
              onClick={() => setSubject((cur) => (cur === s ? null : s))}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition',
                subject === s ? 'bg-gold-500 text-white' : 'bg-sand text-ink/70 hover:bg-gold-100',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <p className="mt-10 rounded-3xl bg-white p-8 text-center font-semibold text-muted ring-1 ring-ink/8">{t.noMatch}</p>
      ) : (
        <div key={key} className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, limit).map((tu, i) => {
            const on = select?.selected.includes(tu.slug) ?? false
            return (
              <div key={tu.id} className="min-w-0 animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}>
                <TutorCard
                  tutor={tu}
                  showRate={showRate}
                  currency={currency}
                  t={card}
                  index={i}
                  office={office}
                  action={
                    select ? (
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => select.onToggle(tu.slug)}
                        className={cn(
                          'inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95',
                          on ? 'bg-c3 text-white' : 'bg-gold-500 text-white hover:bg-gold-400',
                        )}
                      >
                        {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />} {on ? select.addedLabel : select.addLabel}
                      </button>
                    ) : undefined
                  }
                />
              </div>
            )
          })}
        </div>
      )}

      {showSeeAll && <div className="mt-10 flex justify-center">
        <Link
          href={gender === 'all' ? '/tutors' : `/tutors?gender=${gender}`}
          className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-brand-700 ring-1 ring-ink/10 transition hover:ring-brand-300"
        >
          {t.seeAll} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </Link>
      </div>}
    </div>
  )
}
