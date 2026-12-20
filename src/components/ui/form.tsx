'use client'

import { createContext, useActionState, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { AlertCircle, Check, CheckCircle2, Loader2, Minus, Plus } from 'lucide-react'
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
          <span className="inline-flex items-center gap-1.5 rounded-l-2xl bg-brand-700 px-3.5 text-sm font-bold whitespace-nowrap text-white">
            <span className="flex h-3.5 w-5 flex-col overflow-hidden rounded-[3px]" aria-hidden>
              <span className="flex-1 bg-[#078930]" /><span className="flex-1 bg-[#fcdd09]" /><span className="flex-1 bg-[#da121a]" />
            </span>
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

const PILL_COLORS = ['#22568a', '#f26b3a', '#10b5a0', '#8b5cf6', '#e09a00', '#f43f7f', '#2f9bff']

/** Checkbox pills, for choosing several subjects / grades / locations. Checked pills fill with colour. */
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
        {options.map((o, i) => (
          <label
            key={o.value}
            style={{ ['--pill' as string]: PILL_COLORS[i % PILL_COLORS.length] }}
            className="group relative inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#f3efe6] px-3.5 py-2 text-sm font-semibold text-ink/80 transition select-none hover:bg-[#ebe5d8] active:scale-95 has-[:checked]:bg-[var(--pill)] has-[:checked]:text-white has-[:checked]:shadow-md has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gold-400/30"
          >
            <input type="checkbox" name={name} value={o.value} defaultChecked={selected.has(String(o.value))} className="peer sr-only" />
            <span className="grid size-4 place-items-center rounded-full bg-white ring-2 ring-[var(--pill)]/50 transition peer-checked:ring-white/60">
              <Check className="size-3 text-[var(--pill)] opacity-0 transition peer-checked:opacity-100 group-has-[:checked]:opacity-100" strokeWidth={3.5} />
            </span>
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
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-[#f7f4ed] p-4 ring-1 ring-ink/5 transition hover:bg-[#f1ece1] has-[:checked]:bg-gold-50 has-[:checked]:ring-gold-300">
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      <input type="hidden" name={name} value="false" />
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" name={name} value="true" defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-ink/15 transition peer-checked:bg-gradient-to-r peer-checked:from-gold-500 peer-checked:to-sun peer-focus-visible:ring-4 peer-focus-visible:ring-gold-400/30" />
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

const SECTION_COLORS = ['#22568a', '#f26b3a', '#10b5a0', '#8b5cf6', '#e09a00']

/** A numbered, coloured block that groups related fields in a long form. */
export function FormSection({ n, title, hint, children, className }: { n: number; title: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  const color = SECTION_COLORS[(n - 1) % SECTION_COLORS.length]
  return (
    <fieldset className={cn('relative space-y-5 rounded-[1.6rem] bg-white p-5 ring-1 ring-ink/8 sm:p-6', className)} style={{ ['--sec' as string]: color }}>
      <span className="pointer-events-none absolute inset-x-6 top-0 h-1 rounded-b-full bg-[var(--sec)]" aria-hidden />
      <legend className="sr-only">{title}</legend>
      <div className="flex items-center gap-3" aria-hidden>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--sec)] font-display text-base font-bold text-white shadow-md">{n}</span>
        <span>
          <span className="block font-display text-lg leading-tight font-bold text-ink">{title}</span>
          {hint && <span className="block text-sm text-muted">{hint}</span>}
        </span>
      </div>
      {children}
    </fieldset>
  )
}

/** Big tappable radio cards (better than a dropdown on phones). */
export function RadioCards({
  legend,
  name,
  options,
  defaultValue,
  columns = 2,
}: {
  legend: ReactNode
  name: string
  options: { value: string; label: string; icon?: ReactNode }[]
  defaultValue?: string
  columns?: 2 | 3 | 4
}) {
  const error = useFieldError(name)
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      <div className={cn('grid gap-2', columns === 2 && 'grid-cols-2', columns === 3 && 'grid-cols-2 sm:grid-cols-3', columns === 4 && 'grid-cols-2 sm:grid-cols-4')}>
        {options.map((o, i) => (
          <label
            key={o.value}
            style={{ ['--pill' as string]: PILL_COLORS[i % PILL_COLORS.length] }}
            className="relative flex cursor-pointer flex-col items-start gap-2 rounded-2xl bg-[#f3efe6] p-3.5 text-sm font-bold text-ink/80 transition select-none hover:bg-[#ebe5d8] active:scale-[0.98] has-[:checked]:bg-white has-[:checked]:text-ink has-[:checked]:shadow-lg has-[:checked]:ring-2 has-[:checked]:ring-[var(--pill)] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gold-400/30"
          >
            <input type="radio" name={name} value={o.value} defaultChecked={defaultValue === o.value} className="peer sr-only" />
            {o.icon && <span className="grid size-9 place-items-center rounded-xl bg-[var(--pill)] text-white [&>svg]:size-5">{o.icon}</span>}
            {o.label}
            <span className="absolute top-3 right-3 grid size-5 place-items-center rounded-full bg-[var(--pill)] text-white opacity-0 transition peer-checked:opacity-100">
              <Check className="size-3.5" strokeWidth={3} />
            </span>
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-red-700">{error}</p>}
    </fieldset>
  )
}

/** Number input with big − / + buttons. */
export function NumberStepper({ label, name, min = 1, max = 99, defaultValue = 1, hint }: { label: ReactNode; name: string; min?: number; max?: number; defaultValue?: number; hint?: ReactNode }) {
  const [value, setValue] = useState(defaultValue)
  const clamp = (n: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min))
  const btn = 'grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-brand-700 shadow-sm ring-1 ring-ink/10 transition hover:bg-gold-50 active:scale-90 disabled:opacity-40'
  return (
    <Field label={label} name={name} hint={hint}>
      {(a) => (
        <div className="flex items-center gap-2 rounded-2xl bg-[#f3efe6] p-1.5">
          <button type="button" className={btn} onClick={() => setValue((v) => clamp(v - 1))} disabled={value <= min} aria-label="Fewer">
            <Minus className="size-5" strokeWidth={2.6} />
          </button>
          <input
            {...a}
            name={name}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={value}
            onChange={(e) => setValue(clamp(Number(e.target.value)))}
            className="w-full min-w-0 bg-transparent text-center font-display text-2xl font-bold text-ink [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button type="button" className={btn} onClick={() => setValue((v) => clamp(v + 1))} disabled={value >= max} aria-label="More">
            <Plus className="size-5" strokeWidth={2.6} />
          </button>
        </div>
      )}
    </Field>
  )
}
