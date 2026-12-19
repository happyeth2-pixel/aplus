import { FileText } from 'lucide-react'
import { periodLabel } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { Badge, EmptyState } from '@/components/ui/misc'

export interface ReportRow {
  id: string
  period_start: string
  summary: string
  strengths: string | null
  improvements: string | null
  next_steps: string | null
  effort: number | null
  understanding: number | null
  status: 'draft' | 'shared'
  shared_at: string | null
  parent_seen_at: string | null
}

function Meter({ label, value }: { label: string; value: number | null }) {
  if (!value) return null
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-28 text-muted">{label}</span>
      <span className="flex gap-1" aria-label={`${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`h-2 w-6 rounded-full ${n <= value ? 'bg-brand-600' : 'bg-ink/10'}`} />
        ))}
      </span>
    </div>
  )
}

export function ProgressReportView({ report, showStatus }: { report: ReportRow; showStatus?: boolean }) {
  return (
    <article className="rounded-2xl border border-ink/10 p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-sans text-base font-semibold">{periodLabel(report.period_start)}</h3>
        {showStatus &&
          (report.status === 'draft' ? (
            <Badge tone="amber">Draft — not visible to family</Badge>
          ) : (
            <Badge tone="green">Shared {formatDate(report.shared_at)}{report.parent_seen_at ? ' · read' : ''}</Badge>
          ))}
      </header>
      <p className="mt-3 text-sm whitespace-pre-line">{report.summary}</p>
      {(report.effort || report.understanding) && (
        <div className="mt-4 space-y-1.5">
          <Meter label="Effort" value={report.effort} />
          <Meter label="Understanding" value={report.understanding} />
        </div>
      )}
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        {report.strengths && (<div><dt className="font-semibold text-brand-800">Strengths</dt><dd className="mt-1 whitespace-pre-line text-ink/80">{report.strengths}</dd></div>)}
        {report.improvements && (<div><dt className="font-semibold text-gold-600">Needs improvement</dt><dd className="mt-1 whitespace-pre-line text-ink/80">{report.improvements}</dd></div>)}
        {report.next_steps && (<div className="sm:col-span-2"><dt className="font-semibold">Next steps</dt><dd className="mt-1 whitespace-pre-line text-ink/80">{report.next_steps}</dd></div>)}
      </dl>
    </article>
  )
}

export function ProgressReportList({ reports, showStatus, empty }: { reports: ReportRow[]; showStatus?: boolean; empty: string }) {
  if (!reports.length) return <EmptyState icon={FileText} title="No progress reports yet" description={empty} />
  return (
    <div className="space-y-4">
      {reports.map((r) => <ProgressReportView key={r.id} report={r} showStatus={showStatus} />)}
    </div>
  )
}
