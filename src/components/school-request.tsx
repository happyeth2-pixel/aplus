'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, Briefcase, CalendarClock, Clock, GraduationCap, X } from 'lucide-react'
import { submitSchoolRequest } from '@/app/actions/public'
import { ActionForm, CheckboxGroup, FormSection, NumberStepper, PhoneField, RadioCards, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import { AreaCombobox } from '@/components/area-combobox'
import { TutorPicker } from '@/components/site/tutor-picker'
import type { OfficeContact } from '@/components/site/tutor-card'
import { Avatar } from '@/components/ui/misc'
import { photoUrl } from '@/lib/format'
import { fmt, type Dict } from '@/lib/i18n/dictionaries'
import type { Grade, Location, PublicTutor, Subject } from '@/lib/types'

export function SchoolRequest({
  tutors,
  subjects,
  grades,
  locations,
  initialSlugs,
  office,
  showRate,
  currency,
  t,
  dict,
}: {
  tutors: PublicTutor[]
  subjects: Subject[]
  grades: Grade[]
  locations: Location[]
  initialSlugs: string[]
  office: OfficeContact
  showRate: boolean
  currency: string
  t: Dict['schools']
  dict: Pick<Dict, 'fx' | 'card' | 'request' | 'common'>
}) {
  const [selected, setSelected] = useState<string[]>(initialSlugs.filter((s) => tutors.some((tu) => tu.slug === s)))
  const [limit, setLimit] = useState(6)
  const toggle = (slug: string) => setSelected((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug].slice(0, 12)))
  const picked = selected.map((s) => tutors.find((tu) => tu.slug === s)).filter(Boolean) as PublicTutor[]
  // Hide the floating "N added" bar once the form itself is on screen.
  const [formVisible, setFormVisible] = useState(false)
  useEffect(() => {
    const el = document.getElementById('form')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { rootMargin: '0px 0px -40% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      {tutors.length > 0 && (
        <section id="pick" className="container-page scroll-mt-24 py-14 sm:py-20">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-brand-800 sm:text-4xl">{t.pickTitle}</h2>
            <p className="mt-2 text-muted">{t.pickHint}</p>
          </div>
          <TutorPicker
            tutors={tutors}
            showRate={showRate}
            currency={currency}
            t={dict.fx}
            card={dict.card}
            requestLabel={t.cta}
            office={office}
            limit={limit}
            showSeeAll={false}
            select={{ selected, onToggle: toggle, addLabel: t.add, addedLabel: t.added }}
          />
          {tutors.length > limit && (
            <div className="mt-10 flex justify-center">
              <button type="button" onClick={() => setLimit((l) => l + 9)} className="rounded-full bg-white px-6 py-3 font-bold text-brand-700 ring-1 ring-ink/10 transition hover:ring-brand-300">
                {dict.fx.seeAll}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Floating "N added" bar, above the phone tab bar */}
      {picked.length > 0 && !formVisible && (
        <a
          href="#form"
          className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-md animate-fade-up items-center gap-3 rounded-full bg-brand-800 py-2 pr-2 pl-5 text-white shadow-2xl shadow-brand-900/40 sm:bottom-6"
        >
          <span className="hidden -space-x-2 min-[420px]:flex">
            {picked.slice(0, 3).map((tu) => <Avatar key={tu.id} src={photoUrl(tu.photo_path)} name={tu.display_name} size={32} className="ring-2 ring-brand-800" />)}
          </span>
          <span className="flex-1 truncate text-sm font-bold">{fmt(t.selectedN, { n: picked.length })}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-4 py-2 text-sm font-bold">
            {t.send} <ArrowDown className="size-4" />
          </span>
        </a>
      )}

      <section id="form" className="scroll-mt-24 bg-gradient-to-b from-[#fbf6ea] to-cream py-14 sm:py-20">
        <div className="container-page max-w-3xl">
          <h2 className="mb-2 text-3xl font-bold tracking-tight text-brand-800 sm:text-4xl">{t.formTitle}</h2>
          <p className="mb-8 text-muted">{t.free}</p>

          <ActionForm action={submitSchoolRequest} className="space-y-5">
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            {selected.map((s) => <input key={s} type="hidden" name="tutor_slugs" value={s} />)}

            <FormSection n={1} title={t.schoolLegend}>
              <TextField label={t.schoolName} name="school_name" required autoComplete="organization" />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label={t.contactName} name="contact_name" required autoComplete="name" />
                <TextField label={t.contactRole} name="contact_role" placeholder={t.rolePh} autoComplete="organization-title" />
              </div>
              <PhoneField label={dict.request.phone} name="contact_phone" required hint={dict.request.phoneHint} />
              <AreaCombobox locations={locations} label={dict.request.area} placeholder={dict.request.chooseArea} hint={dict.request.landmark} />
            </FormSection>

            <FormSection n={2} title={t.needsLegend}>
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberStepper key={picked.length} label={t.teachers} name="teachers_needed" min={1} max={100} defaultValue={Math.max(1, picked.length)} />
                <SelectField
                  label={dict.request.genderPref}
                  name="gender_preference"
                  placeholder={dict.request.noPref}
                  options={[{ value: 'female', label: dict.request.femaleTutor }, { value: 'male', label: dict.request.maleTutor }]}
                />
              </div>
              <RadioCards
                legend={t.engagement}
                name="engagement"
                defaultValue="full_time"
                columns={4}
                options={[
                  { value: 'full_time', label: t.jobs.full_time, icon: <Briefcase /> },
                  { value: 'part_time', label: t.jobs.part_time, icon: <Clock /> },
                  { value: 'short_term', label: t.jobs.short_term, icon: <CalendarClock /> },
                  { value: 'exam_prep', label: t.jobs.exam_prep, icon: <GraduationCap /> },
                ]}
              />
              <CheckboxGroup legend={t.subjects} name="subject_ids" options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
              <CheckboxGroup legend={t.grades} name="grade_ids" options={grades.map((g) => ({ value: g.id, label: g.name }))} />
            </FormSection>

            <FormSection n={3} title={t.notes}>
              {picked.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {picked.map((tu) => (
                    <li key={tu.id} className="inline-flex items-center gap-2 rounded-full bg-c3/10 py-1 pr-1 pl-1 text-sm font-bold text-ink ring-1 ring-c3/30">
                      <Avatar src={photoUrl(tu.photo_path)} name={tu.display_name} size={26} />
                      {tu.display_name}
                      <button type="button" onClick={() => toggle(tu.slug)} className="grid size-6 place-items-center rounded-full hover:bg-white" aria-label={`${t.clear} ${tu.display_name}`}>
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <TextField label={t.salary} name="budget_note" placeholder={t.salaryPh} />
              <TextArea label={<span className="sr-only">{t.notes}</span>} name="notes" placeholder={t.notesPh} rows={3} />
            </FormSection>

            <SubmitButton size="lg" variant="gold" pendingText={t.sending} className="w-full">
              {t.send}
            </SubmitButton>
          </ActionForm>
        </div>
      </section>
    </>
  )
}
