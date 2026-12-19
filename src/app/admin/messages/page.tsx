import type { Metadata } from 'next'
import { Inbox, MessageCircle, Phone } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { setMessageStatus } from '@/app/actions/admin'
import { CONTACT_KINDS } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { InlineAction } from '@/components/dashboard/admin-actions'
import { StatusTabs, pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Messages' }
const PAGE = 20

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['new', 'in_progress', 'resolved'].includes(sp.status ?? '') ? sp.status! : 'new'
  const page = pageFrom(sp)
  const supabase = await createClient()
  const { data, count } = await supabase
    .from('contact_messages')
    .select('*', { count: 'exact' })
    .eq('status', status)
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1)
  const rows = data ?? []
  return (
    <>
      <PageHeader title="Messages" description="Contact form messages, complaints and replacement requests." />
      <div className="mb-5"><StatusTabs base="/admin/messages" current={status} tabs={[{ value: 'new', label: 'New' }, { value: 'in_progress', label: 'In progress' }, { value: 'resolved', label: 'Resolved' }]} /></div>
      {rows.length === 0 ? (
        <EmptyState icon={Inbox} title="No messages" />
      ) : (
        <div className="space-y-4">
          {rows.map((m) => {
            const kind = CONTACT_KINDS.find((k) => k.value === m.kind)?.label ?? m.kind
            return (
              <article key={m.id} className={`card p-5 ${m.kind === 'complaint' ? 'border-red-200' : ''}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{m.name}</p>
                  <span className="text-sm text-muted">{formatPhone(m.phone)}</span>
                  <Badge tone={m.kind === 'complaint' ? 'red' : m.kind === 'replacement' || m.kind === 'refund' ? 'amber' : 'gray'}>{kind}</Badge>
                  <span className="ml-auto text-xs text-muted">{formatDate(m.created_at, true)}</span>
                </div>
                {m.subject && <p className="mt-2 text-sm font-semibold">{m.subject}</p>}
                <p className="mt-1 text-sm whitespace-pre-line">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={telLink(m.phone)!} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 text-sm font-semibold text-white"><Phone className="size-4" /> Call</a>
                  <a href={whatsappLink(m.phone)!} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/15 px-3.5 text-sm font-semibold"><MessageCircle className="size-4" /> WhatsApp</a>
                  {status !== 'in_progress' && <InlineAction action={setMessageStatus} values={{ id: m.id, status: 'in_progress' }}>Mark in progress</InlineAction>}
                  {status !== 'resolved' && <InlineAction action={setMessageStatus} values={{ id: m.id, status: 'resolved' }} variant="primary">Mark resolved</InlineAction>}
                </div>
              </article>
            )
          })}
        </div>
      )}
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(n) => `/admin/messages?status=${status}&page=${n}`} />
    </>
  )
}
