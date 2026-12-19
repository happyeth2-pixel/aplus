import { redirect } from 'next/navigation'
import { getCurrentProfile, isAdminRole } from '@/lib/auth'

export default async function AccountPaymentsRedirect() {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login')
  redirect(isAdminRole(profile.role) ? '/admin/payments' : profile.role === 'tutor' ? '/tutor/payments' : '/parent/payments')
}
