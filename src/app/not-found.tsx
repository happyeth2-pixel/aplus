import Link from 'next/link'
import { LogoMark } from '@/components/site/logo'

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="text-center">
        <LogoMark className="mx-auto size-12" />
        <p className="mt-8 font-display text-7xl font-semibold text-brand-200">404</p>
        <h1 className="mt-2 text-3xl font-semibold">Page not found</h1>
        <p className="mt-3 text-muted">The page you are looking for does not exist or is no longer available.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700">Go home</Link>
          <Link href="/tutors" className="rounded-full border border-ink/15 bg-white px-5 py-2.5 font-semibold hover:border-ink/30">Find tutors</Link>
        </div>
      </div>
    </div>
  )
}
