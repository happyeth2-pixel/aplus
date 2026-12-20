import Link from 'next/link'
import { AlertTriangle, ArrowRight, BadgeCheck, Briefcase, CalendarCheck, Wallet, CheckCircle2, Clock, Coins, Eye, PenLine, XCircle } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { loadOwnTutor } from '@/lib/tutor-data'
import { getSettings } from '@/lib/settings'
import { APPLICATION_STATUSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { Badge, DashHero, QuickTiles, Section, StatCard } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'
import { AreaChart, BarChart, ChartCard, SERIES, bucketByMonth, lastMonths } from '@/components/dashboard/charts'

export default async function TutorHome() {
  const profile = await requireRole(['tutor'])
  const supabase = await createClient()
  const [{ tutor, checklist }, { site, pricing }, { count: assignments }, { count: students }, { data: earnings }, { data: fees }] = await Promise.all([
    loadOwnTutor(profile.id),
    getSettings(),
    supabase.from('tutor_assignments').select('id', { count: 'exact', head: true }),
    supabase.from('tutor_placements').select('id', { count: 'exact', head: true }).in('status', ['trial', 'active']),
    supabase.from('tutor_earnings').select('tutor_amount, status, payout_reference').eq('status', 'paid').is('payout_reference', null),
    supabase.from('tutor_charges').select('amount, paid_amount').eq('status', 'open'),
  ])
  const feesDue = (fees ?? []).reduce((s, f) => s + Number(f.amount) - Number(f.paid_amount), 0)
  const ready = (earnings ?? []).reduce((s, e) => s + Number(e.tutor_amount), 0)
  const months = lastMonths(6)
  const [{ data: lessonRows }, { data: earnRows }] = await Promise.all([
    supabase.from('lessons').select('lesson_date, hours').eq('tutor_id', profile.id).gte('lesson_date', months[0].start.toISOString().slice(0, 10)),
    supabase.from('tutor_earnings').select('period_start, tutor_amount').gte('period_start', months[0].start.toISOString().slice(0, 10)),
  ])
  const hours = bucketByMonth(lessonRows ?? [], months, (r) => r.lesson_date, (r) => Number(r.hours))
  const earned = bucketByMonth(earnRows ?? [], months, (r) => r.period_start, (r) => Number(r.tutor_amount))
  const hasActivity = hours.some((h) => h.value > 0) || earned.some((e) => e.value > 0)
  const status = APPLICATION_STATUSES[tutor.application_status]
  const done = checklist.filter((c) => c.done).length

  return (
    <>
      <DashHero
        greeting={status.label}
        title={`Hello, ${tutor.first_name || profile.full_name.split(' ')[0]} 👋`}
        subtitle="Your profile, students, earnings and fees, all in one place."
        actions={
          <>
            <ButtonLink href="/tutor/placements" size="sm" variant="gold"><PenLine className="size-4" /> Log a lesson</ButtonLink>
            <ButtonLink href="/tutor/application" size="sm" variant="secondary">Edit my profile</ButtonLink>
          </>
        }
      />

      {feesDue > 0 && (
        <a href="/tutor/payments" className="mb-6 flex items-center gap-4 rounded-3xl bg-gradient-to-r from-gold-500 to-sun p-4 text-white shadow-lg shadow-gold-500/25 transition hover:-translate-y-0.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/25"><Coins className="size-6" /></span>
          <span className="flex-1">
            <span className="block font-bold">You have a fee to pay A Plus: {money(feesDue, pricing.currency)}</span>
            <span className="block text-sm text-white/85">Pay by bank or telebirr and upload the screenshot.</span>
          </span>
          <ArrowRight className="size-5" />
        </a>
      )}

      <QuickTiles
        items={[
          { href: '/tutor/placements', label: 'Students & lessons', icon: CalendarCheck },
          { href: '/tutor/assignments', label: 'Assignments', icon: Briefcase, badge: assignments ?? 0 },
          { href: '/tutor/earnings', label: 'Earnings', icon: Wallet },
          { href: '/tutor/payments', label: 'Fees to A Plus', icon: Coins, badge: (fees ?? []).length },
          { href: '/tutor/application', label: 'My profile', icon: Eye },
        ]}
      />

      <StatusPanel status={tutor.application_status} correction={tutor.correction_notes} rejection={tutor.rejection_reason} submittedAt={tutor.submitted_at} progress={{ done, total: checklist.length }} />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-4 p-5">
          <div className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><BadgeCheck className="size-6" /></div>
          <div>
            <Badge tone={status.tone}>{status.label}</Badge>
            <p className="mt-1 text-sm text-muted">Application status</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <div className="grid size-12 place-items-center rounded-xl bg-gold-50 text-gold-600"><Eye className="size-6" /></div>
          <div>
            <p className="font-semibold">{tutor.is_published ? 'Visible to parents' : 'Not public'}</p>
            <p className="text-sm text-muted">{tutor.is_verified ? 'Verified badge shown' : 'Not yet verified'}</p>
          </div>
        </div>
        <StatCard label="Assignments" value={assignments ?? 0} icon={Briefcase} href="/tutor/assignments" tone="blue" />
      </div>

      {((students ?? 0) > 0 || ready > 0) && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
          <StatCard label="Current students — log lessons" value={students ?? 0} icon={CalendarCheck} href="/tutor/placements" />
          <StatCard label="Earnings ready for payout" value={money(ready)} icon={Wallet} href="/tutor/earnings" tone="amber" />
        </div>
      )}

      {hasActivity && (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <ChartCard title="Teaching hours · 6 months" value={hours.reduce((a, b) => a + b.value, 0)} accent={SERIES[2]}>
            <BarChart data={hours} color={SERIES[2]} />
          </ChartCard>
          <ChartCard title="Your earnings · 6 months" value={money(earned.reduce((a, b) => a + b.value, 0))} accent={SERIES[1]}>
            <AreaChart id="earn" data={earned} color={SERIES[1]} format={(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))} />
          </ChartCard>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {tutor.is_published && tutor.slug && (
          <Section title="Your public profile" description="This is what parents see. Your last name and phone number are never shown publicly.">
            <ButtonLink href={`/tutors/${tutor.slug}`} variant="secondary" size="sm">View my public profile <ArrowRight className="size-4" /></ButtonLink>
          </Section>
        )}
        <Section title="Questions?" description="Contact our tutor coordinator.">
          <ContactButtons site={site} size="sm" message={`Hello, I am tutor ${profile.full_name}.`} />
        </Section>
      </div>
    </>
  )
}

function StatusPanel({
  status,
  correction,
  rejection,
  submittedAt,
  progress,
}: {
  status: string
  correction: string | null
  rejection: string | null
  submittedAt: string | null
  progress: { done: number; total: number }
}) {
  if (status === 'draft') {
    const pct = Math.round((progress.done / progress.total) * 100)
    return (
      <div className="card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-semibold">Complete your application</p>
            <p className="text-sm text-muted">{progress.done} of {progress.total} steps done. Submit when everything is complete.</p>
          </div>
          <ButtonLink href="/tutor/application">Continue <ArrowRight className="size-4" /></ButtonLink>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/8"><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
    )
  }
  const config = {
    pending: { icon: Clock, cls: 'border-gold-200 bg-gold-50', title: 'Your application is under review', text: `Submitted ${formatDate(submittedAt)}. Our team will check your documents and call you for an interview.` },
    needs_correction: { icon: AlertTriangle, cls: 'border-gold-300 bg-gold-50', title: 'Please update your application', text: correction ?? 'Our team asked for corrections.' },
    approved: { icon: CheckCircle2, cls: 'border-brand-200 bg-brand-50', title: 'You are an approved tutor', text: 'We will contact you when a family matches your profile. Keep your availability up to date.' },
    rejected: { icon: XCircle, cls: 'border-red-200 bg-red-50', title: 'Your application was not approved', text: rejection ?? 'Please contact our office for details.' },
  }[status as 'pending' | 'needs_correction' | 'approved' | 'rejected']
  if (!config) return null
  const Icon = config.icon
  return (
    <div className={`flex gap-4 rounded-2xl border p-5 ${config.cls}`}>
      <Icon className="mt-0.5 size-6 shrink-0" />
      <div className="flex-1">
        <p className="font-semibold">{config.title}</p>
        <p className="mt-1 text-sm whitespace-pre-line">{config.text}</p>
        {status === 'needs_correction' && (
          <Link href="/tutor/application" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">Update application <ArrowRight className="size-4" /></Link>
        )}
      </div>
    </div>
  )
}
