import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck, UserPlus, Users } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { SearchBox, Table, Td, cleanSearch, pageFrom } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Parents' }
const PAGE = 25

export default async function ParentsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const page = pageFrom(sp)
  const supabase = await createClient()
  let query = supabase.from('profiles').select('id, full_name, phone, phone_verified, status, created_at', { count: 'exact' }).eq('role', 'parent')
  const term = cleanSearch(sp.q)
  if (term) {
    const digits = term.replace(/\D/g, '')
    query = query.or([`full_name.ilike.%${term}%`, digits.length >= 4 ? `phone.ilike.%${digits.slice(-9)}%` : null].filter(Boolean).join(','))
  }
  const { data, count } = await query.order('created_at', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1)
  const rows = data ?? []
  return (
    <>
      <PageHeader title="Parents" description="Parent accounts. Verify a parent’s phone after speaking with them to link their guest requests." actions={<ButtonLink href="/admin/users/new?role=parent" size="sm"><UserPlus className="size-4" /> Add parent</ButtonLink>} />
      <div className="mb-5 flex justify-end"><SearchBox action="/admin/parents" q={sp.q} placeholder="Name or phone…" /></div>
      <Table head={['Name', 'Phone', 'Account', 'Joined']} empty={rows.length === 0 ? <EmptyState icon={Users} title="No parents found" className="m-4 border-0" /> : null}>
        {rows.map((p) => (
          <tr key={p.id} className="hover:bg-sand/30">
            <Td><Link href={`/admin/parents/${p.id}`} className="font-semibold hover:text-brand-700">{p.full_name}</Link></Td>
            <Td>{formatPhone(p.phone)} {p.phone_verified && <BadgeCheck className="inline size-4 text-brand-600" aria-label="Phone verified" />}</Td>
            <Td>{p.status === 'active' ? <Badge tone="green">Active</Badge> : <Badge tone="red">Suspended</Badge>}</Td>
            <Td className="text-muted">{formatDate(p.created_at)}</Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} hrefFor={(n) => `/admin/parents?${sp.q ? `q=${encodeURIComponent(sp.q)}&` : ''}page=${n}`} />
    </>
  )
}
