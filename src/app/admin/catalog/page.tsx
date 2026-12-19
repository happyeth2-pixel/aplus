import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { toggleCatalogItem } from '@/app/actions/admin'
import { PageHeader, Section } from '@/components/ui/misc'
import { CatalogForm } from '@/components/dashboard/admin-forms'
import { InlineAction } from '@/components/dashboard/admin-actions'

export const metadata: Metadata = { title: 'Subjects, grades & areas' }

const SUBJECT_CATS = ['core', 'language', 'science', 'social', 'tech', 'early', 'exam', 'general'].map((v) => ({ value: v, label: v }))
const GRADE_LEVELS = ['kg', 'primary', 'middle', 'secondary', 'other'].map((v) => ({ value: v, label: v }))

type Item = { id: number; name: string; name_am: string | null; is_active: boolean; sort_order: number; category?: string; level?: string; city?: string }

export default async function CatalogPage() {
  await requireAdmin()
  const supabase = await createClient()
  const [s, g, l] = await Promise.all([
    supabase.from('subjects').select('*').order('sort_order'),
    supabase.from('grades').select('*').order('sort_order'),
    supabase.from('locations').select('*').order('sort_order'),
  ])
  const blocks: { table: string; title: string; extraLabel: string; extraOptions?: { value: string; label: string }[]; rows: Item[]; extraOf: (i: Item) => string }[] = [
    { table: 'subjects', title: 'Subjects', extraLabel: 'Category', extraOptions: SUBJECT_CATS, rows: (s.data ?? []) as Item[], extraOf: (i) => i.category ?? 'general' },
    { table: 'grades', title: 'Grades', extraLabel: 'Level', extraOptions: GRADE_LEVELS, rows: (g.data ?? []) as Item[], extraOf: (i) => i.level ?? 'other' },
    { table: 'locations', title: 'Areas (sub-cities)', extraLabel: 'City', rows: (l.data ?? []) as Item[], extraOf: (i) => i.city ?? 'Addis Ababa' },
  ]
  return (
    <>
      <PageHeader title="Subjects, grades & areas" description="These lists drive the website filters, request form and tutor applications. Deactivate instead of deleting to keep history." />
      <div className="space-y-8">
        {blocks.map((b) => (
          <Section key={b.table} title={b.title}>
            <div className="mb-5 rounded-xl bg-sand/40 p-4">
              <p className="mb-3 text-sm font-semibold">Add new</p>
              <CatalogForm table={b.table} extraLabel={b.extraLabel} extraOptions={b.extraOptions} />
            </div>
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-brand-700">Edit {b.rows.length} existing</summary>
              <ul className="mt-4 space-y-3">
                {b.rows.map((item) => (
                  <li key={item.id} className={`rounded-xl border border-ink/8 p-3 ${item.is_active ? '' : 'opacity-60'}`}>
                    <CatalogForm table={b.table} extraLabel={b.extraLabel} extraOptions={b.extraOptions} item={{ id: item.id, name: item.name, name_am: item.name_am, sort_order: item.sort_order, extra: b.extraOf(item) }} />
                    <div className="mt-2">
                      <InlineAction action={toggleCatalogItem} values={{ table: b.table, id: String(item.id), value: String(!item.is_active) }} variant="ghost">
                        {item.is_active ? 'Deactivate' : 'Activate'}
                      </InlineAction>
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          </Section>
        ))}
      </div>
    </>
  )
}
