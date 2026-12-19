import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { PageHeader, Section } from '@/components/ui/misc'
import { CreateUserForm } from '@/components/dashboard/admin-forms'

export const metadata: Metadata = { title: 'New account' }

export default async function NewUserPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const me = await requireAdmin()
  const { role } = await searchParams
  return (
    <>
      <PageHeader title="Create an account" description="For parents and tutors who registered by phone or in person. They log in with their phone number." />
      <Section title="Account details" className="max-w-xl">
        <CreateUserForm defaultRole={role === 'tutor' || role === 'admin' ? role : 'parent'} canCreateAdmin={me.role === 'super_admin'} />
      </Section>
    </>
  )
}
