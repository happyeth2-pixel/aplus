export const AVAILABILITY_SLOTS = [
  { value: 'weekday_morning', label: 'Weekday mornings' },
  { value: 'weekday_afternoon', label: 'Weekday afternoons' },
  { value: 'weekday_evening', label: 'Weekday evenings' },
  { value: 'saturday', label: 'Saturdays' },
  { value: 'sunday', label: 'Sundays' },
] as const

export const availabilityLabel = (v: string) =>
  AVAILABILITY_SLOTS.find((s) => s.value === v)?.label ?? v

export const LANGUAGES = ['Amharic', 'English', 'Afaan Oromo', 'Tigrinya', 'Somali', 'French', 'Arabic'] as const

export const DOCUMENT_TYPES = [
  { value: 'national_id', label: 'National ID (Fayda)' },
  { value: 'kebele_id', label: 'Kebele ID' },
  { value: 'passport', label: 'Passport' },
  { value: 'student_id', label: 'University student ID' },
  { value: 'degree', label: 'Degree certificate' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'transcript', label: 'Transcript' },
  { value: 'certificate', label: 'Other certificate' },
  { value: 'police_clearance', label: 'Police clearance' },
  { value: 'other', label: 'Other' },
] as const

export const documentLabel = (v: string) => DOCUMENT_TYPES.find((d) => d.value === v)?.label ?? v

export const REQUEST_STATUSES = [
  { value: 'new', label: 'New', tone: 'blue', parentText: 'We received your request and will call you soon.' },
  { value: 'contacted', label: 'Contacted', tone: 'blue', parentText: 'We have spoken with you about your needs.' },
  { value: 'reviewing', label: 'Finding a tutor', tone: 'amber', parentText: 'We are selecting a suitable tutor.' },
  { value: 'tutor_proposed', label: 'Tutor proposed', tone: 'amber', parentText: 'We have proposed a tutor. Please confirm with our office.' },
  { value: 'parent_confirmed', label: 'Confirmed', tone: 'green', parentText: 'You confirmed the tutor. We are arranging the schedule.' },
  { value: 'payment_pending', label: 'Payment pending', tone: 'amber', parentText: 'Waiting for payment verification.' },
  { value: 'active', label: 'Tutoring active', tone: 'green', parentText: 'Lessons are in progress.' },
  { value: 'completed', label: 'Completed', tone: 'gray', parentText: 'This tutoring arrangement has ended.' },
  { value: 'cancelled', label: 'Cancelled', tone: 'red', parentText: 'This request was cancelled.' },
] as const

export type RequestStatus = (typeof REQUEST_STATUSES)[number]['value']
export const requestStatus = (v: string) => REQUEST_STATUSES.find((s) => s.value === v) ?? REQUEST_STATUSES[0]

export const APPLICATION_STATUSES = {
  draft: { label: 'Not submitted', tone: 'gray' },
  pending: { label: 'Under review', tone: 'amber' },
  needs_correction: { label: 'Corrections needed', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Not approved', tone: 'red' },
} as const

export const PAYMENT_STATUSES = {
  pending: { label: 'Pending verification', tone: 'amber' },
  approved: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
} as const

export const PAYMENT_PURPOSES: Record<string, string> = {
  tutor_registration: 'Tutor registration fee',
  parent_registration: 'Parent registration fee',
  placement_fee: 'Placement fee',
  tuition: 'Tutoring fee',
  tutor_fee: 'Tutor fee to A Plus',
  other: 'Other',
}

export const ENGAGEMENTS = [
  { value: 'full_time', label: 'Full-time teacher' },
  { value: 'part_time', label: 'Part-time teacher' },
  { value: 'short_term', label: 'Short-term / substitute' },
  { value: 'exam_prep', label: 'Exam preparation' },
] as const
export const engagementLabel = (v: string | null | undefined) => ENGAGEMENTS.find((e) => e.value === v)?.label ?? '—'

export const CHARGE_KINDS: Record<string, string> = {
  school_placement: 'School placement fee',
  family_placement: 'Family placement fee',
  listing: 'Listing fee',
  other: 'Other fee',
}
export const CHARGE_STATUSES = {
  open: { label: 'Unpaid', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
} as const

export const CONTACT_KINDS = [
  { value: 'general', label: 'General question' },
  { value: 'complaint', label: 'Complaint' },
  { value: 'replacement', label: 'Tutor replacement' },
  { value: 'refund', label: 'Refund / cancellation' },
  { value: 'partnership', label: 'School / partnership' },
] as const

export const PAGE_SIZE = 12
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const DOC_TYPES = [...IMAGE_TYPES, 'application/pdf']

export const PLACEMENT_STATUSES = {
  trial: { label: 'Trial', tone: 'blue' },
  active: { label: 'Active', tone: 'green' },
  paused: { label: 'Paused', tone: 'amber' },
  ended: { label: 'Ended', tone: 'gray' },
} as const

export const LESSON_STATUSES = {
  logged: { label: 'Awaiting confirmation', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'green' },
  disputed: { label: 'Disputed', tone: 'red' },
} as const

export const INVOICE_STATUSES = {
  issued: { label: 'Unpaid', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
} as const

export const PAYOUT_METHODS: Record<string, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  mobile_money: 'Mobile money',
}

/** "Mar 2027" for an invoice period start (YYYY-MM-DD). */
export const periodLabel = (start: string | null | undefined) =>
  start ? new Date(`${start}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—'

export const rateLabel = (rateType: string) => (rateType === 'monthly' ? 'per month' : 'per hour')
