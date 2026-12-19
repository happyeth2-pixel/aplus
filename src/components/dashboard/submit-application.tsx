'use client'

import { useActionState } from 'react'
import { Send } from 'lucide-react'
import { submitApplication } from '@/app/actions/tutor'
import { FormMessage, SubmitButton } from '@/components/ui/form'

export function SubmitApplicationButton({ ready }: { ready: boolean }) {
  const [state, action] = useActionState(async () => submitApplication(), null)
  return (
    <form action={action}>
      <FormMessage state={state} />
      <SubmitButton size="lg" className="w-full" disabled={!ready} pendingText="Submitting…">
        <Send className="size-4" /> Submit application for review
      </SubmitButton>
      {!ready && <p className="mt-2 text-center text-xs text-muted">Complete all steps to submit.</p>}
    </form>
  )
}
