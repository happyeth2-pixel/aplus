import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { getCatalog } from '@/lib/catalog'
import { PageHeader, Section } from '@/components/ui/misc'
import { AdminRequestForm } from '@/components/dashboard/admin-forms'

export const metadata: Metadata = { title: 'New request' }

export default async function NewRequestPage() {
  await requireAdmin()
  const catalog = await getCatalog()
  return (
    <>
      <PageHeader title="New request" description="Record a request that came in by phone, WhatsApp or in person." />
      <Section title="Request details" className="max-w-4xl">
        <AdminRequestForm subjects={catalog.subjects} grades={catalog.grades} locations={catalog.locations} />
      </Section>
    </>
  )
}
