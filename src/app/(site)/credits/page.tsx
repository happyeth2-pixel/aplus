import type { Metadata } from 'next'
import Image from 'next/image'
import { ALL_PHOTOS } from '@/lib/images'
import { getDict } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Image credits', description: 'Photographers whose work appears on this website.' }

export default async function CreditsPage() {
  const { t } = await getDict()
  return (
    <section className="container-page py-14">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{t.fx.credits}</h1>
      <p className="mt-3 max-w-2xl text-muted">{t.fx.photosNote}</p>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ALL_PHOTOS.map((p, i) => (
          <li key={p.url} data-reveal style={{ ['--i' as string]: i % 3 }} className="overflow-hidden rounded-3xl bg-white ring-1 ring-ink/8">
            <Image src={p.src} alt={p.alt} placeholder="blur" sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="aspect-[4/3] w-full object-cover" />
            <div className="p-4 text-sm">
              <p className="text-ink/80">{p.alt}</p>
              <p className="mt-1 text-muted">
                Photo by <a href={p.authorUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">{p.author}</a> on{' '}
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Unsplash</a>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs text-muted">Logo and illustrations © A Plus Tutors. Photos used under the Unsplash License.</p>
    </section>
  )
}
