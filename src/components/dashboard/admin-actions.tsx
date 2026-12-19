'use client'

import { useActionState, useState, type ReactNode } from 'react'
import { addAdminNote, reviewApplication } from '@/app/actions/admin'
import { ActionForm, FormMessage, SubmitButton } from '@/components/ui/form'
import { buttonClass, type ButtonSize, type ButtonVariant } from '@/components/ui/button'
import type { ActionState } from '@/lib/types'
import { cn } from '@/lib/cn'

type FormAction = (form: FormData) => Promise<ActionState>

/** A one-click server action button (no confirmation) that shows errors inline. */
export function InlineAction({
  action,
  values,
  children,
  variant = 'secondary',
  size = 'sm',
  className,
}: {
  action: FormAction
  values: Record<string, string>
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}) {
  const [state, formAction] = useActionState(async (_: ActionState, form: FormData) => action(form), null)
  return (
    <form action={formAction} className={cn('inline-block', className)}>
      {Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <SubmitButton variant={variant} size={size} pendingText="…">{children}</SubmitButton>
      {state?.error && <p role="alert" className="mt-1 text-xs text-red-700">{state.error}</p>}
    </form>
  )
}

export function ApplicationReview({ tutorId, status, docsPending }: { tutorId: string; status: string; docsPending: number }) {
  const [decision, setDecision] = useState<'approve' | 'needs_correction' | 'reject'>('approve')
  const [state, formAction] = useActionState(async (_: ActionState, form: FormData) => {
    const res = await reviewApplication(form)
    return res?.ok ? { ok: true, message: 'Decision saved. The tutor has been notified.' } : res
  }, null)

  if (status === 'approved') return null
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={tutorId} />
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ['approve', 'Approve', 'peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-800'],
            ['needs_correction', 'Ask for changes', 'peer-checked:border-gold-500 peer-checked:bg-gold-50'],
            ['reject', 'Reject', 'peer-checked:border-red-500 peer-checked:bg-red-50 peer-checked:text-red-800'],
          ] as const
        ).map(([v, label, cls]) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name="decision" value={v} checked={decision === v} onChange={() => setDecision(v)} className="peer sr-only" />
            <span className={cn('block rounded-xl border border-ink/15 px-2 py-2.5 text-center text-sm font-semibold transition', cls)}>{label}</span>
          </label>
        ))}
      </div>
      {decision === 'approve' ? (
        <div className="space-y-2 rounded-xl bg-sand/40 p-3 text-sm">
          {docsPending > 0 && <p className="text-gold-600">{docsPending} document(s) not yet checked.</p>}
          <label className="flex items-center gap-2"><input type="checkbox" name="verify" defaultChecked className="size-4 accent-brand-600" /> Identity &amp; documents verified — show “Verified” badge</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="publish" defaultChecked className="size-4 accent-brand-600" /> Publish profile on the website now</label>
        </div>
      ) : (
        <label className="block">
          <span className="field-label">{decision === 'reject' ? 'Reason (shown to the tutor)' : 'What should the tutor correct? (shown to the tutor)'}</span>
          <textarea name="note" rows={3} required={decision === 'needs_correction'} className="field-input" />
        </label>
      )}
      <SubmitButton className="w-full" variant={decision === 'reject' ? 'danger' : 'primary'}>Save decision</SubmitButton>
    </form>
  )
}

export function AdminNoteForm({ entity, entityId }: { entity: string; entityId: string }) {
  return (
    <ActionForm action={async (_: ActionState, form: FormData) => addAdminNote(form)} resetOnSuccess className="space-y-2">
      <input type="hidden" name="entity" value={entity} />
      <input type="hidden" name="entity_id" value={entityId} />
      <textarea name="note" rows={2} required placeholder="Internal note — only staff can see this" className="field-input" />
      <SubmitButton size="sm" variant="secondary">Add note</SubmitButton>
    </ActionForm>
  )
}

export function LinkButton({ href, children, variant = 'secondary' }: { href: string; children: ReactNode; variant?: ButtonVariant }) {
  return <a href={href} className={buttonClass(variant, 'sm')}>{children}</a>
}
