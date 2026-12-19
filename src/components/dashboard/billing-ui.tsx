import Link from 'next/link'
import { CalendarCheck, ReceiptText } from 'lucide-react'
import { adminSetLessonStatus, deleteLesson, reviewLesson } from '@/app/actions/billing'
import { INVOICE_STATUSES, LESSON_STATUSES, PLACEMENT_STATUSES, periodLabel } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { Badge, EmptyState } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { InlineAction } from '@/components/dashboard/admin-actions'

export interface LessonRow {
  id: string
  lesson_date: string
  hours: number
  is_trial: boolean
  topic: string | null
  notes: string | null
  status: keyof typeof LESSON_STATUSES
  parent_comment: string | null
  invoice_id: string | null
}

export function PlacementBadge({ status }: { status: string }) {
  const s = PLACEMENT_STATUSES[status as keyof typeof PLACEMENT_STATUSES] ?? PLACEMENT_STATUSES.ended
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function InvoiceBadge({ status, dueDate }: { status: string; dueDate?: string | null }) {
  const s = INVOICE_STATUSES[status as keyof typeof INVOICE_STATUSES] ?? INVOICE_STATUSES.issued
  const overdue = status === 'issued' && dueDate && dueDate < new Date().toISOString().slice(0, 10)
  return <Badge tone={overdue ? 'red' : s.tone}>{overdue ? 'Overdue' : s.label}</Badge>
}

/** Lesson log. `mode` decides which actions are offered. */
export function LessonTable({ lessons, mode }: { lessons: LessonRow[]; mode: 'admin' | 'tutor' | 'parent' }) {
  if (!lessons.length) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="No lessons logged yet"
        description={mode === 'tutor' ? 'Log each lesson after it happens. The parent confirms it, and confirmed lessons are billed monthly.' : 'Lessons appear here as the tutor logs them.'}
      />
    )
  }
  const totalConfirmed = lessons.filter((l) => l.status === 'confirmed').reduce((s, l) => s + Number(l.hours), 0)
  return (
    <div>
      <ul className="divide-y divide-ink/6">
        {lessons.map((l) => {
          const st = LESSON_STATUSES[l.status]
          const open = !l.invoice_id
          return (
            <li key={l.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3.5">
              <div className="w-24 shrink-0">
                <p className="font-semibold">{formatDate(l.lesson_date)}</p>
                <p className="text-sm text-muted tabular-nums">{Number(l.hours)} h{l.is_trial ? ' · trial' : ''}</p>
              </div>
              <div className="min-w-48 flex-1 text-sm">
                <p className="font-medium">{l.topic ?? 'Lesson'}</p>
                {l.notes && <p className="mt-0.5 whitespace-pre-line text-muted">{l.notes}</p>}
                {l.parent_comment && <p className="mt-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-red-800">Parent: {l.parent_comment}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {l.invoice_id ? <Badge tone="gray">Invoiced</Badge> : <Badge tone={st.tone}>{st.label}</Badge>}
                {open && mode === 'parent' && l.status === 'logged' && (
                  <>
                    <InlineAction action={reviewLesson} values={{ id: l.id, status: 'confirmed' }} variant="primary">Confirm</InlineAction>
                    <ConfirmAction
                      action={reviewLesson}
                      values={{ id: l.id, status: 'disputed' }}
                      label="Report a problem"
                      variant="ghost"
                      title="Report a problem with this lesson"
                      description="The agency will review it before anything is billed. Disputed lessons are not invoiced."
                      noteName="comment"
                      noteLabel="What was wrong?"
                      noteRequired
                      confirmLabel="Send"
                      confirmVariant="danger"
                    />
                  </>
                )}
                {open && mode === 'tutor' && l.status === 'logged' && (
                  <ConfirmAction action={deleteLesson} values={{ id: l.id }} label="Remove" variant="ghost" title="Remove this lesson?" confirmLabel="Remove" confirmVariant="danger" />
                )}
                {open && mode === 'admin' && (
                  <>
                    {l.status !== 'confirmed' && <InlineAction action={adminSetLessonStatus} values={{ id: l.id, status: 'confirmed' }}>Confirm</InlineAction>}
                    {l.status !== 'disputed' && <InlineAction action={adminSetLessonStatus} values={{ id: l.id, status: 'disputed' }} variant="ghost">Dispute</InlineAction>}
                    <ConfirmAction action={adminSetLessonStatus} values={{ id: l.id, status: 'delete' }} label="Delete" variant="ghost" title="Delete this lesson?" description="Use this for lessons that did not happen." confirmLabel="Delete" confirmVariant="danger" />
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 border-t border-ink/8 pt-3 text-sm text-muted">
        {lessons.length} lessons shown · <strong className="text-ink">{totalConfirmed} h confirmed</strong>
      </p>
    </div>
  )
}

export interface InvoiceRow {
  id: string
  reference: string
  kind: string
  period_start: string | null
  total: number
  paid_amount: number
  status: string
  due_date: string | null
  created_at: string
}

export function InvoiceList({ invoices, hrefBase, extra }: { invoices: InvoiceRow[]; hrefBase: string; extra?: (i: InvoiceRow) => React.ReactNode }) {
  if (!invoices.length) return <EmptyState icon={ReceiptText} title="No invoices yet" description="Monthly invoices appear here once lessons are billed." />
  return (
    <ul className="divide-y divide-ink/6">
      {invoices.map((i) => (
        <li key={i.id}>
          <Link href={`${hrefBase}/${i.id}`} className="-mx-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl px-2 py-3 transition hover:bg-sand/40">
            <span className="font-mono font-semibold">{i.reference}</span>
            <span className="text-sm text-muted">{i.kind === 'placement_fee' ? 'Placement fee' : periodLabel(i.period_start)}</span>
            {extra?.(i)}
            <span className="ml-auto font-semibold tabular-nums">{money(i.total)}</span>
            <InvoiceBadge status={i.status} dueDate={i.due_date} />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Months (YYYY-MM) from the placement start up to the current month, newest first. */
export function monthsSince(start: string, max = 12) {
  const out: string[] = []
  const now = new Date()
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const first = start.slice(0, 7)
  while (out.length < max) {
    const m = d.toISOString().slice(0, 7)
    out.push(m)
    if (m <= first) break
    d.setUTCMonth(d.getUTCMonth() - 1)
  }
  return out
}
