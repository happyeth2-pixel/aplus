import type { Metadata } from 'next'
import { UserPlus } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { PageHeader } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { TutorAdminList } from '@/components/dashboard/tutor-admin-list'
import { pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Tutors' }

export default async function TutorsAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  return (
    <>
      <PageHeader
        title="Tutors"
        description="Approved tutors. Publish or hide profiles, edit details and manage verification."
        actions={<ButtonLink href="/admin/users/new?role=tutor" size="sm"><UserPlus className="size-4" /> Add tutor manually</ButtonLink>}
      />
      <TutorAdminList base="/admin/tutors" statuses={[{ value: 'approved', label: 'Approved tutors' }]} current="approved" q={sp.q} page={pageFrom(sp)} />
    </>
  )
}
