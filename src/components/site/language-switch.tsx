'use client'

import { useTransition } from 'react'
import { setLocale } from '@/app/actions/locale'
import { cn } from '@/lib/cn'
import { LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n/dictionaries'

/** Segmented EN · አማ · OM switch. The active language slides a pill under it. */
export function LanguageSwitch({ locale, className, dark = false }: { locale: Locale; label?: string; className?: string; dark?: boolean }) {
  const [pending, start] = useTransition()
  const index = LOCALES.indexOf(locale)
  return (
    <div
      role="group"
      aria-label="Language · ቋንቋ · Afaan"
      className={cn(
        'relative inline-grid grid-cols-3 rounded-full p-1 text-xs font-bold',
        dark ? 'bg-white/10 text-white/70' : 'bg-ink/[0.06] text-ink/60',
        pending && 'opacity-60',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn('absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full shadow-sm transition-transform duration-300 ease-out', dark ? 'bg-white' : 'bg-white')}
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          disabled={pending || l === locale}
          aria-pressed={l === locale}
          title={LOCALE_NAMES[l].name}
          onClick={() => start(() => setLocale(l))}
          className={cn('relative z-10 min-w-10 rounded-full px-2.5 py-1.5 transition-colors', l === locale ? 'text-brand-700' : dark ? 'hover:text-white' : 'hover:text-ink')}
        >
          {LOCALE_NAMES[l].short}
        </button>
      ))}
    </div>
  )
}
