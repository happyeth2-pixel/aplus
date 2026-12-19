import { requestStatus } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'

export interface TimelineEvent {
  id: number
  from_status: string | null
  to_status: string | null
  note: string | null
  is_public: boolean
  created_at: string
}

export function Timeline({ events, showPrivate = false }: { events: TimelineEvent[]; showPrivate?: boolean }) {
  const list = events.filter((e) => showPrivate || e.is_public)
  if (!list.length) return <p className="text-sm text-muted">No updates yet.</p>
  return (
    <ol className="relative space-y-5 border-l border-ink/10 pl-6">
      {list.map((e, i) => (
        <li key={e.id} className="relative">
          <span className={cn('absolute top-1 -left-[29px] size-3 rounded-full ring-4 ring-white', i === list.length - 1 ? 'bg-brand-600' : 'bg-ink/20')} />
          <p className="text-sm font-semibold">
            {e.to_status ? requestStatus(e.to_status).label : 'Note'}
            {!e.is_public && <span className="ml-2 rounded bg-ink/5 px-1.5 py-0.5 text-xs font-medium text-muted">Internal</span>}
          </p>
          {e.note && <p className="mt-0.5 text-sm text-ink/80">{e.note}</p>}
          <p className="mt-0.5 text-xs text-muted">{formatDate(e.created_at, true)}</p>
        </li>
      ))}
    </ol>
  )
}
