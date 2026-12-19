import Link from 'next/link'
import { Clock, MapPin, Phone, Send } from 'lucide-react'
import type { SiteSettings } from '@/lib/settings'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { Logo } from './logo'
import { WhatsAppIcon } from './contact'

const COLUMNS = [
  {
    title: 'For parents',
    links: [
      ['/tutors', 'Browse tutors'],
      ['/request', 'Request a tutor'],
      ['/how-it-works', 'How it works'],
      ['/pricing', 'Pricing'],
      ['/register', 'Create an account'],
    ],
  },
  {
    title: 'For tutors',
    links: [
      ['/become-a-tutor', 'Become a tutor'],
      ['/register/tutor', 'Apply now'],
      ['/login', 'Tutor login'],
    ],
  },
  {
    title: 'Agency',
    links: [
      ['/about', 'About us'],
      ['/safety', 'Trust & safety'],
      ['/subjects', 'Subjects & grades'],
      ['/faq', 'FAQs'],
      ['/contact', 'Contact us'],
    ],
  },
] as const

export function Footer({ site }: { site: SiteSettings }) {
  const tel = telLink(site.phone)
  const wa = whatsappLink(site.whatsapp || site.phone)
  const year = new Date().getFullYear()
  return (
    <footer className="relative mt-24 overflow-hidden bg-brand-950 text-brand-100">
      <div className="pattern-tibeb h-2 opacity-80" aria-hidden />
      <div className="container-page grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo name={site.name} light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-100/75">
            {site.tagline}. Every tutor is interviewed and verified by our office before families can request them.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {tel && (
              <li>
                <a href={tel} className="inline-flex items-center gap-2.5 hover:text-white"><Phone className="size-4 text-gold-300" /> {formatPhone(site.phone)}</a>
              </li>
            )}
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 hover:text-white"><WhatsAppIcon className="size-4 text-gold-300" /> WhatsApp</a>
              </li>
            )}
            {site.telegram && (
              <li>
                <a href={`https://t.me/${site.telegram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 hover:text-white"><Send className="size-4 text-gold-300" /> Telegram {site.telegram}</a>
              </li>
            )}
            <li className="inline-flex items-center gap-2.5"><MapPin className="size-4 text-gold-300" /> {site.address}</li>
            <li className="flex items-center gap-2.5"><Clock className="size-4 text-gold-300" /> {site.office_hours}</li>
          </ul>
        </div>
        <div className="grid gap-10 sm:grid-cols-3 lg:col-span-8">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase">{col.title}</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {col.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-brand-100/75 transition hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-brand-100/60 sm:flex-row sm:justify-between">
          <p>© {year} {site.name}. All rights reserved.</p>
          <p>
            <Link href="/safety#policies" className="hover:text-white">Refund &amp; cancellation policy</Link>
            <span className="mx-2">·</span>
            <Link href="/contact?kind=complaint" className="hover:text-white">Report a concern</Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
