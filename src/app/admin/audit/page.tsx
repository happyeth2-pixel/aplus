import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/format'
import { PageHeader, Pagination } from '@/components/ui/misc'
import { Table, Td, pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Audit log' }
const PAGE = 50
const HIDDEN_KEYS = new Set(['guarantor_phone', 'date_of_birth'])

function summarize(changes: Record<string, unknown> | null, action: string) {
  if (!changes) return '—'
  if (action !== 'UPDATE') return Object.keys(changes).length + ' fields'
  return Object.entries(changes)
    .map(([k, v]) => {
      const c = v as { from: unknown; to: unknown }
      if (HIDDEN_KEYS.has(k)) return `${k} changed`
      const fmt = (x: unknown) => (x === null ? '∅' : typeof x === 'object' ? JSON.stringify(x).slice(0, 40) : String(x).slice(0, 40))
      return `${k}: ${fmt(c.from)} → ${fmt(c.to)}`
    })
    .join(' · ')
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string; entity?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const page = pageFrom(sp)
  const supabase = await createClient()
  let query = supabase.from('audit_logs').select('*', { count: 'exact' })
  if (sp.entity) query = query.eq('entity', sp.entity)
  const { data, count } = await query.order('created_at', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1)
  const actorIds = [...new Set((data ?? []).map((r) => r.actor_id).filter(Boolean))]
  const { data: actors } = actorIds.length ? await supabase.from('profiles').select('id, full_name').in('id', actorIds) : { data: [] }
  const names = new Map((actors ?? []).map((a) => [a.id, a.full_name]))
  return (
    <>
      <PageHeader title="Audit log" description="Every change to accounts, tutors, requests, payments and settings." />
      <Table head={['When', 'Who', 'Action', 'Record', 'Changes']}>
        {(data ?? []).map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap text-muted">{formatDate(r.created_at, true)}</Td>
            <Td>{r.actor_id ? names.get(r.actor_id) ?? 'User' : 'System'}</Td>
            <Td><span className="font-mono text-xs">{r.action}</span></Td>
            <Td><span className="font-mono text-xs">{r.entity}</span></Td>
            <Td className="max-w-xl text-xs break-words text-muted">{summarize(r.changes, r.action)}</Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(n) => `/admin/audit?page=${n}${sp.entity ? `&entity=${sp.entity}` : ''}`} />
    </>
  )
}
