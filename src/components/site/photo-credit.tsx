import type { Photo } from '@/lib/images'
import { cn } from '@/lib/cn'

/** Small on-image attribution: "Photo: Name / Unsplash". */
export function PhotoCredit({ photo, className }: { photo: Photo; className?: string }) {
  return (
    <p className={cn('pointer-events-auto rounded-full bg-ink/55 px-2.5 py-1 text-[10px] font-medium text-white/85 backdrop-blur', className)}>
      Photo:{' '}
      <a href={photo.authorUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{photo.author}</a>
      {' / '}
      <a href={photo.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Unsplash</a>
    </p>
  )
}
