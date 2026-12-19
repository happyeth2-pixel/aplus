'use client'

import { useRef, useState, useTransition, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import type { ActionState } from '@/lib/types'
import { buttonClass, type ButtonSize, type ButtonVariant } from './button'

/**
 * Button that opens an accessible confirmation dialog, then calls a server
 * action with the given hidden values. Optionally asks for a note.
 */
export function ConfirmAction({
  action,
  values,
  label,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'secondary',
  confirmVariant = 'primary',
  size = 'sm',
  noteName,
  noteLabel,
  noteRequired,
}: {
  action: (form: FormData) => Promise<ActionState | void>
  values: Record<string, string>
  label: ReactNode
  title: string
  description?: ReactNode
  confirmLabel?: string
  variant?: ButtonVariant
  confirmVariant?: ButtonVariant
  size?: ButtonSize
  noteName?: string
  noteLabel?: string
  noteRequired?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  return (
    <>
      <button
        type="button"
        className={buttonClass(variant, size)}
        onClick={() => {
          setError(null)
          setMessage(null)
          ref.current?.showModal()
        }}
      >
        {label}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(92vw,28rem)] rounded-2xl p-0 shadow-lift backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
      >
        <form
          className="p-6"
          action={(form) => {
            setError(null)
            start(async () => {
              try {
                const res = await action(form)
                if (res?.error) setError(res.error)
                else if (res?.message) setMessage(res.message)
                else ref.current?.close()
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Something went wrong')
              }
            })
          }}
        >
          {Object.entries(values).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <h2 className="font-sans text-lg font-semibold">{title}</h2>
          {description && <div className="mt-2 text-sm text-muted">{description}</div>}
          {noteName && (
            <label className="mt-4 block">
              <span className="field-label">{noteLabel ?? 'Note'}</span>
              <textarea name={noteName} required={noteRequired} rows={3} className="field-input" />
            </label>
          )}
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm font-medium break-words text-brand-900 select-all">{message}</p>}
          <div className="mt-6 flex justify-end gap-2">
            {message ? (
              <button type="button" className={buttonClass('primary', 'sm')} onClick={() => ref.current?.close()}>
                Done
              </button>
            ) : (
              <>
                <button type="button" className={buttonClass('ghost', 'sm')} onClick={() => ref.current?.close()}>
                  Cancel
                </button>
                <button type="submit" disabled={pending} className={buttonClass(confirmVariant, 'sm')}>
                  {pending && <Loader2 className="size-4 animate-spin" />}
                  {confirmLabel}
                </button>
              </>
            )}
          </div>
        </form>
      </dialog>
    </>
  )
}
