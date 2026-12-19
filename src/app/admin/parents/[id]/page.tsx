import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, BadgeCheck, Phone } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog, nameById } from '@/lib/catalog'
import { PAYMENT_PURPOSES, PAYMENT_STATUSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { resetPassword, setAccountStatus, setPhoneVerified } from '@/app/actions/admin'
import { Badge, DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { AddReferralForm } from '@/components/dashboard/engagement-forms'
import { ConfirmAction } from '@/components/ui/confirm'
import { InlineAction } from '@/components/dashboard/admin-actions'
import { AdminNotes } from '@/components/dashboard/admin-notes'
import { RequestList, type RequestRow } from '@/components/dashboard/request-list'
import { WhatsAppIcon } from '@/components/site/contact'
import type { Payment, Profile } from '@/lib/types'

export default async function AdminParentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin()
  const supabase = await createClient()
  const [{ data: p }, { data: parent }, { data: kids }, { data: reqs }, { data: pays }, catalog, guest] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).eq('role', 'parent').maybeSingle(),
    supabase.from('parents').select('*').eq('id', id).maybeSingle(),
    supabase.from('children').select('*').eq('parent_id', id),
    supabase.from('tutoring_requests').select('id, reference, status, created_at, subject_ids, grade_id').eq('parent_id', id).order('created_at', { ascending: false }),
    supabase.from('payments').select('*').eq('payer_id', id).order('created_at', { ascending: false }),
    getCatalog(),
    supabase.from('profiles').select('phone').eq('id', id).single().then(async ({ data }) =>
      data ? supabase.from('tutoring_requests').select('id', { count: 'exact', head: true }).eq('contact_phone', data.phone).is('parent_id', null) : { count: 0 },
    ),
  ])
  if (!p) notFound()
  const profile = p as Profile
  const payments = (pays ?? []) as Payment[]

  return (
    <>
      <Link href="/admin/parents" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All parents</Link>
      <PageHeader
        title={profile.full_name}
        description={`Parent since ${formatDate(profile.created_at)}`}
        actions={profile.status === 'active' ? <Badge tone="green">Active</Badge> : <Badge tone="red">Suspended</Badge>}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Requests">
            {(reqs ?? []).length ? (
              <RequestList rows={(reqs ?? []) as RequestRow[]} hrefBase="/admin/requests" subjects={new Map(catalog.subjects.map((s) => [s.id, s.name]))} grades={new Map(catalog.grades.map((g) => [g.id, g.name]))} />
            ) : (
              <p className="text-sm text-muted">No requests linked to this account.</p>
            )}
            {(guest.count ?? 0) > 0 && !profile.phone_verified && (
              <p className="mt-4 rounded-xl bg-gold-50 p-3 text-sm">{guest.count} guest request(s) were made from this phone number. Verify the phone number to link them.</p>
            )}
          </Section>
          <Section title="Children">
            {(kids ?? []).length ? (
              <ul className="divide-y divide-ink/8 text-sm">
                {(kids ?? []).map((k) => (
                  <li key={k.id} className="py-2.5"><strong>{k.full_name}</strong> · {nameById(catalog.grades, k.grade_id)}{k.school ? ` · ${k.school}` : ''}{k.notes && <span className="block text-muted">{k.notes}</span>}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No children added.</p>
            )}
          </Section>
          <Section title="Payments">
            {payments.length ? (
              <ul className="space-y-1 text-sm">
                {payments.map((pay) => (
                  <li key={pay.id}>
                    <Link href={`/admin/payments/${pay.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-sand/40">
                      <span><span className="font-mono">{pay.reference}</span> · {PAYMENT_PURPOSES[pay.purpose]} · {money(pay.amount, pay.currency)}</span>
                      <Badge tone={PAYMENT_STATUSES[pay.status].tone}>{PAYMENT_STATUSES[pay.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No payments.</p>
            )}
          </Section>
        </div>
        <aside className="space-y-6">
          <Section title="Contact & account">
            <DefinitionList
              items={[
                ['Phone', <span key="ph">{formatPhone(profile.phone)} {profile.phone_verified ? <BadgeCheck className="inline size-4 text-brand-600" /> : <span className="text-xs text-muted">(not verified)</span>}</span>],
                ['WhatsApp', parent?.whatsapp_phone ? formatPhone(parent.whatsapp_phone) : '—'],
                ['Area', nameById(catalog.locations, parent?.location_id)],
                ['Address', parent?.address_detail ?? '—'],
                ['Referral code', <span key="rc" className="font-mono">{parent?.referral_code ?? '—'}</span>],
              ]}
            />
            {parent && !parent.referred_by && (
              <div className="mt-4 border-t border-ink/8 pt-4">
                <AddReferralForm referredId={id} />
              </div>
            )}
            {parent?.referred_by && (
              <p className="mt-3 text-sm text-muted">Referred by <Link href={`/admin/parents/${parent.referred_by}`} className="text-brand-700 hover:underline">another family</Link> · <Link href="/admin/referrals?status=all" className="text-brand-700 hover:underline">referrals</Link></p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={telLink(profile.phone)!} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 text-sm font-semibold text-white"><Phone className="size-4" /> Call</a>
              <a href={whatsappLink(parent?.whatsapp_phone || profile.phone)!} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-sm font-semibold text-white"><WhatsAppIcon className="size-4" /> WhatsApp</a>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/8 pt-4">
              {profile.phone_verified ? (
                <InlineAction action={setPhoneVerified} values={{ id: profile.id, value: 'false' }}>Unmark phone verified</InlineAction>
              ) : (
                <ConfirmAction action={setPhoneVerified} values={{ id: profile.id, value: 'true' }} label="Mark phone verified" variant="primary" title="Confirm this phone number?" description="Only confirm after you have spoken with this parent on this number. Guest requests from this number will be linked to their account." confirmLabel="Confirm" />
              )}
              <ConfirmAction action={resetPassword} values={{ id: profile.id }} label="Reset password" title="Reset this parent’s password?" description="A new temporary password will be shown. Tell the parent by phone." confirmLabel="Reset" />
              {profile.status === 'active' ? (
                <ConfirmAction action={setAccountStatus} values={{ id: profile.id, status: 'suspended' }} label="Suspend" variant="dangerOutline" confirmVariant="danger" title="Suspend this account?" description="The parent will not be able to log in." confirmLabel="Suspend" />
              ) : (
                <InlineAction action={setAccountStatus} values={{ id: profile.id, status: 'active' }}>Reactivate</InlineAction>
              )}
            </div>
          </Section>
          <AdminNotes entity="parent" entityId={profile.id} />
        </aside>
      </div>
    </>
  )
}
