import type { Metadata } from 'next'
import { CheckCircle2 } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { getCurrentProfile } from '@/lib/auth'
import { ContactButtons } from '@/components/site/contact'
import { ButtonLink } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Request received', robots: { index: false } }

export default async function RequestSuccessPage({ searchParams }: { searchParams: Promise<{ ref?: string; school?: string }> }) {
  const { ref, school } = await searchParams
  const isSchool = school === '1'
  const [{ site }, profile] = await Promise.all([getSettings(), getCurrentProfile()])
  const reference = ref && /^REQ-\d+$/.test(ref) ? ref : null
  return (
    <div className="container-page py-16 sm:py-24">
      <div className="card mx-auto max-w-xl animate-fade-up p-8 text-center sm:p-12">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50">
          <CheckCircle2 className="size-9 text-brand-600" />
        </div>
        <h1 className="mt-6 text-3xl font-semibold">Thank you — request received</h1>
        {reference && (
          <p className="mt-3 text-muted">
            Your reference number is <strong className="font-mono text-ink">{reference}</strong>. Please keep it.
          </p>
        )}
        <p className="mt-3 text-muted">
          {isSchool ? 'We are shortlisting verified teachers for your school. ' : ''}
          {site.callback_promise}. Please keep your phone nearby.
        </p>
        <p className="mt-6 text-sm font-medium">Want to speak to us now?</p>
        <ContactButtons site={site} className="mt-3 justify-center" message={`Hello, I just sent ${isSchool ? 'school teacher' : 'tutoring'} request ${reference ?? ''}.`} />
        <div className="mt-8 border-t border-ink/8 pt-6">
          {isSchool ? (
            <ButtonLink href="/tutors" variant="secondary">Browse more teachers</ButtonLink>
          ) : profile ? (
            <ButtonLink href="/parent/requests" variant="secondary">Track my requests</ButtonLink>
          ) : (
            <p className="text-sm text-muted">
              Want to track your requests online?{' '}
              <a href="/register" className="font-semibold text-brand-700 underline">Create a free account</a> with the same phone number.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
