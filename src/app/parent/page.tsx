import { CalendarCheck, CreditCard, Heart, ListChecks, Plus, ReceiptText, Search, Users } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/catalog'
import { getSettings } from '@/lib/settings'
import { money } from '@/lib/format'
import { DashHero, EmptyState, QuickTiles, Section, StatCard } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'
import { RequestList, type RequestRow } from '@/components/dashboard/request-list'
import { BarChart, ChartCard, SERIES, bucketByMonth, lastMonths } from '@/components/dashboard/charts'

export default async function ParentHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const [{ welcome }, catalog, { site, registration, pricing }, reqs, kids, favs, pays, lessonsToConfirm, openInvoices] = await Promise.all([
    searchParams,
    getCatalog(),
    getSettings(),
    supabase.from('tutoring_requests').select('id, reference, status, created_at, subject_ids, grade_id').eq('parent_id', profile.id).order('created_at', { ascending: false }).limit(5),
    supabase.from('children').select('id', { count: 'exact', head: true }).eq('parent_id', profile.id),
    supabase.from('favorites').select('tutor_id', { count: 'exact', head: true }).eq('parent_id', profile.id),
    supabase.from('payments').select('status, purpose').eq('payer_id', profile.id),
    supabase.from('lessons').select('id', { count: 'exact', head: true }).eq('status', 'logged').is('invoice_id', null),
    supabase.from('parent_invoices').select('total, paid_amount').eq('status', 'issued'),
  ])
  const months = lastMonths(6)
  const { data: lessonRows } = await supabase.from('lessons').select('lesson_date, hours').gte('lesson_date', months[0].start.toISOString().slice(0, 10))
  const lessonHours = bucketByMonth(lessonRows ?? [], months, (r) => r.lesson_date, (r) => Number(r.hours))
  const amountDue = (openInvoices.data ?? []).reduce((s, i) => s + Number(i.total) - Number(i.paid_amount), 0)
  const requests = (reqs.data ?? []) as RequestRow[]
  const subjects = new Map(catalog.subjects.map((s) => [s.id, s.name]))
  const grades = new Map(catalog.grades.map((g) => [g.id, g.name]))
  const feeDue =
    registration.parent_fee_enabled &&
    registration.parent_fee_amount > 0 &&
    !(pays.data ?? []).some((p) => p.purpose === 'parent_registration' && p.status !== 'rejected')

  return (
    <>
      <DashHero
        greeting={site.name}
        title={`Hello, ${profile.full_name.split(' ')[0]} 👋`}
        subtitle="Your requests, tutors, lessons and invoices, all in one place."
        actions={
          <>
            <ButtonLink href="/request" size="sm" variant="gold"><Plus className="size-4" /> New request</ButtonLink>
            <ButtonLink href="/tutors" size="sm" variant="secondary"><Search className="size-4" /> Browse tutors</ButtonLink>
          </>
        }
      />

      <QuickTiles
        items={[
          { href: '/parent/requests', label: 'My requests', icon: ListChecks },
          { href: '/parent/placements', label: 'Tutors & lessons', icon: CalendarCheck, badge: lessonsToConfirm.count ?? 0 },
          { href: '/parent/invoices', label: 'Invoices', icon: ReceiptText, badge: (openInvoices.data ?? []).length },
          { href: '/parent/children', label: 'Children', icon: Users },
          { href: '/parent/favorites', label: 'Saved tutors', icon: Heart },
        ]}
      />

      {welcome && (
        <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50 p-5 text-brand-900">
          <p className="font-semibold">Welcome! Your account is ready.</p>
          <p className="mt-1 text-sm">
            Add your children, save tutors you like, and send a request. If you sent requests before creating your account, our office will link them after confirming your phone number.
          </p>
        </div>
      )}

      {feeDue && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-gold-300 bg-gold-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Registration fee due: {money(registration.parent_fee_amount, pricing.currency)}</p>
            <p className="text-sm text-muted">Pay by bank transfer or mobile money and upload your receipt.</p>
          </div>
          <ButtonLink href="/parent/payments" variant="gold">Pay now</ButtonLink>
        </div>
      )}

      {((lessonsToConfirm.count ?? 0) > 0 || amountDue > 0) && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {(lessonsToConfirm.count ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-5">
              <p className="font-semibold text-brand-900">{lessonsToConfirm.count} lessons to confirm</p>
              <ButtonLink href="/parent/placements" size="sm">Review</ButtonLink>
            </div>
          )}
          {amountDue > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-gold-300 bg-gold-50 p-5">
              <p className="font-semibold">Invoices due: {money(amountDue, pricing.currency)}</p>
              <ButtonLink href="/parent/invoices" size="sm" variant="gold">Pay</ButtonLink>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Requests" value={requests.length} icon={ListChecks} href="/parent/requests" />
        <StatCard label="Children" value={kids.count ?? 0} icon={Users} href="/parent/children" tone="blue" />
        <StatCard label="Saved tutors" value={favs.count ?? 0} icon={Heart} href="/parent/favorites" tone="red" />
        <StatCard label="Payments" value={(pays.data ?? []).length} icon={CreditCard} href="/parent/payments" tone="amber" />
      </div>

      {lessonHours.some((h) => h.value > 0) && (
        <ChartCard title="Tutoring hours · 6 months" value={lessonHours.reduce((a, b) => a + b.value, 0)} accent={SERIES[2]} className="mt-6">
          <BarChart data={lessonHours} color={SERIES[2]} height={160} />
        </ChartCard>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_340px]">
        <Section title="Recent requests" actions={<ButtonLink href="/parent/requests" variant="ghost" size="sm">View all</ButtonLink>}>
          {requests.length ? (
            <RequestList rows={requests} hrefBase="/parent/requests" subjects={subjects} grades={grades} />
          ) : (
            <EmptyState icon={ListChecks} title="No requests yet" description="Tell us what your child needs and we will find the right tutor." action={<ButtonLink href="/request">Request a tutor</ButtonLink>} />
          )}
        </Section>
        <Section title="Contact the agency" description="Final arrangements are always made with our office.">
          <ContactButtons site={site} size="sm" className="flex-col [&>a]:w-full" />
          <p className="mt-4 text-xs text-muted">{site.office_hours}</p>
        </Section>
      </div>
    </>
  )
}
