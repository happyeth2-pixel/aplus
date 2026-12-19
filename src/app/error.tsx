'use client'

import { useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600"><AlertTriangle className="size-7" /></div>
        <h1 className="mt-6 text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-muted">Please try again. If the problem continues, contact our office.</p>
        {error.digest && <p className="mt-2 font-mono text-xs text-muted">Ref: {error.digest}</p>}
        <button onClick={reset} className="mt-6 rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700">Try again</button>
      </div>
    </div>
  )
}
