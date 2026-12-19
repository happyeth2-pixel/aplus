import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, ArrowLeft } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PAYMENT_PURPOSES, PAYMENT_STATUSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { reviewPayment } from '@/app/actions/admin'
import { Badge, DefinitionList, PageHeader, Section } from '@/components/ui/misc'
import { ConfirmAction } from '@/components/ui/confirm'
import { AdminNotes } from '@/components/dashboard/admin-notes'
import type { Payment } from '@/lib/types'

export default async function AdminPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin()
  const supabase = await createClient()
  const { data } = await supabase
    .from('payments')
    .select('*, payment_methods(name, account_number), payer:profiles!payments_payer_id_fkey(id, full_name, phone, role), reviewer:profiles!payments_reviewed_by_fkey(full_name), tutoring_requests(id, reference), invoices(id, reference, total, paid_amount)')
    .eq('id', id)
    .maybeSingle()
  if (!data) notFound()
  const p = data as unknown as Payment & {
    payment_methods: { name: string; account_number: string | null } | null
    payer: { id: string; full_name: string; phone: string; role: string } | null
    reviewer: { full_name: string } | null
    tutoring_requests: { id: string; reference: string } | null
    invoices: { id: string; reference: string; total: number; paid_amount: number } | null
  }
  let proofUrl: string | null = null
  let proofIsPdf = false
  if (p.proof_path) {
    const { data: signed } = await supabase.storage.from('payment-proofs').createSignedUrl(p.proof_path, 600)
    proofUrl = signed?.signedUrl ?? null
    proofIsPdf = p.proof_path.toLowerCase().endsWith('.pdf')
  }
  const st = PAYMENT_STATUSES[p.status]
  const payerHref = p.payer ? (p.payer.role === 'tutor' ? `/admin/tutors/${p.payer.id}` : `/admin/parents/${p.payer.id}`) : null

  return (
    <>
      <Link href="/admin/payments" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All payments</Link>
      <PageHeader title={`Payment ${p.reference}`} description={`Submitted ${formatDate(p.created_at, true)}`} actions={<Badge tone={st.tone}>{st.label}</Badge>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Details">
            <DefinitionList
              items={[
                ['Amount', <strong key="a" className="text-lg">{money(p.amount, p.currency)}</strong>],
                ['For', PAYMENT_PURPOSES[p.purpose]],
                ['Payer', p.payer ? <Link key="p" href={payerHref!} className="text-brand-700 hover:underline">{p.payer.full_name} · {formatPhone(p.payer.phone)}</Link> : '—'],
                ['Method', p.payment_methods?.name ?? '—'],
                ['To account', p.payment_methods?.account_number ?? '—'],
                ['Transaction reference', <span key="t" className="font-mono">{p.transaction_ref ?? '—'}</span>],
                ['Request', p.tutoring_requests ? <Link key="r" href={`/admin/requests/${p.tutoring_requests.id}`} className="text-brand-700 hover:underline">{p.tutoring_requests.reference}</Link> : '—'],
                ...(p.invoices
                  ? ([['Invoice', <Link key="i" href={`/admin/invoices/${p.invoices.id}`} className="text-brand-700 hover:underline">{p.invoices.reference} · total {money(p.invoices.total, p.currency)}, paid {money(p.invoices.paid_amount, p.currency)}</Link>]] as [string, React.ReactNode][])
                  : []),
                ['Payer note', p.payer_note ?? '—'],
                ['Reviewed', p.reviewed_at ? `${formatDate(p.reviewed_at, true)} by ${p.reviewer?.full_name ?? 'staff'}` : '—'],
                ['Admin note', p.admin_note ?? '—'],
              ]}
            />
          </Section>
          <Section title="Proof of payment" description="Uploaded by the payer. A screenshot is NOT proof — check the actual account.">
            {proofUrl ? (
              proofIsPdf ? (
                <a href={proofUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Open PDF receipt</a>
              ) : (
                <a href={proofUrl} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={proofUrl} alt="Payment proof uploaded by payer" className="max-h-[520px] rounded-xl border border-ink/10" />
                </a>
              )
            ) : (
              <p className="text-sm text-muted">No file uploaded.</p>
            )}
          </Section>
        </div>
        <aside className="space-y-6">
          <Section title="Verify">
            <div className="mb-4 flex gap-2 rounded-xl bg-gold-50 p-3 text-sm">
              <AlertTriangle className="size-5 shrink-0 text-gold-600" />
              <p>Before approving, confirm that <strong>{money(p.amount, p.currency)}</strong> with reference <strong className="font-mono">{p.transaction_ref ?? '—'}</strong> actually arrived in the agency’s account.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.status !== 'approved' && (
                <ConfirmAction action={reviewPayment} values={{ id: p.id, decision: 'approved' }} label="Approve payment" variant="primary" title="Approve this payment?" description="I confirm the money was received in the agency’s account. The payer will be notified and a receipt will be issued." confirmLabel="Approve" noteName="note" noteLabel="Note (optional)" />
              )}
              {p.status !== 'rejected' && (
                <ConfirmAction action={reviewPayment} values={{ id: p.id, decision: 'rejected' }} label="Reject" variant="dangerOutline" confirmVariant="danger" title="Reject this payment?" noteName="note" noteLabel="Reason (shown to the payer)" noteRequired confirmLabel="Reject" />
              )}
              {p.status !== 'pending' && (
                <ConfirmAction action={reviewPayment} values={{ id: p.id, decision: 'pending' }} label="Move back to pending" variant="ghost" title="Move back to pending?" confirmLabel="Confirm" />
              )}
            </div>
            {p.status === 'approved' && <Link href={`/receipt/${p.id}`} className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">View receipt →</Link>}
          </Section>
          <AdminNotes entity="payment" entityId={p.id} />
        </aside>
      </div>
    </>
  )
}
