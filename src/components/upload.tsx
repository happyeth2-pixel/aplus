'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, FileUp, Loader2, Paperclip } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { DOC_TYPES, DOCUMENT_TYPES, IMAGE_TYPES, UPLOAD_MAX_BYTES } from '@/lib/constants'
import { recordDocument, recordPhoto } from '@/app/actions/tutor'
import { buttonClass } from '@/components/ui/button'
import { Avatar } from '@/components/ui/misc'

function extFor(file: File) {
  const fromName = file.name.split('.').pop()?.toLowerCase()
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName
  return file.type === 'application/pdf' ? 'pdf' : 'jpg'
}

/** Uploads a file straight to Supabase Storage under "<userId>/…". RLS enforces the folder. */
async function uploadFile(bucket: string, userId: string, file: File, allowed: string[]) {
  if (!allowed.includes(file.type)) throw new Error('This file type is not allowed. Use JPG, PNG, WEBP' + (allowed.includes('application/pdf') ? ' or PDF.' : '.'))
  if (file.size > UPLOAD_MAX_BYTES) throw new Error('File is too large. Maximum size is 5 MB.')
  const path = `${userId}/${crypto.randomUUID()}.${extFor(file)}`
  const { error } = await createClient().storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw new Error('Upload failed. Check your connection and try again.')
  return path
}

export function PhotoUpload({ userId, currentUrl, name }: { userId: string; currentUrl: string | null; name: string }) {
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [preview, setPreview] = useState<string | null>(currentUrl)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  return (
    <div className="flex items-center gap-5">
      <Avatar src={preview} name={name || 'Tutor'} size={96} className="ring-4 ring-sand" />
      <div>
        <input
          ref={input}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          className="sr-only"
          aria-label="Choose profile photo"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            setError(null)
            start(async () => {
              try {
                const path = await uploadFile('tutor-photos', userId, file, IMAGE_TYPES)
                const res = await recordPhoto(path)
                if (res?.error) throw new Error(res.error)
                setPreview(URL.createObjectURL(file))
                router.refresh()
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Upload failed')
              } finally {
                if (input.current) input.current.value = ''
              }
            })
          }}
        />
        <button type="button" className={buttonClass('secondary', 'sm')} disabled={pending} onClick={() => input.current?.click()}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
          {preview ? 'Change photo' : 'Upload photo'}
        </button>
        <p className="mt-2 text-xs text-muted">A clear, recent photo of your face. JPG or PNG, max 5 MB.</p>
        {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
      </div>
    </div>
  )
}

export function DocumentUpload({ userId }: { userId: string }) {
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [docType, setDocType] = useState('')
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  return (
    <div className="rounded-xl border border-dashed border-ink/20 bg-sand/30 p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label>
          <span className="field-label">Document type</span>
          <select className="field-input" value={docType} onChange={(e) => setDocType(e.target.value)}>
            <option value="">Choose…</option>
            {DOCUMENT_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
        <label>
          <span className="field-label">Description (optional)</span>
          <input className="field-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. BSc Mathematics, AAU" maxLength={120} />
        </label>
        <input
          ref={input}
          type="file"
          accept={DOC_TYPES.join(',')}
          className="sr-only"
          aria-label="Choose document file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            setError(null)
            start(async () => {
              try {
                const path = await uploadFile('tutor-documents', userId, file, DOC_TYPES)
                const res = await recordDocument({ path, docType, title })
                if (res?.error) throw new Error(res.error)
                setDocType('')
                setTitle('')
                router.refresh()
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Upload failed')
              } finally {
                if (input.current) input.current.value = ''
              }
            })
          }}
        />
        <button
          type="button"
          className={buttonClass('primary', 'md')}
          disabled={pending || !docType}
          onClick={() => input.current?.click()}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />} Upload
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">Photo or scan (JPG, PNG, PDF), max 5 MB. Documents are private — only our verification team can see them.</p>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  )
}

/** Uploads a payment proof and puts its path in a hidden input named "proof_path". */
export function ProofUpload({ userId }: { userId: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [path, setPath] = useState('')
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <div>
      <span className="field-label">Payment screenshot or receipt</span>
      <input type="hidden" name="proof_path" value={path} />
      <input
        ref={input}
        type="file"
        accept={DOC_TYPES.join(',')}
        className="sr-only"
        aria-label="Choose receipt file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (!file) return
          setError(null)
          start(async () => {
            try {
              const p = await uploadFile('payment-proofs', userId, file, DOC_TYPES)
              setPath(p)
              setFileName(file.name)
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Upload failed')
            }
          })
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={buttonClass('secondary', 'sm')} disabled={pending} onClick={() => input.current?.click()}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Paperclip className="size-4" />}
          {path ? 'Replace file' : 'Attach file'}
        </button>
        {fileName && <span className="text-sm text-brand-700">✓ {fileName}</span>}
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  )
}
