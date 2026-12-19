import type { ReactNode } from 'react'
import Image from 'next/image'
import { PHOTOS, type Photo } from '@/lib/images'
import { Scatter } from '@/components/fx/scatter'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Catalog } from '@/lib/catalog'
import { DICTIONARIES, type Dict } from '@/lib/i18n/dictionaries'

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  className?: string
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="text-3xl leading-tight font-semibold sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-lg leading-relaxed text-muted">{description}</p>}
    </div>
  )
}

export function PageHero({ eyebrow, title, description, children, photo = PHOTOS.childrenRoom }: { eyebrow?: string; title: ReactNode; description?: ReactNode; children?: ReactNode; photo?: Photo }) {
  return (
    <section className="relative isolate overflow-hidden">
      <Image src={photo.src} alt="" aria-hidden priority placeholder="blur" sizes="100vw" className="absolute inset-0 -z-20 size-full object-cover" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-white via-white/85 to-white/30 lg:bg-gradient-to-r lg:from-white lg:via-white/85 lg:to-white/10" aria-hidden />
      <Scatter layer="back" count={12} seed={21} className="max-sm:hidden" />
      <div className="container-page relative z-10 py-14 sm:py-24">
        <div className="max-w-3xl animate-fade-up">
          {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
          <h1 className="text-4xl leading-[1.04] font-bold tracking-tight text-brand-800 sm:text-6xl">{title}</h1>
          {description && <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/70">{description}</p>}
          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
    </section>
  )
}

/** GET form → /tutors. Works without JavaScript. */
export function QuickSearch({ catalog, className, t = DICTIONARIES.en.search }: { catalog: Catalog; className?: string; t?: Dict['search'] }) {
  const select = 'w-full appearance-none bg-transparent py-1 text-[15px] font-medium text-ink focus:outline-none'
  return (
    <form action="/tutors" method="get" role="search" className={cn('card grid gap-2 p-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:rounded-full', className)}>
      <label className="rounded-full px-5 py-2 transition hover:bg-sand/60">
        <span className="block text-xs font-semibold tracking-wide text-muted uppercase">{t.subject}</span>
        <select name="subject" className={select} defaultValue="">
          <option value="">{t.anySubject}</option>
          {catalog.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="rounded-full px-5 py-2 transition hover:bg-sand/60 sm:border-l sm:border-ink/10">
        <span className="block text-xs font-semibold tracking-wide text-muted uppercase">{t.grade}</span>
        <select name="grade" className={select} defaultValue="">
          <option value="">{t.anyGrade}</option>
          {catalog.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label>
      <label className="rounded-full px-5 py-2 transition hover:bg-sand/60 sm:border-l sm:border-ink/10">
        <span className="block text-xs font-semibold tracking-wide text-muted uppercase">{t.area}</span>
        <select name="location" className={select} defaultValue="">
          <option value="">{t.anywhere}</option>
          {catalog.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
      <button type="submit" className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white transition hover:bg-brand-700">
        <Search className="size-5" aria-hidden /> {t.search}
      </button>
    </form>
  )
}

export function Steps({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="relative">
          <div className="card h-full p-6">
            <span className="font-display text-5xl font-semibold text-brand-100">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-3 font-sans text-lg font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
