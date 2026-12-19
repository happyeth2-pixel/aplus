import { Trash2, Users } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { deleteChild } from '@/app/actions/parent'
import { EmptyState, PageHeader, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { ChildForm } from '@/components/dashboard/parent-forms'

export default async function ChildrenPage() {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const [catalog, { data }] = await Promise.all([
    getCatalog(),
    supabase.from('children').select('*').eq('parent_id', profile.id).order('created_at'),
  ])
  const kids = data ?? []
  return (
    <>
      <PageHeader title="Children" description="Add your children so requests and progress reports are easy to follow." />
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <Section title="Your children">
          {kids.length ? (
            <ul className="divide-y divide-ink/8">
              {kids.map((k) => (
                <li key={k.id} className="flex items-center gap-4 py-3.5">
                  <div className="grid size-11 place-items-center rounded-full bg-brand-50 font-semibold text-brand-700">{k.full_name[0]}</div>
                  <div className="flex-1">
                    <p className="font-semibold">{k.full_name}</p>
                    <p className="text-sm text-muted">{[nameById(catalog.grades, k.grade_id), k.school].filter((v) => v && v !== '—').join(' · ') || 'No details'}</p>
                  </div>
                  <ConfirmAction
                    action={deleteChild}
                    values={{ id: k.id }}
                    label={<Trash2 className="size-4" />}
                    variant="ghost"
                    confirmVariant="danger"
                    title={`Remove ${k.full_name}?`}
                    description="Past requests are kept."
                    confirmLabel="Remove"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Users} title="No children added" description="Use the form to add your first child." />
          )}
        </Section>
        <Section title="Add a child">
          <ChildForm grades={catalog.grades} />
        </Section>
      </div>
    </>
  )
}
