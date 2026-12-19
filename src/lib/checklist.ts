const ID_DOCS = ['national_id', 'kebele_id', 'passport', 'student_id']
const EDU_DOCS = ['degree', 'diploma', 'transcript', 'student_id', 'certificate']

export interface ChecklistInput {
  tutor: { photo_path: string | null; bio: string | null; institution: string | null; education_level: string | null; gender: string | null; guarantor_name: string | null; guarantor_phone: string | null }
  docTypes: string[]
  subjects: number
  grades: number
  locations: number
  feeRequired: boolean
  feePaid: boolean
}

export function applicationChecklist(i: ChecklistInput) {
  const items = [
    { label: 'Profile photo', done: Boolean(i.tutor.photo_path) },
    { label: 'Personal details', done: Boolean(i.tutor.gender) },
    { label: 'Education details', done: Boolean(i.tutor.institution && i.tutor.education_level) },
    { label: 'About you (bio)', done: (i.tutor.bio ?? '').length >= 40 },
    { label: 'Subjects', done: i.subjects > 0 },
    { label: 'Grades', done: i.grades > 0 },
    { label: 'Preferred areas', done: i.locations > 0 },
    { label: 'Guarantor', done: Boolean(i.tutor.guarantor_name && i.tutor.guarantor_phone) },
    { label: 'Identity document', done: i.docTypes.some((d) => ID_DOCS.includes(d)) },
    { label: 'Education document', done: i.docTypes.some((d) => EDU_DOCS.includes(d)) },
  ]
  if (i.feeRequired) items.push({ label: 'Registration fee payment', done: i.feePaid })
  return items
}
