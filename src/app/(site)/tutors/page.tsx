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
  description: 'Browse verified home tutors in Sheger City and Addis Ababa by subject, grade, area, experience and availability.',
}

export default async function TutorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseFilters(await searchParams)
  const [rawCatalog, { pricing, site }, result, { locale, t: dict }] = await Promise.all([getCatalog(), getSettings(), searchTutors(filters), getDict()])
  const t = dict.tutors
  const catalog = localizeCatalog(rawCatalog, locale)
  const active = activeFilterCount(filters)

  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{t.title}</h1>
      <nav aria-label={t.gender} className="mt-6 flex flex-wrap gap-2">
        {([['', dict.fx.all], ['female', dict.fx.female], ['male', dict.fx.male]] as const).map(([g, label]) => {
          const on = (filters.gender ?? '') === g
          return (
            <Link
              key={g || 'all'}
              href={`/tutors${filtersToQuery({ ...filters, gender: (g || undefined) as TutorFilters['gender'] }, { page: 1 })}`}
              aria-current={on ? 'true' : undefined}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${on ? 'bg-brand-700 text-white shadow-md' : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:ring-ink/25'}`}
            >
              {label}
            </Link>
          )
        })}
        <Link
          href={`/tutors${filtersToQuery(filters, { sort: 'rate_low', page: 1 })}`}
          className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${filters.sort === 'rate_low' ? 'bg-gold-500 text-white' : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:ring-ink/25'}`}
        >
          {dict.fx.lowestPrice}
        </Link>
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <details className="card lg:hidden" open={active > 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-bold">
              <span className="flex items-center gap-2"><SlidersHorizontal className="size-4" /> {t.filters} {active > 0 && <span className="rounded-full bg-gold-500 px-2 text-xs text-white">{active}</span>}</span>
              <span className="text-sm text-muted">{t.showHide}</span>
            </summary>
            <FilterForm filters={filters} catalog={catalog} t={t} slots={dict.slots} />
          </details>
          <div className="card sticky top-24 hidden lg:block">
            <p className="flex items-center gap-2 p-5 pb-0 font-bold"><SlidersHorizontal className="size-4" /> {t.filters}</p>
            <FilterForm filters={filters} catalog={catalog} t={t} slots={dict.slots} />
          </div>
        </aside>

        <section aria-live="polite">
          {result.total > 0 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{result.total === 1 ? t.foundOne : fmt(t.found, { n: result.total })}</p>
              <SortLinks filters={filters} t={t} />
            </div>
          )}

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
              <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                {result.tutors.map((tu, i) => (
                  <div key={tu.id} className="min-w-0 animate-fade-up" style={{ animationDelay: `${(i % 9) * 70}ms` }}>
                    <TutorCard tutor={localizeTutor(tu, catalog, locale)} showRate={pricing.show_tutor_rates} currency={pricing.currency} t={dict.card} index={i} office={{ phone: site.phone, whatsapp: site.whatsapp, name: site.name }} />
                  </div>
                ))}
              </div>
              <Pagination
                page={filters.page ?? 1}
                total={result.total}
                pageSize={PAGE_SIZE}
                hrefFor={(p) => `/tutors${filtersToQuery(filters, { page: p })}`}
              />
              <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-gold-500 to-sun p-6 text-white">
                <p className="text-lg font-bold">{t.notSure}</p>
                <ButtonLink href="/request" className="bg-white text-gold-600 hover:bg-white/90">{t.recommend}</ButtonLink>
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
