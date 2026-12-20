import { Heart } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getSettings } from '@/lib/settings'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { ButtonLink } from '@/components/ui/button'
import { TutorCard } from '@/components/site/tutor-card'
import type { PublicTutor } from '@/lib/types'

export default async function FavoritesPage() {
  const profile = await requireRole(['parent'])
  const supabase = await createClient()
  const { data: favs } = await supabase.from('favorites').select('tutor_id').eq('parent_id', profile.id).order('created_at', { ascending: false })
  const ids = (favs ?? []).map((f) => f.tutor_id)
  const [{ pricing, site }, tutorsRes] = await Promise.all([
    getSettings(),
    ids.length ? supabase.from('public_tutors').select('*').in('id', ids) : Promise.resolve({ data: [] }),
  ])
  // Tutors that are no longer public simply disappear from the list.
  const tutors = ((tutorsRes.data ?? []) as PublicTutor[]).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
  return (
    <>
      <PageHeader title="Saved tutors" description="Tutors you saved while browsing. Request one, or ask us to compare them for you." />
      {tutors.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {tutors.map((t, i) => <TutorCard key={t.id} tutor={t} index={i} showRate={pricing.show_tutor_rates} currency={pricing.currency} office={{ phone: site.phone, whatsapp: site.whatsapp, name: site.name }} />)}
        </div>
      ) : (
        <EmptyState icon={Heart} title="No saved tutors" description="Tap “Save” on a tutor’s profile to keep them here." action={<ButtonLink href="/tutors">Browse tutors</ButtonLink>} />
      )}
    </>
  )
}
