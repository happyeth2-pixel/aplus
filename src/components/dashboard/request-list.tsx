import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { requestStatus } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { Badge } from '@/components/ui/misc'

export interface RequestRow {
  id: string
  reference: string
  status: string
  created_at: string
  subject_ids: number[]
  grade_id: number | null
  contact_name?: string
  contact_phone?: string
}

export function RequestStatusBadge({ status }: { status: string }) {
  const s = requestStatus(status)
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function RequestList({
  rows,
  hrefBase,
  subjects,
  grades,
  showContact = false,
}: {
  rows: RequestRow[]
  hrefBase: string
  subjects: Map<number, string>
  grades: Map<number, string>
  showContact?: boolean
}) {
  return (
    <ul className="divide-y divide-ink/8">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={`${hrefBase}/${r.id}`} className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3.5 transition hover:bg-sand/40">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold">{r.reference}</span>
                <RequestStatusBadge status={r.status} />
              </div>
              <p className="mt-1 truncate text-sm text-muted">
                {showContact && r.contact_name ? `${r.contact_name} · ` : ''}
                {r.grade_id ? grades.get(r.grade_id) : 'Grade —'} · {r.subject_ids.map((id) => subjects.get(id)).filter(Boolean).join(', ') || 'Subjects —'}
              </p>
            </div>
            <span className="hidden text-sm text-muted sm:block">{formatDate(r.created_at)}</span>
            <ChevronRight className="size-4 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
