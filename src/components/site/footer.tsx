import Link from 'next/link'
import { Clock, MapPin, Phone, Send } from 'lucide-react'
import type { SiteSettings } from '@/lib/settings'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { Logo } from './logo'
import { WhatsAppIcon } from './contact'
import { DICTIONARIES, type Dict } from '@/lib/i18n/dictionaries'

type F = Dict['footer']
const columns = (t: F) => [
  { title: t.forParents, links: [['/tutors', t.browse], ['/request', t.request], ['/how-it-works', t.how], ['/pricing', t.pricing], ['/register', t.createAccount]] },
  { title: t.forSchools, links: [['/schools', t.forSchools], ['/schools#pick', t.browse], ['/schools#form', t.request]] },
  { title: t.forTutors, links: [['/become-a-tutor', t.becomeTutor], ['/register/tutor', t.apply], ['/login', t.tutorLogin]] },
  { title: t.agency, links: [['/about', t.about], ['/safety', t.safety], ['/subjects', t.subjects], ['/faq', t.faq], ['/contact', t.contact]] },
]

export function Footer({ site, t = DICTIONARIES.en.footer }: { site: SiteSettings; t?: F }) {
  const tel = telLink(site.phone)
  const wa = whatsappLink(site.whatsapp || site.phone)
  const year = new Date().getFullYear()
  return (
    <footer className="relative overflow-hidden bg-brand-950 pb-24 text-brand-100 sm:pb-0">
      <div className="h-1.5 bg-gradient-to-r from-brand-500 via-gold-500 to-c3" aria-hidden />
      <div className="container-page grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo name={site.name} light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-100/75">
            {t === DICTIONARIES.en.footer ? `${site.tagline}. ` : ''}{t.blurb}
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
          {columns(t).map((col) => (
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
          <p>© {year} {site.name}. {t.rights}</p>
          <p>
            <Link href="/safety#policies" className="hover:text-white">{t.refund}</Link>
            <span className="mx-2">·</span>
            <Link href="/contact?kind=complaint" className="hover:text-white">{t.report}</Link>
            <span className="mx-2">·</span>
            <Link href="/credits" className="hover:text-white">Image credits</Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
