import Link from 'next/link'
import { cn } from '@/lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('size-9', className)} aria-hidden>
      <rect width="40" height="40" rx="12" className="fill-brand-700" />
      <path d="M11 29 18.6 10h2.8L29 29h-3.6l-1.8-4.6h-7.2L14.6 29H11Zm6.6-7.7h4.8L20 15.2l-2.4 6.1Z" className="fill-white" />
      <path d="M30.5 8.5v6M27.5 11.5h6" strokeWidth="2.4" strokeLinecap="round" className="stroke-gold-400" />
    </svg>
  )
}

export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  const [first, ...rest] = name.split(' ')
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label={`${name} home`}>
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className={cn('font-display text-xl font-semibold tracking-tight', light ? 'text-white' : 'text-ink')}>
        {first}
        {rest.length > 0 && <span className={light ? 'text-gold-300' : 'text-brand-600'}> {rest.join(' ')}</span>}
      </span>
    </Link>
  )
}
