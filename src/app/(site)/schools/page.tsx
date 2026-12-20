import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowRight, BadgeCheck, MousePointerClick, RefreshCw, Timer } from 'lucide-react'
import { getSettings } from '@/lib/settings'
import { getCatalog } from '@/lib/catalog'
import { getFeaturedTutors } from '@/lib/tutors'
import { getDict, localizeCatalog, localizeTutor } from '@/lib/i18n/server'
import { PHOTOS } from '@/lib/images'
import { PhotoCredit } from '@/components/site/photo-credit'
import { Scatter } from '@/components/fx/scatter'
import { SchoolRequest } from '@/components/school-request'

export const metadata: Metadata = {
  title: 'Teachers for schools',
  description: 'A Plus finds verified teachers for private schools in Sheger City and Addis Ababa. Tell us what you need, interview our shortlist, and your teacher starts.',
}

const PERK_ICONS = [BadgeCheck, Timer, RefreshCw]
const STEP_COLORS = ['#22568a', '#f26b3a', '#10b5a0']

export default async function SchoolsPage({ searchParams }: { searchParams: Promise<{ tutor?: string | string[] }> }) {
  const sp = await searchParams
  const [{ site, pricing }, rawCatalog, rawTutors, { locale, t: dict }] = await Promise.all([getSettings(), getCatalog(), getFeaturedTutors(60), getDict()])
  const t = dict.schools
  const catalog = localizeCatalog(rawCatalog, locale)
  const tutors = rawTutors.map((tu) => localizeTutor(tu, catalog, locale))
  const initial = (Array.isArray(sp.tutor) ? sp.tutor : sp.tutor ? [sp.tutor] : []).slice(0, 12)
  const photo = PHOTOS.teacherClass

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Image src={photo.src} alt="" aria-hidden priority placeholder="blur" sizes="100vw" className="absolute inset-0 -z-20 size-full object-cover object-[60%_40%]" />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-brand-900 via-brand-900/75 to-brand-900/20 lg:bg-gradient-to-r lg:from-brand-900 lg:via-brand-900/80 lg:to-transparent" aria-hidden />
        <Scatter layer="back" count={10} seed={44} className="max-sm:hidden" />
        <div className="container-page relative z-10 flex min-h-[78svh] flex-col justify-end py-12 sm:min-h-0 sm:py-28">
          <div className="max-w-2xl animate-fade-up">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold tracking-[0.18em] text-white uppercase backdrop-blur">
              <span className="size-2 rounded-full bg-sun" /> {t.eyebrow}
            </p>
            <h1 className="text-4xl leading-[1.04] font-bold tracking-tight text-white sm:text-6xl">{t.title}</h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">{t.subtitle}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {t.perks.map((p, i) => {
                const Icon = PERK_ICONS[i % PERK_ICONS.length]
                return (
                  <li key={p} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-brand-800">
                    <Icon className="size-4 text-gold-500" /> {p}
                  </li>
                )
              })}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#form" className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-500 px-7 py-4 font-bold text-white shadow-lg shadow-gold-500/30 transition hover:bg-gold-600">
                {t.cta} <ArrowRight className="size-5" />
              </a>
              {tutors.length > 0 && (
                <a href="#pick" className="inline-flex items-center justify-center gap-2 rounded-full bg-white/15 px-7 py-4 font-bold text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/25">
                  <MousePointerClick className="size-5" /> {t.pick}
                </a>
              )}
            </div>
          </div>
        </div>
        <PhotoCredit photo={photo} className="absolute right-3 bottom-2 z-10" />
      </section>

      {/* three steps */}
      <section className="container-page -mt-6 relative z-20">
        <ol className="grid gap-3 sm:grid-cols-3">
          {t.steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/8">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold text-white" style={{ background: STEP_COLORS[i] }}>{i + 1}</span>
              <span className="font-bold text-ink">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <SchoolRequest
        tutors={tutors}
        subjects={catalog.subjects}
        grades={catalog.grades}
        locations={catalog.locations}
        initialSlugs={initial}
        office={{ phone: site.phone, whatsapp: site.whatsapp, name: site.name }}
        showRate={pricing.show_tutor_rates}
        currency={pricing.currency}
        t={t}
        dict={{ fx: dict.fx, card: dict.card, request: dict.request, common: dict.common }}
      />
    </>
  )
}
