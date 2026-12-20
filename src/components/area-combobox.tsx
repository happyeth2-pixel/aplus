'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, MapPin } from 'lucide-react'
import { Field } from '@/components/ui/form'
import { cn } from '@/lib/cn'
import type { Location } from '@/lib/types'

/**
 * Optional area field: type anything, or open the ▾ list and pick a known area.
 * Picking (or typing an exact name) submits `location_id`; anything else is sent as
 * free text in `area_text`, so families outside the list are never blocked.
 */
export function AreaCombobox({
  locations,
  label,
  placeholder,
  hint,
  defaultLocationId,
}: {
  locations: Location[]
  label: string
  placeholder: string
  hint?: string
  defaultLocationId?: number | null
}) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const initial = locations.find((l) => l.id === defaultLocationId)
  const [text, setText] = useState(initial?.name ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()
  const match = locations.find((l) => norm(l.name) === norm(text) || (l.name_am && norm(l.name_am) === norm(text)))
  const filtered = useMemo(() => {
    const q = norm(text)
    if (!q || match) return locations
    return locations.filter((l) => norm(l.name).includes(q) || (l.name_am ?? '').includes(text.trim()) || norm(l.city).includes(q))
  }, [text, locations, match])

  // Group by city, keeping catalogue order (Sheger City first)
  const groups = useMemo(() => {
    const m = new Map<string, Location[]>()
    filtered.forEach((l) => m.set(l.city, [...(m.get(l.city) ?? []), l]))
    return [...m.entries()]
  }, [filtered])

  const pick = (l: Location) => {
    setText(l.name)
    setOpen(false)
    inputRef.current?.focus()
  }

  return (
    <Field label={label} name="location_id" hint={hint}>
      {(a) => (
        <div className="relative">
          <input type="hidden" name="location_id" value={match?.id ?? ''} />
          <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            {...a}
            ref={inputRef}
            name="area_text"
            value={text}
            placeholder={placeholder}
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            className="field-input pr-12 pl-10"
            onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0) }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, filtered.length - 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
              else if (e.key === 'Enter' && open && filtered[active] && !match) { e.preventDefault(); pick(filtered[active]) }
              else if (e.key === 'Escape') setOpen(false)
            }}
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setOpen((o) => !o); inputRef.current?.focus() }}
            className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink/60 transition hover:bg-ink/5 hover:text-ink"
          >
            <ChevronDown className={cn('size-5 transition-transform', open && 'rotate-180')} />
          </button>

          {open && filtered.length > 0 && (
            <ul
              id={listId}
              role="listbox"
              className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-ink/10"
            >
              {groups.map(([city, items]) => (
                <li key={city} role="presentation">
                  <p className="px-3 pt-2 pb-1 text-[11px] font-bold tracking-wider text-gold-600 uppercase">{city}</p>
                  <ul role="presentation">
                    {items.map((l) => {
                      const i = filtered.indexOf(l)
                      const selected = match?.id === l.id
                      return (
                        <li
                          key={l.id}
                          role="option"
                          aria-selected={selected}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pick(l)}
                          onMouseEnter={() => setActive(i)}
                          className={cn(
                            'flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-[15px]',
                            i === active ? 'bg-sand' : '',
                            selected && 'font-bold text-brand-700',
                          )}
                        >
                          <span>
                            {l.name}
                            {l.name_am && l.name_am !== l.name && <span className="ml-2 text-sm text-muted" lang="am">{l.name_am}</span>}
                          </span>
                          {selected && <Check className="size-4 text-c3" />}
                        </li>
                      )
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  )
}
