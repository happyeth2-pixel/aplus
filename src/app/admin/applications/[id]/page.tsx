import { redirect } from 'next/navigation'

export default async function ApplicationRedirect({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/admin/tutors/${(await params).id}`)
}
