import Link from 'next/link'
import { getImageProps } from 'next/image'
import { ArrowDown, ArrowRight, BadgeCheck, GraduationCap, School } from 'lucide-react'
import { DEFAULT_SETTINGS, getSettings } from '@/lib/settings'
import { getDict, localizeCatalog, localizeTutor } from '@/lib/i18n/server'
import { getCatalog } from '@/lib/catalog'
import { getFeaturedTutors } from '@/lib/tutors'
import { PHOTOS, type Photo } from '@/lib/images'
import { ButtonLink } from '@/components/ui/button'
import { ContactButtons } from '@/components/site/contact'
import { PhotoCredit } from '@/components/site/photo-credit'
import { TutorPicker } from '@/components/site/tutor-picker'
import { LiquidPhoto } from '@/components/fx/liquid-photo'
import { Scatter } from '@/components/fx/scatter'
import { Rift } from '@/components/fx/rift'
import { ParticleSteps } from '@/components/fx/particle-steps'
import { BookShelf } from '@/components/fx/book-shelf'
import { TileCollage } from '@/components/fx/tile-collage'
import { WarpedGrid } from '@/components/fx/warped-grid'

const CREAM = '#fffdf8'
const ORANGE = '#f26b3a'

const GROUP_LABEL: Record<string, string> = {
  core: 'Core', language: 'Languages', science: 'Sciences', social: 'Social sciences', tech: 'Technology', early: 'Early learning', exam: 'Exam preparation', general: 'Other',
}

function optimized(photo: Photo) {
  const w = 720
  return getImageProps({ src: photo.src, alt: '', width: w, height: Math.round((w * photo.src.height) / photo.src.width), quality: 60 }).props.src
}

