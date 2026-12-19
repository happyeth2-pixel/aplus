import type { Metadata } from 'next'
import Link from 'next/link'
import { getCatalog } from '@/lib/catalog'
import { PageHero } from '@/components/site/sections'

export const metadata: Metadata = {
  title: 'Subjects & grades',
  description: 'Home tutoring for KG to Grade 12: mathematics, sciences, languages, social studies and national exam preparation.',
}

const CATEGORY_LABELS: Record<string, string> = {
  core: 'Core subjects',
  language: 'Languages',
  science: 'Sciences',
  social: 'Social sciences',
  tech: 'Technology',
  early: 'Early learning',
  exam: 'Exam preparation',
  general: 'Other',
}

const LEVEL_LABELS: Record<string, string> = { kg: 'Kindergarten', primary: 'Primary (1–6)', middle: 'Middle (7–8)', secondary: 'Secondary (9–12)', other: 'Other' }

export default async function SubjectsPage() {
  const { subjects, grades } = await getCatalog()
  const byCategory = Object.entries(
    subjects.reduce<Record<string, typeof subjects>>((acc, s) => {
      ;(acc[s.category] ??= []).push(s)
      return acc
    }, {}),
  )
  const byLevel = Object.entries(
    grades.reduce<Record<string, typeof grades>>((acc, g) => {
      ;(acc[g.level] ??= []).push(g)
      return acc
    }, {}),
  )

  return (
    <>
      <PageHero eyebrow="Subjects & grades" title="Support for every subject and every grade" description="Choose a subject or grade to see tutors who teach it." />
      <div className="container-page grid gap-12 py-16 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-6 sm:grid-cols-2">
          {byCategory.map(([cat, list]) => (
            <section key={cat} className="card p-6">
              <h2 className="font-sans text-lg font-semibold">{CATEGORY_LABELS[cat] ?? cat}</h2>
              <ul className="mt-4 space-y-1">
                {list.map((s) => (
                  <li key={s.id}>
                    <Link href={`/tutors?subject=${s.id}`} className="flex items-center justify-between rounded-lg px-3 py-2 transition hover:bg-brand-50 hover:text-brand-800">
                      <span>{s.name}</span>
                      {s.name_am && <span className="text-sm text-muted" lang="am">{s.name_am}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {byCategory.length === 0 && <p className="text-muted">Subjects will appear here once configured.</p>}
        </div>
        <aside className="space-y-6">
          {byLevel.map(([level, list]) => (
            <section key={level} className="card p-6">
              <h2 className="font-sans text-base font-semibold">{LEVEL_LABELS[level] ?? level}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {list.map((g) => (
                  <Link key={g.id} href={`/tutors?grade=${g.id}`} className="rounded-full bg-sand px-3 py-1.5 text-sm font-medium transition hover:bg-brand-600 hover:text-white">
                    {g.name}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </aside>
      </div>
    </>
  )
}
