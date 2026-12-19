import type { Metadata } from 'next'
import { UserPlus } from 'lucide-react'
import { requireSuperAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { resetPassword, setAccountStatus, setUserRole } from '@/app/actions/admin'
import { Badge, PageHeader } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { ConfirmAction } from '@/components/ui/confirm'
import { InlineAction } from '@/components/dashboard/admin-actions'
import { Table, Td } from '@/components/dashboard/admin-ui'

export const metadata: Metadata = { title: 'Administrators' }

export default async function AdminUsersPage() {
  const me = await requireSuperAdmin()
  const supabase = await createClient()
  const { data } = await supabase.from('profiles').select('*').in('role', ['admin', 'super_admin']).order('created_at')
  return (
    <>
      <PageHeader title="Administrators" description="Only super administrators can manage this list." actions={<ButtonLink href="/admin/users/new?role=admin" size="sm"><UserPlus className="size-4" /> Add administrator</ButtonLink>} />
      <Table head={['Name', 'Phone', 'Role', 'Status', 'Since', '']}>
        {(data ?? []).map((u) => (
          <tr key={u.id}>
            <Td className="font-semibold">{u.full_name}{u.id === me.id && <span className="ml-1 text-xs text-muted">(you)</span>}</Td>
            <Td>{formatPhone(u.phone)}</Td>
            <Td><Badge tone={u.role === 'super_admin' ? 'dark' : 'blue'}>{u.role === 'super_admin' ? 'Super admin' : 'Admin'}</Badge></Td>
            <Td>{u.status === 'active' ? <Badge tone="green">Active</Badge> : <Badge tone="red">Suspended</Badge>}</Td>
            <Td className="text-muted">{formatDate(u.created_at)}</Td>
            <Td>
              {u.id !== me.id && (
                <div className="flex flex-wrap justify-end gap-1.5">
                  {u.role === 'admin' ? (
                    <InlineAction action={setUserRole} values={{ id: u.id, role: 'super_admin' }}>Make super admin</InlineAction>
                  ) : (
                    <InlineAction action={setUserRole} values={{ id: u.id, role: 'admin' }}>Make admin</InlineAction>
                  )}
                  <ConfirmAction action={resetPassword} values={{ id: u.id }} label="Reset password" title={`Reset password for ${u.full_name}?`} confirmLabel="Reset" />
                  {u.status === 'active' ? (
                    <ConfirmAction action={setAccountStatus} values={{ id: u.id, status: 'suspended' }} label="Suspend" variant="dangerOutline" confirmVariant="danger" title="Suspend this administrator?" confirmLabel="Suspend" />
                  ) : (
                    <InlineAction action={setAccountStatus} values={{ id: u.id, status: 'active' }}>Reactivate</InlineAction>
                  )}
                  <ConfirmAction action={setUserRole} values={{ id: u.id, role: 'parent' }} label="Remove admin rights" variant="ghost" confirmVariant="danger" title="Remove administrator rights?" description="The account stays but becomes a normal parent account." confirmLabel="Remove" />
                </div>
              )}
            </Td>
          </tr>
        ))}
      </Table>
    </>
  )
}
