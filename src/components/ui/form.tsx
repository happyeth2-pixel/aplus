'use client'

import { createContext, useActionState, useContext, useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ActionState } from '@/lib/types'
import { buttonClass, type ButtonSize, type ButtonVariant } from './button'

type Action = (state: ActionState, form: FormData) => Promise<ActionState>

const FormStateContext = createContext<ActionState>(null)

/**
 * Form bound to a server action with useActionState. Shows the action's
 * error / success message and passes field errors down to <Field>.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  hideMessage = false,
  ...rest
}: {
  action: Action
  children: ReactNode
  className?: string
  resetOnSuccess?: boolean
  hideMessage?: boolean
} & Omit<ComponentProps<'form'>, 'action' | 'children'>) {
  const [state, formAction] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset()
  }, [state, resetOnSuccess])
  return (
    <FormStateContext.Provider value={state}>
      <form ref={ref} action={formAction} className={className} noValidate={false} {...rest}>
        {!hideMessage && <FormMessage state={state} />}
        {children}
      </form>
    </FormStateContext.Provider>
  )
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state?.error && !state?.message) return null
  const isError = Boolean(state.error)
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
        isError ? 'border-red-200 bg-red-50 text-red-800' : 'border-brand-200 bg-brand-50 text-brand-800',
      )}
    >
      {isError ? <AlertCircle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
      <span>
        {state.error ?? state.message}
        {!isError && state.link && (
          <a href={state.link} className="ml-2 font-semibold underline">Open →</a>
        )}
      </span>
    </div>
  )
}

export function useFieldError(name?: string) {
  const state = useContext(FormStateContext)
  return name ? state?.fieldErrors?.[name] : undefined
}

export function Field({
  label,
  name,
  hint,
  required,
  className,
  children,
}: {
  label: ReactNode
  name?: string
  hint?: ReactNode
  required?: boolean
  className?: string
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = useId()
  const error = useFieldError(name)
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {required && <span className="ml-0.5 text-red-600" aria-hidden>*</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

export function TextField({
  label,
  hint,
  className,
  ...props
}: { label: ReactNode; hint?: ReactNode; className?: string } & ComponentProps<'input'>) {
  return (
    <Field label={label} name={props.name} hint={hint} required={props.required} className={className}>
      {(a) => <input className="field-input" {...a} {...props} />}
    </Field>
  )
}

export function PhoneField({ label = 'Phone number', hint, className, ...props }: { label?: ReactNode; hint?: ReactNode; className?: string } & ComponentProps<'input'>) {
  return (
    <Field label={label} name={props.name} hint={hint ?? 'Ethiopian mobile number, e.g. 0911 234 567'} required={props.required} className={className}>
      {(a) => (
        <div className="flex">
          <span className="inline-flex items-center rounded-l-xl border border-r-0 border-ink/15 bg-sand/60 px-3 text-sm font-medium whitespace-nowrap text-muted">
            +251
          </span>
          <input
            className="field-input rounded-l-none"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="9XX XXX XXX"
            {...a}
            {...props}
          />
        </div>
      )}
    </Field>
  )
}

export function TextArea({
  label,
  hint,
  className,
  ...props
}: { label: ReactNode; hint?: ReactNode; className?: string } & ComponentProps<'textarea'>) {
  return (
    <Field label={label} name={props.name} hint={hint} required={props.required} className={className}>
      {(a) => <textarea className="field-input min-h-24" rows={4} {...a} {...props} />}
    </Field>
  )
}

export function SelectField({
  label,
  hint,
  className,
  options,
  placeholder,
  ...props
}: {
  label: ReactNode
  hint?: ReactNode
  className?: string
  options: { value: string | number; label: string }[]
  placeholder?: string
} & ComponentProps<'select'>) {
  return (
    <Field label={label} name={props.name} hint={hint} required={props.required} className={className}>
      {(a) => (
        <select className="field-input" {...a} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
    </Field>
  )
}

/** Checkbox pills, for choosing several subjects / grades / locations. */
export function CheckboxGroup({
  legend,
  name,
  options,
  defaultValues = [],
  hint,
  columns = 'auto',
}: {
  legend: ReactNode
  name: string
  options: { value: string | number; label: string }[]
  defaultValues?: (string | number)[]
  hint?: ReactNode
  columns?: 'auto' | 2 | 3
}) {
  const error = useFieldError(name)
  const selected = new Set(defaultValues.map(String))
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      {hint && <p className="-mt-1 mb-2 text-sm text-muted">{hint}</p>}
      <div className={cn('flex flex-wrap gap-2', columns === 2 && 'grid grid-cols-2', columns === 3 && 'grid grid-cols-2 sm:grid-cols-3')}>
        {options.map((o) => (
          <label
            key={o.value}
            className="group relative inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/15 bg-white px-3.5 py-2 text-sm transition hover:border-brand-400 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/20"
          >
            <input type="checkbox" name={name} value={o.value} defaultChecked={selected.has(String(o.value))} className="peer sr-only" />
            <span className="size-3.5 rounded-full border border-ink/25 transition peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:shadow-[inset_0_0_0_2px_white]" />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-red-700">{error}</p>}
    </fieldset>
  )
}

export function Toggle({ name, label, description, defaultChecked }: { name: string; label: ReactNode; description?: ReactNode; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-ink/10 bg-white p-4 transition hover:border-ink/20">
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      <input type="hidden" name={name} value="false" />
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" name={name} value="true" defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-ink/15 transition peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/25" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

export function SubmitButton({
  children,
  pendingText,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: {
  children: ReactNode
  pendingText?: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
} & Omit<ComponentProps<'button'>, 'type'>) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant, size, className)} {...props}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending ? pendingText ?? 'Saving…' : children}
    </button>
  )
}
