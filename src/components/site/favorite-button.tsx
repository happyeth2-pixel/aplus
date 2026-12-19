'use client'

import { useOptimistic, useTransition } from 'react'
import { Heart } from 'lucide-react'
import { toggleFavorite } from '@/app/actions/parent'
import { cn } from '@/lib/cn'

export function FavoriteButton({ tutorId, initial }: { tutorId: string; initial: boolean }) {
  const [fav, setFav] = useOptimistic(initial)
  const [, start] = useTransition()
  return (
    <button
      type="button"
      aria-pressed={fav}
      onClick={() =>
        start(async () => {
          setFav(!fav)
          await toggleFavorite(tutorId, !fav)
        })
      }
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition',
        fav ? 'border-red-200 bg-red-50 text-red-600' : 'border-ink/15 bg-white hover:border-ink/30',
      )}
    >
      <Heart className={cn('size-4', fav && 'fill-current')} aria-hidden />
      {fav ? 'Saved' : 'Save'}
    </button>
  )
}
