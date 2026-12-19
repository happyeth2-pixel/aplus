import Link from 'next/link'
import { Receipt } from 'lucide-react'
import { PAYMENT_PURPOSES, PAYMENT_STATUSES } from '@/lib/constants'
import { formatDate, money } from '@/lib/format'
import { Badge, EmptyState } from '@/components/ui/misc'
import type { Payment } from '@/lib/types'

export function PaymentHistory({ payments, methods }: { payments: Payment[]; methods: Map<number, string> }) {
  if (!payments.length) return <EmptyState icon={Receipt} title="No payments yet" description="Payments you make to the agency will appear here with their verification status." />
  return (
    <div className="-mx-5 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-ink/8 text-left text-xs tracking-wide text-muted uppercase">
            <th className="px-5 py-2.5 font-semibold sm:px-3">Reference</th>
            <th className="px-3 py-2.5 font-semibold">For</th>
            <th className="px-3 py-2.5 font-semibold">Amount</th>
            <th className="px-3 py-2.5 font-semibold">Method</th>
            <th className="px-3 py-2.5 font-semibold">Date</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="px-3 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/6">
          {payments.map((p) => {
            const st = PAYMENT_STATUSES[p.status]
            return (
              <tr key={p.id}>
                <td className="px-5 py-3 font-mono font-semibold sm:px-3">{p.reference}</td>
                <td className="px-3 py-3">{PAYMENT_PURPOSES[p.purpose] ?? p.purpose}</td>
                <td className="px-3 py-3 font-semibold tabular-nums">{money(p.amount, p.currency)}</td>
                <td className="px-3 py-3">{p.method_id ? methods.get(p.method_id) ?? '—' : '—'}{p.transaction_ref && <span className="block text-xs text-muted">Ref {p.transaction_ref}</span>}</td>
                <td className="px-3 py-3 text-muted">{formatDate(p.created_at)}</td>
                <td className="px-3 py-3">
                  <Badge tone={st.tone}>{st.label}</Badge>
                  {p.status === 'rejected' && p.admin_note && <span className="mt-1 block max-w-48 text-xs text-red-700">{p.admin_note}</span>}
                </td>
                <td className="px-3 py-3 text-right">
                  {p.status === 'approved' && (
                    <Link href={`/receipt/${p.id}`} className="font-semibold text-brand-700 hover:underline">Receipt</Link>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
