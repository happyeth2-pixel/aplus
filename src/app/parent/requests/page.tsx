import { ListChecks, Plus } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/catalog'
import { EmptyState, PageHeader, Section } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { RequestList, type RequestRow } from '@/components/dashboard/request-list'

export default async function ParentRequestsPage() {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const [catalog, { data }] = await Promise.all([
    getCatalog(),
    supabase.from('tutoring_requests').select('id, reference, status, created_at, subject_ids, grade_id').eq('parent_id', profile.id).order('created_at', { ascending: false }),
  ])
  const rows = (data ?? []) as RequestRow[]
  return (
    <>
      <PageHeader title="My requests" description="Follow each request from first call to active tutoring." actions={<ButtonLink href="/request"><Plus className="size-4" /> New request</ButtonLink>} />
      <Section title={`${rows.length} request${rows.length === 1 ? '' : 's'}`}>
        {rows.length ? (
          <RequestList rows={rows} hrefBase="/parent/requests" subjects={new Map(catalog.subjects.map((s) => [s.id, s.name]))} grades={new Map(catalog.grades.map((g) => [g.id, g.name]))} />
        ) : (
          <EmptyState icon={ListChecks} title="No requests yet" action={<ButtonLink href="/request">Request a tutor</ButtonLink>} />
        )}
      </Section>
    </>
  )
}
