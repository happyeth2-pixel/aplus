'use client'

import { useTransition } from 'react'
import { Languages } from 'lucide-react'
import { setLocale } from '@/app/actions/locale'
import { cn } from '@/lib/cn'
import type { Locale } from '@/lib/i18n/dictionaries'

export function LanguageSwitch({ locale, label, className }: { locale: Locale; label: string; className?: string }) {
  const [pending, start] = useTransition()
  const next = locale === 'en' ? 'am' : 'en'
  return (
    <button
      type="button"
      lang={next}
      disabled={pending}
      onClick={() => start(() => setLocale(next))}
      className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink/75 transition hover:bg-ink/5 hover:text-ink disabled:opacity-50', className)}
      aria-label={next === 'am' ? 'Switch to Amharic — ወደ አማርኛ ቀይር' : 'Switch to English — ወደ እንግሊዝኛ ቀይር'}
    >
      <Languages className="size-4" aria-hidden /> {label}
    </button>
  )
}
