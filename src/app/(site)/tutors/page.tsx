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

export const metadata: Metadata = {
  title: 'Find a verified home tutor',
  description: 'Browse verified home tutors in Addis Ababa by subject, grade, area, experience and availability.',
}

export default async function TutorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseFilters(await searchParams)
  const [catalog, { pricing }, result] = await Promise.all([getCatalog(), getSettings(), searchTutors(filters)])
  const active = activeFilterCount(filters)

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-2xl">
        <p className="eyebrow mb-3">Verified tutors</p>
        <h1 className="text-4xl font-semibold sm:text-5xl">Find the right tutor</h1>
        <p className="mt-4 text-lg text-muted">
          Every profile below has been reviewed by our office. Choose a tutor you like and send a request — we will call you to arrange everything.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <details className="group card lg:open:block" open>
            <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-semibold lg:pointer-events-none">
              <span className="flex items-center gap-2"><SlidersHorizontal className="size-4" /> Filters {active > 0 && <span className="rounded-full bg-brand-600 px-2 text-xs text-white">{active}</span>}</span>
              <span className="text-sm text-muted lg:hidden">Show / hide</span>
            </summary>
            <FilterForm filters={filters} catalog={catalog} />
          </details>
        </aside>

        <section aria-live="polite">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {result.total === 0 ? 'No tutors found' : `${result.total} tutor${result.total === 1 ? '' : 's'} found`}
            </p>
            <SortLinks filters={filters} />
          </div>

          {result.error ? (
            <EmptyState icon={SearchX} title="Something went wrong" description={result.error} />
          ) : result.tutors.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={active ? 'No tutors match these filters' : 'Tutor profiles coming soon'}
              description={
                active
                  ? 'Try removing a filter — or send us a request and we will find a tutor for you, even if they are not listed yet.'
                  : 'Our team is verifying tutors right now. Send a request and we will match you personally.'
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {active > 0 && <ButtonLink href="/tutors" variant="secondary">Clear filters</ButtonLink>}
                  <ButtonLink href={`/request${filters.subject ? `?subject=${filters.subject}` : ''}`}>Request a tutor</ButtonLink>
                </div>
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.tutors.map((t) => <TutorCard key={t.id} tutor={t} showRate={pricing.show_tutor_rates} currency={pricing.currency} />)}
              </div>
              <Pagination
                page={filters.page ?? 1}
                total={result.total}
                pageSize={PAGE_SIZE}
                hrefFor={(p) => `/tutors${filtersToQuery(filters, { page: p })}`}
              />
              <div className="mt-12 rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center">
                <p className="font-semibold text-brand-900">Not sure who to choose?</p>
                <p className="mt-1 text-sm text-brand-800/80">Send a general request and our team will recommend the best match for your child.</p>
                <ButtonLink href="/request" className="mt-4" size="sm">Get a recommendation</ButtonLink>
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

function FilterForm({ filters, catalog }: { filters: TutorFilters; catalog: Catalog }) {
  return (
    <form method="get" action="/tutors" className="space-y-4 border-t border-ink/8 p-5">
      <label className="block">
        <span className="field-label">Search</span>
        <input name="q" defaultValue={filters.q} placeholder="Name, university…" className="field-input" />
      </label>
      <Select name="subject" label="Subject" value={filters.subject} options={catalog.subjects.map((s) => [s.id, s.name])} any="Any subject" />
      <Select name="grade" label="Grade" value={filters.grade} options={catalog.grades.map((g) => [g.id, g.name])} any="Any grade" />
      <Select name="location" label="Area (sub-city)" value={filters.location} options={catalog.locations.map((l) => [l.id, l.name])} any="Anywhere" />
      <Select name="gender" label="Tutor gender" value={filters.gender} options={[['female', 'Female'], ['male', 'Male']]} any="No preference" />
      <Select name="minExp" label="Experience" value={filters.minExp} options={[[1, '1+ years'], [2, '2+ years'], [3, '3+ years'], [5, '5+ years']]} any="Any" />
      <Select name="availability" label="Available" value={filters.availability} options={AVAILABILITY_SLOTS.map((a) => [a.value, a.label])} any="Any time" />
      <label className="block">
        <span className="field-label">Max hourly rate (ETB)</span>
        <input name="maxRate" type="number" min={0} step={50} defaultValue={filters.maxRate} className="field-input" />
      </label>
      {filters.sort && filters.sort !== 'recommended' && <input type="hidden" name="sort" value={filters.sort} />}
      <div className="flex gap-2 pt-2">
        <button type="submit" className="h-11 flex-1 rounded-full bg-brand-600 font-semibold text-white transition hover:bg-brand-700">Apply</button>
        <Link href="/tutors" className="grid h-11 place-items-center rounded-full px-4 text-sm font-medium text-muted hover:bg-ink/5">Reset</Link>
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

function SortLinks({ filters }: { filters: TutorFilters }) {
  const options = [
    ['recommended', 'Recommended'],
    ['experience', 'Most experienced'],
    ['rate_low', 'Lowest rate'],
    ['newest', 'Newest'],
  ] as const
  return (
    <nav aria-label="Sort tutors" className="flex flex-wrap gap-1 rounded-full bg-white p-1 text-sm shadow-soft">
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
