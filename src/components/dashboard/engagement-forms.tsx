'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { adminAddReferral, saveProgressReport, submitReview } from '@/app/actions/engagement'
import { ActionForm, SelectField, SubmitButton, TextArea, TextField } from '@/components/ui/form'
import { cn } from '@/lib/cn'
import { periodLabel } from '@/lib/constants'

export interface ReportValues {
  id: string
  summary: string
  strengths: string | null
  improvements: string | null
  next_steps: string | null
  effort: number | null
  understanding: number | null
}

const SCALE = [
  { value: '', label: '—' },
  { value: '1', label: '1 · Needs a lot of support' },
  { value: '2', label: '2 · Below expectations' },
  { value: '3', label: '3 · Satisfactory' },
  { value: '4', label: '4 · Good' },
  { value: '5', label: '5 · Excellent' },
]

export function ProgressReportForm({ placementId, months, report }: { placementId: string; months?: string[]; report?: ReportValues }) {
  return (
    <ActionForm action={saveProgressReport} className="space-y-4" resetOnSuccess={!report}>
      <input type="hidden" name="placement_id" value={placementId} />
      {report ? <input type="hidden" name="id" value={report.id} /> : (
        <SelectField label="Month" name="month" required options={(months ?? []).map((m) => ({ value: m, label: periodLabel(`${m}-01`) }))} />
      )}
      <TextArea label="How did the month go?" name="summary" required rows={4} maxLength={4000} defaultValue={report?.summary} placeholder="Topics covered, attendance, homework, results of any tests…" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextArea label="Strengths" name="strengths" rows={3} maxLength={2000} defaultValue={report?.strengths ?? ''} />
        <TextArea label="Needs improvement" name="improvements" rows={3} maxLength={2000} defaultValue={report?.improvements ?? ''} />
      </div>
      <TextArea label="Plan for next month / how parents can help" name="next_steps" rows={2} maxLength={2000} defaultValue={report?.next_steps ?? ''} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Effort" name="effort" defaultValue={report?.effort ? String(report.effort) : ''} options={SCALE} />
        <SelectField label="Understanding" name="understanding" defaultValue={report?.understanding ? String(report.understanding) : ''} options={SCALE} />
      </div>
      <div className="flex flex-wrap gap-2">
        <SubmitButton name="intent" value="draft" variant="secondary">Save draft</SubmitButton>
        <SubmitButton name="intent" value="share">Share with family</SubmitButton>
      </div>
      <p className="text-xs text-muted">Once shared, a report can no longer be edited. Be honest, specific and respectful.</p>
    </ActionForm>
  )
}

export function ReviewForm({ tutorId, placementId, tutorName }: { tutorId: string; placementId: string; tutorName: string }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  return (
    <ActionForm action={submitReview} className="space-y-4">
      <input type="hidden" name="tutor_id" value={tutorId} />
      <input type="hidden" name="placement_id" value={placementId} />
      <input type="hidden" name="rating" value={rating || ''} />
      <fieldset>
        <legend className="field-label">Your rating for {tutorName}</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              aria-pressed={rating === n}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="rounded p-0.5 focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <Star className={cn('size-8 transition', (hover || rating) >= n ? 'fill-gold-400 text-gold-500' : 'text-ink/20')} />
            </button>
          ))}
        </div>
      </fieldset>
      <TextArea label="Your experience (optional)" name="comment" rows={4} maxLength={1500} placeholder="What did the tutor do well? Would you recommend them to other families?" />
      <p className="text-xs text-muted">Only your first name is shown with the review. Our office checks reviews before they are published.</p>
      <SubmitButton disabled={!rating}>Submit review</SubmitButton>
    </ActionForm>
  )
}

export function AddReferralForm({ referredId }: { referredId: string }) {
  return (
    <ActionForm action={adminAddReferral} className="flex flex-wrap items-end gap-2" resetOnSuccess>
      <input type="hidden" name="referred_id" value={referredId} />
      <TextField label="Referred by (code)" name="code" required maxLength={12} placeholder="K7M2QX" className="w-40" />
      <SubmitButton size="sm" variant="secondary">Link</SubmitButton>
    </ActionForm>
  )
}
