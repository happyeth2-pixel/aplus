import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import mark from '../../../public/brand/mark.png'
import markLight from '../../../public/brand/mark-light.png'

/** The house-and-A+ mark cut from the brand logo (transparent PNG). */
export function LogoMark({ className, light = false, priority = true }: { className?: string; light?: boolean; priority?: boolean }) {
  return (
    <Image
      src={light ? markLight : mark}
      alt=""
      aria-hidden
      priority={priority}
      sizes="48px"
      className={cn('h-9 w-auto', className)}
    />
  )
}

export function Logo({ name, light = false, tagline = true }: { name: string; light?: boolean; tagline?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label={`${name} home`}>
      <LogoMark light={light} className="h-10 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:-rotate-3" />
      <span className="flex flex-col leading-none">
        <span className={cn('font-display text-[1.35rem] font-bold tracking-tight', light ? 'text-white' : 'text-brand-700')}>
          {name}
        </span>
        {tagline && (
          <span className={cn('mt-1 text-[0.6rem] font-semibold tracking-[0.2em] uppercase', light ? 'text-white/60' : 'text-brand-700/60')}>
            Home-to-home study
          </span>
        )}
      </span>
    </Link>
  )
}
