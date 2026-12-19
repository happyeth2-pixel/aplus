import { requireRole } from '@/lib/auth'
import { formatPhone } from '@/lib/phone'
import { PageHeader, Section } from '@/components/ui/misc'
import { ChangePasswordForm } from '@/components/dashboard/parent-forms'

export default async function TutorAccountPage() {
  const profile = await requireRole(['tutor'])
  return (
    <>
      <PageHeader title="Account" />
      <div className="grid max-w-3xl gap-6 md:grid-cols-2">
        <Section title="Login phone number">
          <p className="text-lg font-semibold">{formatPhone(profile.phone)}</p>
          <p className="mt-2 text-sm text-muted">To change your login number, contact our office.</p>
        </Section>
        <Section title="Change password">
          <ChangePasswordForm />
        </Section>
      </div>
    </>
  )
}
