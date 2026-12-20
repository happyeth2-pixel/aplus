import Link from 'next/link'
import { CheckCircle2, Circle, ClipboardCheck, Coins, CreditCard, GraduationCap, Inbox, ListChecks, Phone, Plus, School, UserPlus, Users } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/catalog'
import { getSettings } from '@/lib/settings'
import { money } from '@/lib/format'
import { DashHero, EmptyState, QuickTiles, Section, StatCard } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { RequestList, type RequestRow } from '@/components/dashboard/request-list'
import { AreaChart, BarChart, ChartCard, Donut, RankBars, SERIES, bucketByMonth, lastMonths } from '@/components/dashboard/charts'

export default async function AdminHome() {
  const profile = await requireAdmin()
  const supabase = await createClient()
  const months = lastMonths(6)
  const since = months[0].start.toISOString()
  const [catalog, { site }, apps, newReqs, activeReqs, pays, msgs, tutors, parents, recent, methods, approvedSum, schoolReqs] = await Promise.all([
    getCatalog(),
    getSettings(),
    supabase.from('tutors').select('id', { count: 'exact', head: true }).eq('application_status', 'pending'),
    supabase.from('tutoring_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('placements').select('id', { count: 'exact', head: true }).in('status', ['trial', 'active']),
    supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('tutors').select('id', { count: 'exact', head: true }).eq('application_status', 'approved').eq('is_published', true),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'parent'),
    supabase.from('tutoring_requests').select('id, reference, status, created_at, subject_ids, grade_id, contact_name').in('status', ['new', 'contacted', 'reviewing']).order('created_at', { ascending: false }).limit(8),
    supabase.from('payment_methods').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('payments').select('amount').eq('status', 'approved').gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
    supabase.from('tutoring_requests').select('id', { count: 'exact', head: true }).eq('status', 'new').eq('client_type', 'school'),
  ])
  const [{ data: payRows }, { data: reqRows }] = await Promise.all([
    supabase.from('payments').select('amount, created_at').eq('status', 'approved').gte('created_at', since),
    supabase.from('tutoring_requests').select('status, created_at, subject_ids').gte('created_at', since),
  ])
  const revenue = bucketByMonth(payRows ?? [], months, (r) => r.created_at, (r) => Number(r.amount))
  const requestsByMonth = bucketByMonth(reqRows ?? [], months, (r) => r.created_at)
  const STAGES: [string, string[]][] = [
    ['New', ['new', 'contacted']],
    ['Matching', ['reviewing', 'tutor_proposed', 'parent_confirmed', 'payment_pending']],
    ['Active', ['active']],
    ['Completed', ['completed']],
    ['Cancelled', ['cancelled']],
  ]
  const pipeline = STAGES.map(([label, sts]) => ({ label, value: (reqRows ?? []).filter((r) => sts.includes(r.status)).length }))
  const subjectCount = new Map<number, number>()
  ;(reqRows ?? []).forEach((r) => (r.subject_ids ?? []).forEach((id: number) => subjectCount.set(id, (subjectCount.get(id) ?? 0) + 1)))
  const topSubjects = [...subjectCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, value]) => ({ label: catalog.subjects.find((x) => x.id === id)?.name ?? `#${id}`, value }))
  const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(Math.round(n)))
  const monthTotal = (approvedSum.data ?? []).reduce((s, p) => s + Number(p.amount), 0)

  const setup = [
    { done: Boolean(site.phone), label: 'Add the office phone number', href: '/admin/settings' },
    { done: Boolean(site.whatsapp || site.phone), label: 'Add a WhatsApp number', href: '/admin/settings' },
    { done: (methods.count ?? 0) > 0, label: 'Add at least one payment method', href: '/admin/payment-methods' },
    { done: (tutors.count ?? 0) > 0, label: 'Approve and publish your first tutor', href: '/admin/applications' },
  ]
  const setupDone = setup.every((s) => s.done)
  const hour = (new Date().getUTCHours() + 3) % 24 // Addis Ababa
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const todo = (newReqs.count ?? 0) + (apps.count ?? 0) + (pays.count ?? 0)

  return (
    <>
      <DashHero
        greeting={`${greeting} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Addis_Ababa' })}`}
        title={`Hi ${profile.full_name.split(' ')[0]} 👋`}
        subtitle={todo ? `${todo} thing${todo > 1 ? 's' : ''} need${todo > 1 ? '' : 's'} you today.` : 'All caught up. Nice work.'}
        actions={
          <>
            <ButtonLink href="/admin/requests/new" size="sm" variant="gold"><Plus className="size-4" /> Phone request</ButtonLink>
            <ButtonLink href="/admin/users/new" size="sm" variant="secondary"><UserPlus className="size-4" /> New account</ButtonLink>
          </>
        }
      />

      <QuickTiles
        items={[
          { href: '/admin/requests?status=new', label: 'Call new requests', icon: Phone, badge: newReqs.count ?? 0 },
          { href: '/admin/requests?type=school', label: 'School requests', icon: School, badge: schoolReqs.count ?? 0 },
          { href: '/admin/payments?status=pending', label: 'Verify payments', icon: CreditCard, badge: pays.count ?? 0 },
          { href: '/admin/applications', label: 'Review tutors', icon: ClipboardCheck, badge: apps.count ?? 0 },
          { href: '/admin/fees', label: 'Tutor fees', icon: Coins },
        ]}
      />

      {!setupDone && (
        <Section title="Finish setting up" description="Complete these steps before announcing the website." className="mb-6 border-gold-200">
          <ul className="grid gap-2 sm:grid-cols-2">
            {setup.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sand/50">
                  {s.done ? <CheckCircle2 className="size-5 text-brand-600" /> : <Circle className="size-5 text-ink/25" />}
                  <span className={s.done ? 'text-muted line-through' : 'font-medium'}>{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="New requests to call" value={newReqs.count ?? 0} icon={ListChecks} href="/admin/requests?status=new" tone="blue" />
        <StatCard label="Applications to review" value={apps.count ?? 0} icon={ClipboardCheck} href="/admin/applications" tone="amber" />
        <StatCard label="Payments to verify" value={pays.count ?? 0} icon={CreditCard} href="/admin/payments?status=pending" tone="amber" />
        <StatCard label="Unread messages" value={msgs.count ?? 0} icon={Inbox} href="/admin/messages" tone="red" />
        <StatCard label="Active placements" value={activeReqs.count ?? 0} icon={ListChecks} href="/admin/placements" />
        <StatCard label="Published tutors" value={tutors.count ?? 0} icon={GraduationCap} href="/admin/tutors" />
        <StatCard label="Parent accounts" value={parents.count ?? 0} icon={Users} href="/admin/parents" tone="blue" />
        <StatCard label="Verified this month" value={money(monthTotal)} icon={CreditCard} href="/admin/payments?status=approved" />
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Verified payments · 6 months" value={money(revenue.reduce((a, b) => a + b.value, 0))} accent={SERIES[1]}>
          <AreaChart id="rev" data={revenue} color={SERIES[1]} format={compact} />
        </ChartCard>
        <ChartCard title="Requests per month" value={requestsByMonth.reduce((a, b) => a + b.value, 0)} accent={SERIES[0]}>
          <BarChart data={requestsByMonth} color={SERIES[0]} />
        </ChartCard>
        <ChartCard title="Request pipeline · 6 months" accent={SERIES[2]}>
          <Donut data={pipeline} center={pipeline.reduce((a, b) => a + b.value, 0)} centerLabel="requests" />
        </ChartCard>
        <ChartCard title="Most requested subjects" accent={SERIES[3]}>
          {topSubjects.length ? <RankBars data={topSubjects} color={SERIES[3]} /> : <p className="py-10 text-center text-sm text-muted">No requests yet.</p>}
        </ChartCard>
      </div>

      <Section title="Open requests" description="New and in-progress requests, newest first." className="mt-8" actions={<ButtonLink href="/admin/requests" variant="ghost" size="sm">All requests</ButtonLink>}>
        {(recent.data ?? []).length ? (
          <RequestList rows={(recent.data ?? []) as RequestRow[]} hrefBase="/admin/requests" showContact subjects={new Map(catalog.subjects.map((s) => [s.id, s.name]))} grades={new Map(catalog.grades.map((g) => [g.id, g.name]))} />
        ) : (
          <EmptyState icon={ListChecks} title="All caught up" description="No open requests right now." />
        )}
      </Section>
    </>
  )
}
