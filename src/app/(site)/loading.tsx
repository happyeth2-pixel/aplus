export default function Loading() {
  return (
    <div className="container-page py-14" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-72 animate-pulse rounded-xl bg-ink/8" />
      <div className="mt-4 h-5 w-96 max-w-full animate-pulse rounded-lg bg-ink/5" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card h-64 animate-pulse bg-white/70" />
        ))}
      </div>
    </div>
  )
}
