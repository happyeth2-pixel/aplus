import type { Metadata } from 'next'
import Link from 'next/link'
import { SearchX, SlidersHorizontal } from 'lucide-react'
import { getCatalog } from '@/lib/catalog'
import { getSettings } from '@/lib/settings'
import { filtersToQuery, parseFilters, searchTutors, type TutorFilters } from '@/lib/tutors'
import { AVAILABILITY_SLOTS, PAGE_SIZE } from '@/lib/constants'
import { TutorCard } from '@/components/site/tutor-card'
import { EmptyState, Pagination } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import type { Catalog } from '@/lib/catalog'
import { getDict, localizeCatalog, localizeTutor } from '@/lib/i18n/server'
import { fmt, type Dict } from '@/lib/i18n/dictionaries'

type T = Dict['tutors']

export const metadata: Metadata = {
  title: 'Find a verified home tutor',
  description: 'Browse verified home tutors in Addis Ababa by subject, grade, area, experience and availability.',
}

export default async function TutorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseFilters(await searchParams)
  const [rawCatalog, { pricing }, result, { locale, t: dict }] = await Promise.all([getCatalog(), getSettings(), searchTutors(filters), getDict()])
  const t = dict.tutors
  const catalog = localizeCatalog(rawCatalog, locale)
  const active = activeFilterCount(filters)

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-2xl">
        <p className="eyebrow mb-3">{t.eyebrow}</p>
        <h1 className="text-4xl font-semibold sm:text-5xl">{t.title}</h1>
        <p className="mt-4 text-lg text-muted">
          {t.intro}
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <details className="group card lg:open:block" open>
            <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-semibold lg:pointer-events-none">
              <span className="flex items-center gap-2"><SlidersHorizontal className="size-4" /> {t.filters} {active > 0 && <span className="rounded-full bg-brand-600 px-2 text-xs text-white">{active}</span>}</span>
              <span className="text-sm text-muted lg:hidden">{t.showHide}</span>
            </summary>
            <FilterForm filters={filters} catalog={catalog} t={t} slots={dict.slots} />
          </details>
        </aside>

        <section aria-live="polite">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {result.total === 0 ? t.noneFound : result.total === 1 ? t.foundOne : fmt(t.found, { n: result.total })}
            </p>
            <SortLinks filters={filters} t={t} />
          </div>

          {result.error ? (
            <EmptyState icon={SearchX} title={t.errorTitle} description={result.error} />
          ) : result.tutors.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={active ? t.noMatchTitle : t.comingSoonTitle}
              description={
                active ? t.noMatchText : t.comingSoonText
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {active > 0 && <ButtonLink href="/tutors" variant="secondary">{t.clearFilters}</ButtonLink>}
                  <ButtonLink href={`/request${filters.subject ? `?subject=${filters.subject}` : ''}`}>{dict.common.requestTutor}</ButtonLink>
                </div>
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.tutors.map((tu) => <TutorCard key={tu.id} tutor={localizeTutor(tu, catalog, locale)} showRate={pricing.show_tutor_rates} currency={pricing.currency} t={dict.card} />)}
              </div>
              <Pagination
                page={filters.page ?? 1}
                total={result.total}
                pageSize={PAGE_SIZE}
                hrefFor={(p) => `/tutors${filtersToQuery(filters, { page: p })}`}
              />
              <div className="mt-12 rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center">
                <p className="font-semibold text-brand-900">{t.notSure}</p>
                <p className="mt-1 text-sm text-brand-800/80">{t.notSureText}</p>
                <ButtonLink href="/request" className="mt-4" size="sm">{t.recommend}</ButtonLink>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function activeFilterCount(f: TutorFilters) {
  return [f.q, f.subject, f.grade, f.location, f.gender, f.minExp, f.maxRate, f.availability].filter(Boolean).length
}

function FilterForm({ filters, catalog, t, slots }: { filters: TutorFilters; catalog: Catalog; t: T; slots: Record<string, string> }) {
  return (
    <form method="get" action="/tutors" className="space-y-4 border-t border-ink/8 p-5">
      <label className="block">
        <span className="field-label">{t.search}</span>
        <input name="q" defaultValue={filters.q} placeholder={t.searchPh} className="field-input" />
      </label>
      <Select name="subject" label={t.subject} value={filters.subject} options={catalog.subjects.map((s) => [s.id, s.name])} any={t.any} />
      <Select name="grade" label={t.grade} value={filters.grade} options={catalog.grades.map((g) => [g.id, g.name])} any={t.any} />
      <Select name="location" label={t.location} value={filters.location} options={catalog.locations.map((l) => [l.id, l.name])} any={t.anywhere} />
      <Select name="gender" label={t.gender} value={filters.gender} options={[['female', t.female], ['male', t.male]]} any={t.noPref} />
      <Select name="minExp" label={t.experience} value={filters.minExp} options={[1, 2, 3, 5].map((n) => [n, fmt(t.yearsPlus, { n })])} any={t.any} />
      <Select name="availability" label={t.available} value={filters.availability} options={AVAILABILITY_SLOTS.map((a) => [a.value, slots[a.value] ?? a.label])} any={t.anyTime} />
      <label className="block">
        <span className="field-label">{t.maxRate}</span>
        <input name="maxRate" type="number" min={0} step={50} defaultValue={filters.maxRate} className="field-input" />
      </label>
      {filters.sort && filters.sort !== 'recommended' && <input type="hidden" name="sort" value={filters.sort} />}
      <div className="flex gap-2 pt-2">
        <button type="submit" className="h-11 flex-1 rounded-full bg-brand-600 font-semibold text-white transition hover:bg-brand-700">{t.apply}</button>
        <Link href="/tutors" className="grid h-11 place-items-center rounded-full px-4 text-sm font-medium text-muted hover:bg-ink/5">{t.reset}</Link>
      </div>
    </form>
  )
}

function Select({ name, label, value, options, any }: { name: string; label: string; value?: string | number; options: [string | number, string][]; any: string }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select name={name} defaultValue={value ?? ''} className="field-input">
        <option value="">{any}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}

function SortLinks({ filters, t }: { filters: TutorFilters; t: T }) {
  const options = [
    ['recommended', t.recommended],
    ['experience', t.mostExp],
    ['rate_low', t.lowestRate],
    ['newest', t.newest],
  ] as const
  return (
    <nav aria-label={t.sortLabel} className="flex flex-wrap gap-1 rounded-full bg-white p-1 text-sm shadow-soft">
      {options.map(([value, label]) => (
        <Link
          key={value}
          href={`/tutors${filtersToQuery(filters, { sort: value, page: 1 })}`}
          aria-current={filters.sort === value ? 'true' : undefined}
          className={`rounded-full px-3 py-1.5 font-medium transition ${filters.sort === value ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
