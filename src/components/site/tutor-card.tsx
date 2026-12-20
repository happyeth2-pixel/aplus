import Link from 'next/link'
import type { ReactNode } from 'react'
import { BadgeCheck, BookOpen, GraduationCap, MapPin, Phone, Star } from 'lucide-react'
import type { PublicTutor } from '@/lib/types'
import { money, photoUrl } from '@/lib/format'
import { telLink, whatsappLink } from '@/lib/phone'
import { Avatar, Badge } from '@/components/ui/misc'
import { LogoMark } from './logo'
import { WhatsAppIcon } from './contact'
import { DICTIONARIES, fmt, type Dict } from '@/lib/i18n/dictionaries'

type C = Dict['card']
const EN = DICTIONARIES.en.card

export function VerifiedBadge({ className, t = EN }: { className?: string; t?: C }) {
  return (
    <Badge tone="green" className={className}>
      <BadgeCheck className="size-3.5" aria-hidden /> {t.verified}
    </Badge>
  )
}

export function SampleBadge({ t = EN }: { t?: C }) {
  return (
    <Badge tone="amber" className="uppercase tracking-wide">
      {t.demo}
    </Badge>
  )
}

const SLEEVES = ['#1e3952', '#f26b3a', '#10b5a0', '#8b5cf6', '#e09a00', '#f43f7f', '#2f9bff']

/** The agency's own contact numbers. Tutors' numbers are never shown publicly. */
export interface OfficeContact { phone: string; whatsapp: string; name: string }

/**
 * Tutor card styled as a record sleeve: hovering lifts the sleeve and slides the record
 * (the tutor's photo as its label) out to the side. Clicking opens the profile; the strip
 * at the bottom books through the A Plus office (or holds a custom action, e.g. "Add").
 */
