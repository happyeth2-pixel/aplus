import Link from 'next/link'
import { BadgeCheck, BookOpen, GraduationCap, MapPin, Star } from 'lucide-react'
import type { PublicTutor } from '@/lib/types'
import { money, photoUrl } from '@/lib/format'
import { Avatar, Badge } from '@/components/ui/misc'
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

export function TutorCard({ tutor, showRate = true, currency = 'ETB', t = EN }: { tutor: PublicTutor; showRate?: boolean; currency?: string; t?: C }) {
  return (
    <Link
      href={`/tutors/${tutor.slug}`}
      className="group card relative flex flex-col overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="flex items-start gap-4">
        <div className="relative">
          <Avatar src={photoUrl(tutor.photo_path)} name={tutor.display_name} size={64} className="ring-4 ring-cream" />
          {tutor.is_verified && (
            <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-white">
              <BadgeCheck className="size-5 text-brand-600" aria-label={t.verifiedTutor} />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-sans text-lg font-semibold group-hover:text-brand-700">{tutor.display_name}</h3>
            {tutor.is_sample && <SampleBadge t={t} />}
          </div>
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
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {tutor.subject_names.slice(0, 4).map((s) => (
          <span key={s} className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink/80">{s}</span>
        ))}
        {tutor.subject_names.length > 4 && (
          <span className="rounded-full px-2 py-1 text-xs text-muted">+{tutor.subject_names.length - 4}</span>
        )}
      </div>

      <div className="mt-auto space-y-1.5 pt-4 text-sm text-muted">
        <p className="flex items-center gap-1.5 truncate">
          <BookOpen className="size-4 shrink-0" aria-hidden />
          {gradeRange(tutor.grade_names, t)}
        </p>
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
        <span className="text-sm font-semibold text-brand-700 transition group-hover:translate-x-0.5">{t.viewProfile}</span>
      </div>
    </Link>
  )
}

export function gradeRange(grades: string[], t: C = EN) {
  if (!grades.length) return t.gradesOnRequest
  if (grades.length <= 2) return grades.join(', ')
  return `${grades[0]} – ${grades[grades.length - 1]}`
}