export default async function HomePage() {
  const [{ site, home, pricing }, rawCatalog, rawTutors, { locale, t }] = await Promise.all([getSettings(), getCatalog(), getFeaturedTutors(24), getDict()])
  const { fx, home: h } = t
  const catalog = localizeCatalog(rawCatalog, locale)
  const tutors = rawTutors.map((tu) => localizeTutor(tu, catalog, locale))
  const D = DEFAULT_SETTINGS.home
  const heroTitle = locale === 'am' ? home.hero_title_am || D.hero_title_am : locale === 'om' ? home.hero_title_om || D.hero_title_om : home.hero_title
  const shelf = catalog.subjects.slice(0, 16).map((s) => ({ id: s.id, name: s.name, group: GROUP_LABEL[s.category] ?? s.category }))
  const exam = catalog.subjects.find((s) => s.category === 'exam')
  const collage = [PHOTOS.boyPaper, PHOTOS.teacherClass, PHOTOS.kidsBench, PHOTOS.childrenRoom, PHOTOS.teacherChildren].map(optimized)
  const marquee = catalog.subjects.map((s) => s.name)

  return (
    <>
      {/* ───────── Hero: full photo (dot-matrix reveal → liquid on hover) + scattering daisies ───────── */}
      <section className="relative isolate flex min-h-[86svh] items-end overflow-hidden lg:items-center">
        <LiquidPhoto src={PHOTOS.teacherChildren.src} alt={PHOTOS.teacherChildren.alt} priority sizes="100vw" className="!absolute inset-0 -z-20 size-full" imgClassName="object-[28%_35%] lg:object-[70%_40%]" />
        {/* bright wash so text stays readable without dimming the photo */}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-white via-white/75 to-white/0 lg:bg-gradient-to-r lg:from-white lg:via-white/80 lg:to-white/0" aria-hidden />
        <Scatter layer="back" count={18} className="max-sm:opacity-60" />
        <div className="container-page relative z-10 pb-10 lg:py-24">
          <div className="max-w-2xl">
            <ul className="flex flex-wrap gap-2">
              {fx.chips.map((c, i) => (
                <li key={c} className="inline-flex animate-fade-up items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-ink shadow-sm ring-1 ring-ink/5 backdrop-blur" style={{ animationDelay: `${i * 80}ms` }}>
                  <BadgeCheck className="size-4" style={{ color: ['#10b5a0', '#f26b3a', '#8b5cf6'][i] }} aria-hidden /> {c}
                </li>
              ))}
            </ul>
            <h1 className="mt-5 animate-fade-up text-[2.5rem] leading-[1.02] font-bold tracking-[-0.035em] text-brand-800 [animation-delay:120ms] sm:text-6xl lg:text-7xl">
              {heroTitle}
            </h1>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:220ms]">
              <a href="#choose" className="group inline-flex h-14 items-center gap-2.5 rounded-full bg-gold-500 px-7 text-base font-bold text-white shadow-lg shadow-gold-500/35 transition hover:bg-gold-600 active:scale-[0.98]">
                {fx.chooseCta} <ArrowDown className="size-5 transition group-hover:translate-y-0.5" />
              </a>
              <ButtonLink href="/request" size="lg" variant="secondary" className="h-14">{t.common.requestTutor}</ButtonLink>
            </div>
          </div>
        </div>
        <Scatter layer="front" count={18} className="max-sm:hidden" />
        <PhotoCredit photo={PHOTOS.teacherChildren} className="absolute right-3 bottom-3 z-20 hidden sm:block" />
      </section>

      {/* ───────── Choose your tutor ───────── */}
      <section id="choose" className="container-page scroll-mt-20 py-14 sm:py-20">
        <h2 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl" data-reveal>{fx.chooseTitle}</h2>
        <TutorPicker tutors={tutors} showRate={pricing.show_tutor_rates} currency={pricing.currency} t={fx} card={t.card} requestLabel={t.common.requestTutor} office={{ phone: site.phone, whatsapp: site.whatsapp, name: site.name }} />

        {/* Schools: we act as their recruiting agent too */}
        <Link
          href="/schools"
          data-reveal
          className="group relative mt-12 flex items-center gap-4 overflow-hidden rounded-[2rem] bg-brand-800 p-5 text-white shadow-lift sm:p-7"
        >
          <span className="absolute -top-10 -right-10 size-40 rounded-full bg-gold-500/30 blur-2xl transition-transform duration-700 group-hover:scale-150" aria-hidden />
          <span className="absolute -bottom-12 left-1/3 size-32 rounded-full bg-c3/30 blur-2xl" aria-hidden />
          <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-gold-500 to-sun shadow-lg sm:size-16">
            <School className="size-7 sm:size-8" />
          </span>
          <span className="relative min-w-0 flex-1">
            <span className="block font-display text-xl font-bold sm:text-2xl">{t.schools.bandTitle}</span>
            <span className="block text-sm text-white/70 sm:text-base">{t.schools.bandText}</span>
          </span>
          <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand-800 transition group-hover:translate-x-1">
            <ArrowRight className="size-5" />
          </span>
        </Link>
      </section>

      {/* ───────── Marquee → rift ───────── */}
      {marquee.length > 0 && (
        <div className="overflow-hidden bg-gold-500 py-4 text-white" aria-hidden>
          <div className="marquee flex w-max gap-8 font-display text-2xl font-bold whitespace-nowrap sm:text-3xl">
            {[...marquee, ...marquee].map((s, i) => (
              <span key={i} className="flex items-center gap-8">
                <span className={i % 2 ? 'text-white' : 'text-stroke'}>{s}</span>
                <span className="text-sun">✚</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <Rift from={ORANGE} to={CREAM} />

      {/* ───────── How it works: particle sculptures, titles only ───────── */}
      <section className="container-page py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4" data-reveal>
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{fx.howShort}</h2>
          <Link href="/how-it-works" className="inline-flex items-center gap-1 text-sm font-bold text-gold-600 hover:underline">
            {h.seeProcess} <ArrowRight className="size-4" />
          </Link>
        </div>
        <ParticleSteps steps={h.steps} labels={{ step: fx.step }} compact />
      </section>

      {/* ───────── Subjects: book shelf ───────── */}
      {shelf.length > 0 && (
        <section className="container-page py-14">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl" data-reveal>{fx.shelfTitle}</h2>
          <div className="mt-8" data-reveal>
            <BookShelf books={shelf} labels={{ findTutors: fx.findTutors, request: fx.requestSubject, close: fx.close, hint: fx.shelfHint }} />
          </div>
        </section>
      )}

      {/* ───────── Grid collage ───────── */}
      <section className="container-page py-14">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div data-reveal="left">
            <TileCollage images={collage} alt={fx.collageAlt} className="mx-auto max-w-md overflow-hidden rounded-[1.75rem]" />
            <p className="mx-auto mt-3 max-w-md text-xs text-muted">{fx.photosNote} <Link href="/credits" className="underline">{fx.credits}</Link></p>
          </div>
          <div data-reveal="right">
            <h2 className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl">{fx.collageTitle}</h2>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#choose" className="inline-flex h-13 items-center gap-2 rounded-full bg-brand-700 px-7 font-bold text-white transition hover:bg-brand-800">
                {fx.chooseCta} <ArrowRight className="size-5" />
              </a>
              {exam && (
                <Link href={`/tutors?subject=${exam.id}`} className="inline-flex h-13 items-center gap-2 rounded-full bg-white px-6 font-bold ring-1 ring-ink/10 hover:ring-gold-400">
                  <GraduationCap className="size-5 text-gold-500" /> {h.examTitle}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Final CTA (bright) ───────── */}
      <Rift from={CREAM} to={ORANGE} seed={9} className="mt-6" />
      <section data-flush-footer className="relative isolate overflow-hidden bg-gradient-to-br from-gold-500 via-[#ff8a3d] to-sun py-20 text-center text-white">
        <WarpedGrid className="-z-10 opacity-50 mix-blend-soft-light" spacing={40} />
        <div className="container-page" data-reveal="zoom">
          <h2 className="mx-auto max-w-2xl text-4xl font-bold sm:text-6xl">{h.finalTitle}</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/request" size="lg" className="bg-white text-gold-600 hover:bg-white/90">{t.common.requestTutor}</ButtonLink>
            <ContactButtons site={site} size="lg" light t={t.common} />
          </div>
        </div>
      </section>
    </>
  )
}
