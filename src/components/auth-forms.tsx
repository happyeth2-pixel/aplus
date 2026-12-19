'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { login, registerParent, registerTutor } from '@/app/actions/auth'
import { ActionForm, Field, PhoneField, SubmitButton, TextField, useFieldError } from '@/components/ui/form'
import { DICTIONARIES, type Dict } from '@/lib/i18n/dictionaries'

type A = Dict['auth']
const EN = DICTIONARIES.en.auth

function PasswordField({ name, label, autoComplete, t = EN }: { name: string; label: string; autoComplete: string; t?: A }) {
  const [show, setShow] = useState(false)
  return (
    <Field label={label} name={name} required>
      {(a) => (
        <div className="relative">
          <input type={show ? 'text' : 'password'} name={name} required minLength={6} autoComplete={autoComplete} className="field-input pr-11" {...a} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink" aria-label={show ? t.hidePassword : t.showPassword}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      )}
    </Field>
  )
}

export function LoginForm({ next, t = EN }: { next?: string; t?: A }) {
  return (
    <ActionForm action={login} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ''} />
      <PhoneField label={t.phone} hint={t.phoneHint} name="phone" required autoFocus />
      <PasswordField name="password" label={t.password} autoComplete="current-password" t={t} />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">{t.forgot}</Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText={t.loggingIn}>{t.loginButton}</SubmitButton>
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

export function RegisterForm({ role, referral, t = EN }: { role: 'parent' | 'tutor'; referral?: { enabled: boolean; code?: string }; t?: A }) {
  return (
    <ActionForm action={role === 'parent' ? registerParent : registerTutor} className="space-y-5">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <TextField label={t.fullName} name="full_name" required autoComplete="name" placeholder={t.fullNamePh} />
      <PhoneField label={t.phone} name="phone" required hint={t.usernameHint} />
      <PasswordField name="password" label={t.createPassword} autoComplete="new-password" t={t} />
      <PasswordField name="confirm_password" label={t.repeatPassword} autoComplete="new-password" t={t} />
      {role === 'parent' && referral?.enabled && (
        <TextField
          label={t.referral}
          name="referral_code"
          defaultValue={referral.code ?? ''}
          maxLength={12}
          autoCapitalize="characters"
          placeholder="e.g. K7M2QX"
          hint={t.referralHint}
        />
      )}
      {role === 'parent' ? (
        <AcceptBox>
          {t.acceptParent}
        </AcceptBox>
      ) : (
        <AcceptBox>
          I confirm that the information and documents I provide are true. I understand that my application will be verified, and that I may not
          arrange private lessons with families introduced by the agency outside the agency.
        </AcceptBox>
      )}
      <SubmitButton className="w-full" size="lg" pendingText={t.creating}>
        {role === 'parent' ? t.create : 'Create account & start application'}
      </SubmitButton>
    </ActionForm>
  )
}
