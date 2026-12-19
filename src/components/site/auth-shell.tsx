import type { ReactNode } from 'react'
import { BadgeCheck } from 'lucide-react'

export function AuthShell({ title, subtitle, children, aside }: { title: string; subtitle?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:items-center">
      <div className="hidden lg:block">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-800 p-12 text-white">
          <div className="pattern-tibeb absolute inset-x-0 top-0 h-1.5" aria-hidden />
          <div className="absolute -right-16 -bottom-16 size-72 rounded-full bg-brand-600/40 blur-3xl" aria-hidden />
          {aside ?? (
            <>
              <h2 className="text-3xl font-semibold">Learning that comes home.</h2>
              <ul className="mt-8 space-y-4 text-brand-50/90">
                {['Verified, interviewed tutors', 'Matched to your child’s grade and needs', 'Office support by phone and WhatsApp', 'Trial lesson and free replacement'].map((t) => (
                  <li key={t} className="flex items-center gap-3"><BadgeCheck className="size-5 text-gold-300" /> {t}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
        <div className="card mt-8 p-6 sm:p-8">{children}</div>
      </div>
    </div>
  )
}
