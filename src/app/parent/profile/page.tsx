import { BadgeCheck } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/catalog'
import { formatPhone } from '@/lib/phone'
import { Badge, PageHeader, Section } from '@/components/ui/misc'
import { ChangePasswordForm, ParentProfileForm } from '@/components/dashboard/parent-forms'

export default async function ParentProfilePage() {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const [catalog, { data: parent }] = await Promise.all([getCatalog(), supabase.from('parents').select('*').eq('id', profile.id).single()])
  return (
    <>
      <PageHeader title="My profile" />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Section title="Details">
          <ParentProfileForm
            locations={catalog.locations}
            defaults={{
              full_name: profile.full_name,
              location_id: parent?.location_id ?? null,
              address_detail: parent?.address_detail ?? null,
              whatsapp_phone: parent?.whatsapp_phone ?? null,
            }}
          />
        </Section>
        <div className="space-y-6">
          <Section title="Login phone number">
            <p className="text-lg font-semibold">{formatPhone(profile.phone)}</p>
            <div className="mt-2">
              {profile.phone_verified ? (
                <Badge tone="green"><BadgeCheck className="size-3.5" /> Confirmed by our office</Badge>
              ) : (
                <Badge tone="gray">Not yet confirmed</Badge>
              )}
            </div>
            <p className="mt-3 text-sm text-muted">To change your login number, contact our office.</p>
          </Section>
          <Section title="Change password">
            <ChangePasswordForm />
          </Section>
        </div>
      </div>
    </>
  )
}
