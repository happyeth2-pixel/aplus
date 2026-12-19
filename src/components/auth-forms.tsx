'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { login, registerParent, registerTutor } from '@/app/actions/auth'
import { ActionForm, Field, PhoneField, SubmitButton, TextField, useFieldError } from '@/components/ui/form'

function PasswordField({ name, label, autoComplete }: { name: string; label: string; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <Field label={label} name={name} required>
      {(a) => (
        <div className="relative">
          <input type={show ? 'text' : 'password'} name={name} required minLength={6} autoComplete={autoComplete} className="field-input pr-11" {...a} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      )}
    </Field>
  )
}

export function LoginForm({ next }: { next?: string }) {
  return (
    <ActionForm action={login} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ''} />
      <PhoneField name="phone" required autoFocus />
      <PasswordField name="password" label="Password" autoComplete="current-password" />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">Forgot password?</Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Logging in…">Log in</SubmitButton>
    </ActionForm>
  )
}

function AcceptBox({ children }: { children: React.ReactNode }) {
  const err = useFieldError('accept')
  return (
    <div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="accept" className="mt-0.5 size-4 accent-brand-600" required />
        <span className="text-muted">{children}</span>
      </label>
      {err && <p className="mt-1 text-sm text-red-700">{err}</p>}
    </div>
  )
}

export function RegisterForm({ role, referral }: { role: 'parent' | 'tutor'; referral?: { enabled: boolean; code?: string } }) {
  return (
    <ActionForm action={role === 'parent' ? registerParent : registerTutor} className="space-y-5">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <TextField label="Full name" name="full_name" required autoComplete="name" placeholder="e.g. Hanna Tesfaye" />
      <PhoneField name="phone" required hint="This will be your username. Use a number you answer — our office will call it." />
      <PasswordField name="password" label="Create a password" autoComplete="new-password" />
      <PasswordField name="confirm_password" label="Repeat password" autoComplete="new-password" />
      {role === 'parent' && referral?.enabled && (
        <TextField
          label="Referral code (optional)"
          name="referral_code"
          defaultValue={referral.code ?? ''}
          maxLength={12}
          autoCapitalize="characters"
          placeholder="e.g. K7M2QX"
          hint="From a family who recommended us."
        />
      )}
      {role === 'parent' ? (
        <AcceptBox>
          I agree that the agency may call me about my requests, and that tutoring arrangements are made through the agency.
        </AcceptBox>
      ) : (
        <AcceptBox>
          I confirm that the information and documents I provide are true. I understand that my application will be verified, and that I may not
          arrange private lessons with families introduced by the agency outside the agency.
        </AcceptBox>
      )}
      <SubmitButton className="w-full" size="lg" pendingText="Creating account…">
        {role === 'parent' ? 'Create account' : 'Create account & start application'}
      </SubmitButton>
    </ActionForm>
  )
}