export function TutorCard({
  tutor,
  showRate = true,
  currency = 'ETB',
  t = EN,
  index = 0,
  office,
  action,
}: {
  tutor: PublicTutor
  showRate?: boolean
  currency?: string
  t?: C
  index?: number
  office?: OfficeContact | null
  action?: ReactNode
}) {
  const color = SLEEVES[index % SLEEVES.length]
  return (
    <div className="sleeve group relative">
      {/* the record */}
      <span
        aria-hidden
        className="sleeve__disc absolute top-5 right-4 z-0 grid size-36 place-items-center rounded-full shadow-xl"
        style={{ background: 'repeating-radial-gradient(circle, #151515 0 2px, #262626 2px 4px)' }}
      >
        <span className="grid size-14 place-items-center overflow-hidden rounded-full ring-4" style={{ ['--tw-ring-color' as string]: color }}>
          <Avatar src={photoUrl(tutor.photo_path)} name={tutor.display_name} size={56} />
        </span>
      </span>

      {/* the sleeve */}
      <div className="relative z-10 flex h-full flex-col overflow-hidden rounded-[1.4rem] bg-white shadow-soft ring-1 ring-ink/8 transition-shadow duration-500 group-hover:shadow-lift">
        <Link href={`/tutors/${tutor.slug}`} className="absolute inset-0 z-10 rounded-[1.4rem] focus-visible:outline-offset-4" aria-label={`${tutor.display_name} · ${t.viewProfile.replace('→', '').trim()}`} />
        <div className="relative">
        <div className="relative h-28 overflow-hidden" style={{ background: color }}>
          <span className="absolute inset-0 opacity-25 [background:repeating-linear-gradient(-45deg,transparent_0_10px,rgba(255,255,255,0.35)_10px_11px)]" aria-hidden />
          <span className="absolute right-0 -bottom-8 font-display text-8xl leading-none font-bold text-white/15" aria-hidden>
            {tutor.display_name.split(' ').map((w) => w[0]).join('').slice(0, 2)}
          </span>
          {tutor.is_sample && <span className="absolute top-3 left-3"><SampleBadge t={t} /></span>}
          {showRate && tutor.hourly_rate ? (
            <span className="absolute top-3 right-3 rounded-2xl bg-white px-3 py-1.5 text-right leading-none shadow-md">
              <span className="block font-display text-lg font-bold text-ink">{money(tutor.hourly_rate, currency)}</span>
              <span className="text-[10px] font-semibold text-muted uppercase">{t.perHour}</span>
            </span>
          ) : null}
        </div>

            <div className="absolute bottom-0 left-5 translate-y-1/2">
            <div className="relative">
              <Avatar src={photoUrl(tutor.photo_path)} name={tutor.display_name} size={64} className="ring-4 ring-white" />
              {tutor.is_verified && (
                <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-white">
                  <BadgeCheck className="size-5 text-c3" aria-label={t.verifiedTutor} />
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5 pt-11">
          <h3 className="truncate font-sans text-lg font-bold group-hover:text-brand-700">{tutor.display_name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
            <GraduationCap className="size-4 shrink-0" aria-hidden />
            {[tutor.education_level, tutor.institution].filter(Boolean).join(' · ') || t.eduOnProfile}
          </p>
          <div className="mt-1 flex items-center gap-3 text-sm">
            {tutor.rating ? (
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="size-4 fill-gold-400 text-gold-400" aria-hidden /> {tutor.rating}
                <span className="font-normal text-muted">({tutor.review_count})</span>
              </span>
            ) : null}
            <span className="text-muted">
              {tutor.years_experience > 0 ? fmt(tutor.years_experience > 1 ? t.yearsExpPlural : t.yearsExp, { n: tutor.years_experience }) : t.newTutor}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {tutor.subject_names.slice(0, 4).map((s) => (
              <span key={s} className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: `color-mix(in oklab, ${color} 12%, white)`, color }}>{s}</span>
            ))}
            {tutor.subject_names.length > 4 && <span className="rounded-full px-2 py-1 text-xs text-muted">+{tutor.subject_names.length - 4}</span>}
          </div>

          <div className="mt-auto space-y-1.5 pt-4 text-sm text-muted">
            <p className="flex items-center gap-1.5 truncate"><BookOpen className="size-4 shrink-0" aria-hidden />{gradeRange(tutor.grade_names, t)}</p>
            <p className="flex items-center gap-1.5 truncate">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {tutor.location_names.length ? tutor.location_names.slice(0, 3).join(', ') + (tutor.location_names.length > 3 ? '…' : '') : t.locationOnRequest}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-ink/8 pt-4">
            {showRate && tutor.hourly_rate ? (
              <p className="text-sm">
                <span className="text-muted">{t.from} </span>
                <span className="font-bold text-ink">{money(tutor.hourly_rate, currency)}</span>
                <span className="text-muted">{t.perHour}</span>
              </p>
            ) : (
              <p className="text-sm text-muted">{t.feeByPhone}</p>
            )}
            <span className="text-sm font-bold transition group-hover:translate-x-1" style={{ color }}>{t.viewProfile}</span>
          </div>
        </div>
        <BookingStrip tutor={tutor} t={t} office={office} action={action} />
      </div>
    </div>
  )
}

/** Bottom strip: contact the A Plus office about this tutor, never the tutor directly. */
function BookingStrip({ tutor, t, office, action }: { tutor: PublicTutor; t: C; office?: OfficeContact | null; action?: ReactNode }) {
  const tel = office ? telLink(office.phone) : null
  const wa = office ? whatsappLink(office.whatsapp || office.phone, `Hello ${office.name}, I am interested in tutor ${tutor.display_name} (${tutor.slug}).`) : null
  return (
    <div className="relative z-20 flex items-center gap-3 bg-gradient-to-r from-brand-800 to-brand-600 px-4 py-3 text-white">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/95 p-1">
        <LogoMark priority={false} className="h-6" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13px] font-bold">{t.bookVia}</span>
        <span className="block truncate text-[11px] text-white/65">{t.officeOnly}</span>
      </span>
      {action ?? (
        <span className="flex shrink-0 items-center gap-1.5">
          {tel && (
            <a href={tel} aria-label={`${t.call} ${office?.name ?? ''}`} className="grid size-9 place-items-center rounded-full bg-white/15 transition hover:bg-white/25">
              <Phone className="size-4" />
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-9 place-items-center rounded-full bg-[#25D366] transition hover:scale-105">
              <WhatsAppIcon className="size-4" />
            </a>
          )}
          {!tel && !wa && (
            <Link href={`/request?tutor=${tutor.slug}`} className="rounded-full bg-gold-500 px-3.5 py-2 text-xs font-bold shadow-md shadow-black/10 transition hover:bg-gold-400">
              {t.request}
            </Link>
          )}
        </span>
      )}
    </div>
  )
}

export function gradeRange(grades: string[], t: C = EN) {
  if (!grades.length) return t.gradesOnRequest
  if (grades.length <= 2) return grades.join(', ')
  return `${grades[0]} – ${grades[grades.length - 1]}`
}
