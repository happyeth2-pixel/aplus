// Adds clearly-labelled DEMO tutors for development and design review.
// Every demo profile has is_sample = true and shows a "Demo profile" badge.
// Remove them before launch:  npm run seed:demo -- --remove
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from './_env.mjs'

const { url, key, domain } = loadEnv()
const supabase = createClient(url, key, { auth: { persistSession: false } })
const PREFIX = '+25179900' // reserved-looking range used only for demo accounts

if (process.argv.includes('--remove')) {
  const { data } = await supabase.from('tutors').select('id').eq('is_sample', true)
  for (const t of data ?? []) await supabase.auth.admin.deleteUser(t.id)
  console.log(`✓ Removed ${data?.length ?? 0} demo tutors.`)
  process.exit(0)
}

const ids = async (table, names) => {
  const { data } = await supabase.from(table).select('id, name').in('name', names)
  return (data ?? []).map((r) => r.id)
}

const DEMO = [
  { first: 'Demo', last: 'Tutor A', gender: 'female', edu: 'BA / BSc / BEd', inst: 'Sample University', field: 'Mathematics', years: 4, rate: 350, subjects: ['Mathematics', 'Physics', 'Grade 12 National Exam Prep'], grades: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'], areas: ['Bole', 'Yeka'] },
  { first: 'Demo', last: 'Tutor B', gender: 'male', edu: 'University student', inst: 'Sample University', field: 'Biology', years: 1, rate: 200, subjects: ['Biology', 'Chemistry', 'General Science'], grades: ['Grade 7', 'Grade 8', 'Grade 9'], areas: ['Kirkos', 'Lideta', 'Arada'], student: true },
  { first: 'Demo', last: 'Tutor C', gender: 'female', edu: 'Certified teacher (TTC)', inst: 'Sample Teachers College', field: 'Primary education', years: 8, rate: 250, subjects: ['Reading & Phonics', 'English', 'Amharic', 'Mathematics'], grades: ['KG', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4'], areas: ['Bole', 'Nifas Silk-Lafto'] },
  { first: 'Demo', last: 'Tutor D', gender: 'male', edu: 'MA / MSc', inst: 'Sample University', field: 'English literature', years: 6, rate: 400, subjects: ['English', 'SAT / IGCSE'], grades: ['Grade 10', 'Grade 11', 'Grade 12', 'International curriculum'], areas: ['Bole', 'Kirkos', 'Yeka'] },
]

for (const [i, d] of DEMO.entries()) {
  const phone = `${PREFIX}${String(i + 1).padStart(3, '0')}`
  const { data: existing } = await supabase.from('profiles').select('id').eq('phone', phone).maybeSingle()
  if (existing) { console.log(`· ${phone} exists, skipping`); continue }
  const { data, error } = await supabase.auth.admin.createUser({
    email: `${phone.slice(1)}@${domain}`,
    password: crypto.randomUUID(),
    email_confirm: true,
    user_metadata: { full_name: `${d.first} ${d.last}`, phone, role: 'tutor' },
  })
  if (error) throw error
  const id = data.user.id
  await supabase.from('tutors').update({
    first_name: d.first, last_name: d.last, gender: d.gender, education_level: d.edu, institution: d.inst,
    field_of_study: d.field, is_student: Boolean(d.student), years_experience: d.years, hourly_rate: d.rate,
    languages: ['Amharic', 'English'], availability: ['weekday_evening', 'saturday'],
    bio: 'This is a demo profile used while the website is being set up. It does not describe a real person.',
    teaching_methods: 'Demo content.', application_status: 'approved', is_published: true, is_verified: false, is_sample: true,
  }).eq('id', id)
  const link = async (table, col, values) => values.length && supabase.from(table).insert(values.map((v) => ({ tutor_id: id, [col]: v })))
  await link('tutor_subjects', 'subject_id', await ids('subjects', d.subjects))
  await link('tutor_grades', 'grade_id', await ids('grades', d.grades))
  await link('tutor_locations', 'location_id', await ids('locations', d.areas))
  console.log(`✓ Demo tutor ${d.first} ${d.last}`)
}
console.log('Done. Demo profiles show a "Demo profile" badge. Remove with: npm run seed:demo -- --remove')
