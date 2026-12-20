export type Role = 'super_admin' | 'admin' | 'tutor' | 'parent'
export type ApplicationStatus = 'draft' | 'pending' | 'needs_correction' | 'approved' | 'rejected'
export type PaymentStatus = 'pending' | 'approved' | 'rejected'

export interface Profile {
  id: string
  role: Role
  full_name: string
  phone: string
  phone_verified: boolean
  status: 'active' | 'suspended'
  created_at: string
}

export interface CatalogItem {
  id: number
  name: string
  name_am: string | null
  is_active: boolean
  sort_order: number
}
export interface Subject extends CatalogItem { category: string }
export interface Grade extends CatalogItem { level: string }
export interface Location extends CatalogItem { city: string }

export interface PublicTutor {
  id: string
  slug: string
  first_name: string
  display_name: string
  gender: 'male' | 'female' | null
  bio: string | null
  education_level: string | null
  institution: string | null
  field_of_study: string | null
  graduation_year: number | null
  is_student: boolean
  years_experience: number
  experience_summary: string | null
  teaching_methods: string | null
  languages: string[]
  availability: string[]
  hourly_rate: number | null
  photo_path: string | null
  is_verified: boolean
  is_sample: boolean
  created_at: string
  subject_ids: number[]
  subject_names: string[]
  grade_ids: number[]
  grade_names: string[]
  location_ids: number[]
  location_names: string[]
  rating: number | null
  review_count: number
}

export interface Tutor {
  id: string
  slug: string | null
  first_name: string
  last_name: string
  gender: 'male' | 'female' | null
  date_of_birth: string | null
  bio: string | null
  education_level: string | null
  institution: string | null
  field_of_study: string | null
  graduation_year: number | null
  is_student: boolean
  years_experience: number
  experience_summary: string | null
  teaching_methods: string | null
  languages: string[]
  availability: string[]
  hourly_rate: number | null
  photo_path: string | null
  address_area: string | null
  guarantor_name: string | null
  guarantor_phone: string | null
  emergency_contact: string | null
  application_status: ApplicationStatus
  correction_notes: string | null
  rejection_reason: string | null
  is_verified: boolean
  is_published: boolean
  is_sample: boolean
  submitted_at: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface TutorDocument {
  id: string
  tutor_id: string
  doc_type: string
  title: string | null
  file_path: string
  status: 'pending' | 'approved' | 'rejected'
  admin_comment: string | null
  created_at: string
}

export interface TutoringRequest {
  id: string
  reference: string
  parent_id: string | null
  child_id: string | null
  contact_name: string
  contact_phone: string
  location_id: number | null
  area_detail: string | null
  grade_id: number | null
  subject_ids: number[]
  student_name: string | null
  preferred_tutor_id: string | null
  gender_preference: 'male' | 'female' | null
  sessions_per_week: number | null
  preferred_times: string[]
  budget_note: string | null
  wants_trial: boolean
  notes: string | null
  status: string
  assigned_tutor_id: string | null
  status_note: string | null
  source: string
  client_type: 'family' | 'school'
  school_name: string | null
  contact_role: string | null
  teachers_needed: number | null
  engagement: string | null
  grade_ids: number[]
  preferred_tutor_ids: string[]
  created_at: string
  updated_at: string
}

export interface TutorCharge {
  id: string
  reference: string
  tutor_id: string
  kind: string
  description: string
  amount: number
  paid_amount: number
  status: 'open' | 'paid' | 'cancelled'
  request_id: string | null
  due_date: string | null
  created_at: string
}

export interface PaymentMethod {
  id: number
  name: string
  kind: 'manual' | 'online'
  account_name: string | null
  account_number: string | null
  instructions: string | null
  is_active: boolean
  requires_reference: boolean
  requires_proof: boolean
  sort_order: number
}

export interface Payment {
  id: string
  reference: string
  payer_id: string | null
  purpose: string
  request_id: string | null
  amount: number
  currency: string
  method_id: number | null
  transaction_ref: string | null
  proof_path: string | null
  payer_note: string | null
  status: PaymentStatus
  admin_note: string | null
  reviewed_at: string | null
  created_at: string
}

export interface Notification {
  id: number
  title: string
  body: string | null
  link: string | null
  read_at: string | null
  created_at: string
}

export type ActionState = {
  ok?: boolean
  message?: string
  error?: string
  fieldErrors?: Record<string, string>
  /** Optional follow-up link shown with the success message. */
  link?: string
} | null
