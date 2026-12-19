import type { Metadata } from 'next'
import Link from 'next/link'
import { getCatalog } from '@/lib/catalog'
import { getDict, localizeCatalog } from '@/lib/i18n/server'
import { BookShelf } from '@/components/fx/book-shelf'

export const metadata: Metadata = {
  title: 'Subjects & grades',
  description: 'Home tutoring for KG to Grade 12: mathematics, sciences, languages, social studies and national exam preparation.',
}

const GROUP_LABEL: Record<string, string> = {
  core: 'Core', language: 'Languages', science: 'Sciences', social: 'Social sciences', tech: 'Technology', early: 'Early learning', exam: 'Exam preparation', general: 'Other',
}
const LEVEL_COLORS = ['#f26b3a', '#10b5a0', '#8b5cf6', '#2f9bff', '#e09a00']

export default async function SubjectsPage() {
  const [raw, { locale, t }] = await Promise.all([getCatalog(), getDict()])
  const { subjects, grades } = localizeCatalog(raw, locale)
  const levels = [...new Set(grades.map((g) => g.level))]

  return (
    <section className="container-page py-12 sm:py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{t.fx.shelfTitle}</h1>
      <div className="mt-10">
        {subjects.length ? (
          <BookShelf
            books={subjects.map((s) => ({ id: s.id, name: s.name, group: GROUP_LABEL[s.category] ?? s.category }))}
            labels={{ findTutors: t.fx.findTutors, request: t.fx.requestSubject, close: t.fx.close, hint: t.fx.shelfHint }}
          />
        ) : (
          <p className="text-muted">Subjects will appear here once configured.</p>
        )}
      </div>

      <h2 className="mt-16 text-3xl font-bold tracking-tight">{t.search.grade}</h2>
      <div className="mt-6 space-y-4">
        {levels.map((level, li) => (
          <div key={level} className="flex flex-wrap gap-2" data-reveal style={{ ['--i' as string]: li }}>
            {grades
              .filter((g) => g.level === level)
              .map((g) => (
                <Link
                  key={g.id}
                  href={`/tutors?grade=${g.id}`}
                  className="rounded-full px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  style={{ background: LEVEL_COLORS[li % LEVEL_COLORS.length] }}
                >
                  {g.name}
                </Link>
              ))}
          </div>
        ))}
      </div>
    </section>
  )
}
