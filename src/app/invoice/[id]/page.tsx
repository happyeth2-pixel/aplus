import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCurrentProfile, isAdminRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { profileMap } from '@/lib/billing'
import { periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { LogoMark } from '@/components/site/logo'
import { PrintButton } from '@/components/print-button'

export const metadata: Metadata = { title: 'Invoice', robots: { index: false } }

type Inv = {
  id: string; reference: string; kind: string; placement_id: string; period_start: string | null; period_end: string | null; hours: number; rate: number | null
  subtotal: number; adjustment: number; total: number; paid_amount: number; status: string; note: string | null; due_date: string | null; created_at: string
}

export default async function PrintInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await getCurrentProfile()
  if (!profile || profile.role === 'tutor') notFound()
  const admin = isAdminRole(profile.role)
  const supabase = await createClient()
  // Parents read through the restricted view (no commission); admins read the table.
  const { data } = admin
    ? await supabase.from('invoices').select('id, reference, kind, placement_id, parent_id, period_start, period_end, hours, rate, subtotal, adjustment, total, paid_amount, status, note, due_date, created_at').eq('id', id).maybeSingle()
    : await supabase.from('parent_invoices').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()
  const inv = data as Inv & { parent_id?: string | null }
  const [{ site, pricing }, { data: lessons }, { data: placement }] = await Promise.all([
    getSettings(),
    supabase.from('lessons').select('lesson_date, hours, topic, is_trial').eq('invoice_id', id).order('lesson_date'),
    admin ? supabase.from('placements').select('student_name').eq('id', inv.placement_id).maybeSingle() : supabase.from('parent_placements').select('student_name').eq('id', inv.placement_id).maybeSingle(),
  ])
  const billTo = admin ? (inv.parent_id ? (await profileMap(supabase, [inv.parent_id])).get(inv.parent_id) : null) : { full_name: profile.full_name, phone: profile.phone }
  const cur = pricing.currency
  const cancelled = inv.status === 'cancelled'

  return (
    <div className="min-h-dvh bg-[#f6f4ef] px-4 py-10 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-3xl justify-between">
        <a href={admin ? `/admin/invoices/${inv.id}` : `/parent/invoices/${inv.id}`} className="text-sm text-muted hover:text-ink">← Back</a>
        {!cancelled && <PrintButton />}
      </div>
      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-soft sm:p-12 print:shadow-none">
        <header className="flex items-start justify-between border-b border-ink/10 pb-6">
          <div className="flex items-center gap-3">
            <LogoMark className="size-11" />
            <div>
              <p className="font-display text-xl font-semibold">{site.name}</p>
              <p className="text-sm text-muted">{site.address}{site.phone ? ` · ${formatPhone(site.phone)}` : ''}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold tracking-widest text-muted uppercase">Invoice</p>
            <p className="font-mono text-lg font-semibold">{inv.reference}</p>
            <p className="text-sm text-muted">Issued {formatDate(inv.created_at)}</p>
          </div>
        </header>

        {cancelled && <p className="mt-6 rounded-xl bg-red-50 p-4 text-center font-semibold text-red-800">This invoice was cancelled and is not payable.</p>}

        <div className="mt-8 grid gap-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Bill to</p>
            <p className="mt-1 font-semibold">{billTo?.full_name ?? '—'}</p>
            {billTo?.phone && <p className="text-muted">{formatPhone(billTo.phone)}</p>}
            {placement?.student_name && <p className="text-muted">Student: {placement.student_name}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">{inv.kind === 'placement_fee' ? 'For' : 'Period'}</p>
            <p className="mt-1 font-semibold">{inv.kind === 'placement_fee' ? 'Tutor placement fee' : periodLabel(inv.period_start)}</p>
            <p className="text-muted">Due {formatDate(inv.due_date)}</p>
          </div>
        </div>

        {(lessons ?? []).length > 0 && (
          <table className="mt-8 w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs tracking-wide text-muted uppercase">
                <th className="py-2 font-semibold">Date</th>
                <th className="py-2 font-semibold">Lesson</th>
                <th className="py-2 text-right font-semibold">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/6">
              {(lessons ?? []).map((l, i) => (
                <tr key={i}>
                  <td className="py-2">{formatDate(l.lesson_date)}</td>
                  <td className="py-2">{l.topic ?? 'Lesson'}{l.is_trial ? ' (trial)' : ''}</td>
                  <td className="py-2 text-right tabular-nums">{Number(l.hours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <dl className="mt-8 ml-auto max-w-xs space-y-2 text-sm">
          {inv.kind === 'tuition' && inv.rate !== null && (
            <div className="flex justify-between"><dt className="text-muted">{Number(inv.hours)} h × {money(inv.rate, cur)}</dt><dd className="tabular-nums">{money(inv.subtotal, cur)}</dd></div>
          )}
          {Number(inv.adjustment) !== 0 && <div className="flex justify-between"><dt className="text-muted">Adjustment</dt><dd className="tabular-nums">{money(inv.adjustment, cur)}</dd></div>}
          <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{money(inv.total, cur)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Paid</dt><dd className="tabular-nums">{money(inv.paid_amount, cur)}</dd></div>
          <div className="flex justify-between rounded-lg bg-brand-50 px-3 py-2 font-semibold text-brand-900"><dt>Balance due</dt><dd className="tabular-nums">{money(Math.max(Number(inv.total) - Number(inv.paid_amount), 0), cur)}</dd></div>
        </dl>

        {inv.note && <p className="mt-8 rounded-xl bg-sand/50 p-4 text-sm">{inv.note}</p>}
        <p className="mt-10 text-center text-xs text-muted">
          Pay only to the official accounts listed in your {site.name} dashboard, and quote {inv.reference}. Payments are confirmed by our office before they are marked as received.
        </p>
      </article>
    </div>
  )
}
