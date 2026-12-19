// Adds clearly-labelled DEMO tutors for development and design review.
// Every demo profile has is_sample = true and shows a "Demo profile" badge.
// Remove them before launch:  npm run seed:demo -- --remove
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from './_env.mjs'

const { url, key, domain } = loadEnv()
const supabase = createClient(url, key, { auth: { persistSession: false } })
const PREFIX = '+251799000' // + 3 digits = 9 digits after 251; range used only for demo accounts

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

// 20 clearly-labelled demo profiles ("Demo Tutor A" … "Demo Tutor T"), generated with some variety.
const PROFILES = [
  { field: 'Mathematics', subjects: ['Mathematics', 'Physics', 'Grade 12 National Exam Prep'], grades: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'] },
  { field: 'Biology', subjects: ['Biology', 'Chemistry', 'General Science'], grades: ['Grade 7', 'Grade 8', 'Grade 9'] },
  { field: 'Primary education', subjects: ['Reading & Phonics', 'English', 'Amharic', 'Mathematics'], grades: ['KG', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4'] },
  { field: 'English literature', subjects: ['English', 'SAT / IGCSE'], grades: ['Grade 10', 'Grade 11', 'Grade 12', 'International curriculum'] },
  { field: 'Chemistry', subjects: ['Chemistry', 'Biology', 'Grade 8 Regional Exam Prep'], grades: ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'] },
  { field: 'Computer science', subjects: ['ICT / Computer', 'Mathematics'], grades: ['Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'] },
  { field: 'Languages', subjects: ['Afaan Oromo', 'Amharic', 'English'], grades: ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'] },
  { field: 'Physics', subjects: ['Physics', 'Mathematics'], grades: ['Grade 11', 'Grade 12'] },
  { field: 'Social sciences', subjects: ['Social Studies', 'History', 'Geography', 'Citizenship'], grades: ['Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'] },
  { field: 'Economics', subjects: ['Economics', 'Mathematics'], grades: ['Grade 11', 'Grade 12'] },
  { field: 'Early childhood', subjects: ['Reading & Phonics', 'Environmental Science', 'Mathematics'], grades: ['KG', 'Grade 1', 'Grade 2'] },
  { field: 'Mathematics education', subjects: ['Mathematics', 'Grade 6 Regional Exam Prep'], grades: ['Grade 4', 'Grade 5', 'Grade 6'] },
]
const EDU = ['BA / BSc / BEd', 'University student', 'Certified teacher (TTC)', 'MA / MSc']
const AREAS = ['Bole', 'Yeka', 'Kirkos', 'Lideta', 'Arada', 'Nifas Silk-Lafto', 'Kolfe Keranio', 'Gullele', 'Akaky Kaliti', 'Lemi Kura', 'Addis Ketema']
const DEMO = Array.from({ length: 20 }, (_, i) => {
  const p = PROFILES[i % PROFILES.length]
  const edu = EDU[i % EDU.length]
  return {
    first: 'Demo', last: `Tutor ${String.fromCharCode(65 + i)}`,
    gender: i % 2 ? 'male' : 'female',
    edu, inst: edu.includes('TTC') ? 'Sample Teachers College' : 'Sample University', field: p.field,
    student: edu === 'University student',
    years: edu === 'University student' ? 1 + (i % 2) : 2 + ((i * 3) % 9),
    rate: 180 + ((i * 37) % 9) * 30,
    subjects: p.subjects, grades: p.grades,
    areas: [AREAS[i % AREAS.length], AREAS[(i + 3) % AREAS.length]],
  }
})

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
