import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { PageHeader } from '@/components/ui/misc'
import { TutorAdminList } from '@/components/dashboard/tutor-admin-list'
import { pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Tutor applications' }

const STATUSES = [
  { value: 'pending', label: 'To review' },
  { value: 'needs_correction', label: 'Corrections requested' },
  { value: 'draft', label: 'Not submitted' },
  { value: 'rejected', label: 'Rejected' },
]

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const current = STATUSES.some((s) => s.value === sp.status) ? sp.status! : 'pending'
  return (
    <>
      <PageHeader title="Tutor applications" description="Applications stay invisible to the public until you approve and publish them." />
      <TutorAdminList base="/admin/applications" statuses={STATUSES} current={current} q={sp.q} page={pageFrom(sp)} />
    </>
  )
}
