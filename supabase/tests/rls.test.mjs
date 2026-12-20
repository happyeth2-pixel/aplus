import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import path from 'node:path'

const migDir = process.argv[2]
const db = new PGlite()

const stub = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to anon, authenticated; grant all on storage.objects to anon, authenticated;
`
await db.exec(stub)
for (const f of fs.readdirSync(migDir).sort()) {
  try { await db.exec(fs.readFileSync(path.join(migDir, f), 'utf8')) ; console.log('applied', f) }
  catch (e) { console.error('FAILED', f, e.message); process.exit(1) }
}

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, extra) } }
async function as(uid, fn) {
  await db.exec(uid === 'anon' ? `set role anon; select set_config('request.jwt.claim.sub', '', false);`
    : uid ? `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`
    : `reset role; select set_config('request.jwt.claim.sub', '', false);`)
  try { return await fn() } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`) }
}
async function throws(fn) { try { await fn(); return false } catch { return true } }
const q = async (s, p) => (await db.query(s, p)).rows

async function newUser(meta) {
  const [r] = await q(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [meta.phone + '@t', meta])
  return r.id
}

console.log('\nSign-up')
const parent = await newUser({ full_name: 'Hanna Tesfaye', phone: '+251911000001', role: 'parent' })
const parent2 = await newUser({ full_name: 'Other Parent', phone: '+251911000002' })
const tutor = await newUser({ full_name: 'Abebe Kebede Alemu', phone: '+251911000003', role: 'tutor' })
const sneaky = await newUser({ full_name: 'Sneaky', phone: '+251911000004', role: 'super_admin' })
const adminId = await newUser({ full_name: 'Admin One', phone: '+251911000005' })
const superId = await newUser({ full_name: 'Super Admin', phone: '+251911000006' })
ok('parent profile + parents row', (await q(`select 1 from parents where id=$1`, [parent])).length === 1)
ok('tutor row created with names', (await q(`select first_name, last_name, slug from tutors where id=$1`, [tutor]))[0]?.last_name === 'Kebede Alemu')
ok('role whitelist: super_admin metadata becomes parent', (await q(`select role from profiles where id=$1`, [sneaky]))[0].role === 'parent')
ok('invalid phone rejected', await throws(() => newUser({ full_name: 'Bad', phone: '0911' })))
await q(`update profiles set role='admin' where id=$1`, [adminId])
await q(`update profiles set role='super_admin' where id=$1`, [superId])

console.log('\nProfiles')
ok('parent cannot make self admin', await as(parent, () => throws(() => q(`update profiles set role='admin' where id=$1`, [parent]))))
ok('parent can rename self', await as(parent, async () => (await q(`update profiles set full_name='Hanna T.' where id=$1 returning id`, [parent])).length === 1))
ok('parent cannot see other profiles', await as(parent, async () => (await q(`select * from profiles`)).length === 1))
ok('admin cannot promote to admin', await as(adminId, () => throws(() => q(`update profiles set role='admin' where id=$1`, [parent2]))))
ok('admin can suspend parent', await as(adminId, async () => (await q(`update profiles set status='suspended' where id=$1 returning id`, [sneaky])).length === 1))
ok('super admin can promote', await as(superId, async () => (await q(`update profiles set role='admin' where id=$1 returning id`, [sneaky])).length === 1))
ok('suspended admin has no admin rights', await as(sneaky, async () => (await q(`select * from profiles`)).length <= 1))

console.log('\nTutor application')
ok('tutor edits bio', await as(tutor, async () => (await q(`update tutors set bio='I teach maths', hourly_rate=300 where id=$1 returning id`, [tutor])).length === 1))
ok('tutor cannot publish self', await as(tutor, () => throws(() => q(`update tutors set is_published=true where id=$1`, [tutor]))))
ok('tutor cannot verify self', await as(tutor, () => throws(() => q(`update tutors set is_verified=true where id=$1`, [tutor]))))
ok('tutor cannot approve self', await as(tutor, () => throws(() => q(`update tutors set application_status='approved' where id=$1`, [tutor]))))
ok('tutor adds subject', await as(tutor, async () => (await q(`insert into tutor_subjects values ($1, 1) returning 1`, [tutor])).length === 1))
ok('tutor cannot add subject for other tutor', await as(parent, () => throws(() => q(`insert into tutor_subjects values ($1, 2)`, [tutor]))))
ok('tutor uploads document row', await as(tutor, async () => (await q(`insert into tutor_documents (tutor_id, doc_type, file_path) values ($1,'degree',$2) returning id`, [tutor, tutor + '/deg.pdf'])).length === 1))
ok('tutor cannot mark doc approved on insert', await as(tutor, () => throws(() => q(`insert into tutor_documents (tutor_id, doc_type, file_path, status) values ($1,'degree','x','approved')`, [tutor]))))
ok('tutor submits', await as(tutor, async () => (await q(`update tutors set application_status='pending' where id=$1 returning submitted_at`, [tutor]))[0]?.submitted_at != null))
ok('tutor cannot edit while pending', await as(tutor, () => throws(() => q(`update tutors set bio='changed' where id=$1`, [tutor]))))
ok('anon cannot see pending tutor', await as('anon', async () => (await q(`select * from public_tutors`)).length === 0))
ok('anon cannot read tutors table', await as('anon', async () => (await q(`select * from tutors`)).length === 0))
ok('parent cannot read tutors table', await as(parent, async () => (await q(`select * from tutors`)).length === 0))
ok('parent cannot read documents', await as(parent, async () => (await q(`select * from tutor_documents`)).length === 0))
ok('admin got notification of application', (await q(`select 1 from notifications where user_id=$1 and title='New tutor application'`, [adminId])).length === 1)
ok('admin approves + publishes', await as(adminId, async () => (await q(`update tutors set application_status='approved', is_verified=true, is_published=true where id=$1 returning reviewed_by`, [tutor]))[0]?.reviewed_by === adminId))
ok('tutor notified of approval', (await q(`select 1 from notifications where user_id=$1 and title='Application approved'`, [tutor])).length === 1)
const pub = await as('anon', () => q(`select * from public_tutors`))
ok('anon sees approved tutor', pub.length === 1)
ok('public display name hides last name', pub[0]?.display_name === 'Abebe K.', pub[0]?.display_name)
ok('public view has no phone/guarantor columns', pub[0] && !('phone' in pub[0]) && !('guarantor_phone' in pub[0]) && !('last_name' in pub[0]))
ok('public view has subjects', pub[0]?.subject_names?.[0] === 'Mathematics')
await q(`update profiles set status='suspended' where id=$1`, [tutor])
ok('suspended tutor hidden', await as('anon', async () => (await q(`select * from public_tutors`)).length === 0))
await q(`update profiles set status='active' where id=$1`, [tutor])

console.log('\nRequests')
const [req] = await as(parent, () => q(`insert into tutoring_requests (parent_id, contact_name, contact_phone, grade_id, subject_ids) values ($1,'Hanna','+251911000001',5,'{1}') returning id, reference`, [parent]))
ok('parent creates request with reference', req?.reference?.startsWith('REQ-'))
ok('parent cannot insert request for someone else', await as(parent, () => throws(() => q(`insert into tutoring_requests (parent_id, contact_name, contact_phone) values ($1,'x','+251911000001')`, [parent2]))))
ok('parent cannot self-assign tutor on insert', await as(parent, () => throws(() => q(`insert into tutoring_requests (parent_id, contact_name, contact_phone, assigned_tutor_id) values ($1,'x','+251911000001',$2)`, [parent, tutor]))))
ok('other parent cannot see request', await as(parent2, async () => (await q(`select * from tutoring_requests`)).length === 0))
ok('parent cannot set status active', await as(parent, () => throws(() => q(`update tutoring_requests set status='active' where id=$1`, [req.id]))))
ok('parent cannot change status + other field', await as(parent, () => throws(() => q(`update tutoring_requests set status='cancelled', notes='x' where id=$1`, [req.id]))))
ok('admin moves to tutor_proposed + assigns', await as(adminId, async () => (await q(`update tutoring_requests set status='tutor_proposed', assigned_tutor_id=$2, status_note='We found a tutor' where id=$1 returning id`, [req.id, tutor])).length === 1))
ok('event timeline recorded', (await q(`select count(*)::int c from request_events where request_id=$1`, [req.id]))[0].c === 2)
ok('parent notified', (await q(`select count(*)::int c from notifications where user_id=$1`, [parent]))[0].c >= 2)
ok('tutor notified of assignment', (await q(`select 1 from notifications where user_id=$1 and title='New tutoring assignment'`, [tutor])).length === 1)
const asg = await as(tutor, () => q(`select * from tutor_assignments`))
ok('tutor sees assignment without phone', asg.length === 1 && asg[0].contact_phone === null)
ok('parent2 sees no assignments', await as(parent2, async () => (await q(`select * from tutor_assignments`)).length === 0))
ok('parent cannot cancel at tutor_proposed', await as(parent, () => throws(() => q(`update tutoring_requests set status='cancelled' where id=$1`, [req.id]))))
const [req2] = await as(parent, () => q(`insert into tutoring_requests (parent_id, contact_name, contact_phone) values ($1,'Hanna','+251911000001') returning id`, [parent]))
ok('parent can cancel new request', await as(parent, async () => (await q(`update tutoring_requests set status='cancelled' where id=$1 returning id`, [req2.id])).length === 1))

console.log('\nGuest request linking')
await q(`insert into tutoring_requests (contact_name, contact_phone) values ('Guest','+251911000002')`)
ok('guest request not visible before phone verification', await as(parent2, async () => (await q(`select * from tutoring_requests`)).length === 0))
await as(adminId, () => q(`update profiles set phone_verified=true where id=$1`, [parent2]))
ok('guest request linked after admin verifies phone', await as(parent2, async () => (await q(`select * from tutoring_requests`)).length === 1))

console.log('\nPayments')
await q(`insert into payment_methods (name, account_number) values ('CBE', '1000')`)
ok('payer creates pending payment', await as(tutor, async () => (await q(`insert into payments (payer_id, purpose, amount, method_id, transaction_ref) values ($1,'tutor_registration',200,1,'FT123') returning id`, [tutor])).length === 1))
ok('payer cannot create approved payment', await as(tutor, () => throws(() => q(`insert into payments (payer_id, purpose, amount, status) values ($1,'tutor_registration',200,'approved')`, [tutor]))))
ok('duplicate transaction ref rejected', await as(parent, () => throws(() => q(`insert into payments (payer_id, purpose, amount, method_id, transaction_ref) values ($1,'other',50,1,'ft123')`, [parent]))))
const [pay] = await q(`select id from payments limit 1`)
ok('payer cannot approve own payment', await as(tutor, async () => (await q(`update payments set status='approved' where id=$1 returning id`, [pay.id])).length === 0))
ok('admin approves payment', await as(adminId, async () => (await q(`update payments set status='approved' where id=$1 returning reviewed_by`, [pay.id]))[0]?.reviewed_by === adminId))
ok('payer notified', (await q(`select 1 from notifications where user_id=$1 and title='Payment confirmed'`, [tutor])).length === 1)


console.log('\nPlacements, lessons, invoices, payouts')
await q(`update tutors set application_status='approved' where id=$1`, [tutor])
const [pl] = await as(adminId, () => q(`insert into placements (request_id, parent_id, tutor_id, student_name, rate_type, parent_rate, commission_type, commission_value, status, trial_free)
  values ($1,$2,$3,'Liya','hourly',400,'percent',20,'active',true) returning id`, [req.id, parent, tutor]))
ok('admin creates placement', Boolean(pl?.id))
ok('tutor + parent notified of placement', (await q(`select count(*)::int c from notifications where title like 'New placement%' or title = 'Your tutor is confirmed'`))[0].c === 2)
ok('parent cannot read placements table', await as(parent, async () => (await q(`select * from placements`)).length === 0))
const ppl = await as(parent, () => q(`select * from parent_placements`))
ok('parent sees placement via view without commission', ppl.length === 1 && !('commission_value' in ppl[0]))
const tpl = await as(tutor, () => q(`select * from tutor_placements`))
ok('tutor sees own rate (80% of 400)', Number(tpl[0]?.tutor_rate) === 320 && !('parent_rate' in tpl[0]))
ok('other parent sees no placement', await as(parent2, async () => (await q(`select * from parent_placements`)).length === 0))
const d = (n) => { const x = new Date(); x.setDate(1); x.setDate(n); return x.toISOString().slice(0, 10) }
const month = d(1)
const logLesson = (date, hours, trial = false) => as(tutor, () => q(`insert into lessons (placement_id, tutor_id, lesson_date, hours, is_trial, topic) values ($1,$2,$3,$4,$5,'Algebra') returning id`, [pl.id, tutor, date, hours, trial]))
const [l1] = await logLesson(d(1), 2, true)
const [l2] = await logLesson(d(2), 2)
const [l3] = await logLesson(d(3), 1.5)
ok('tutor logs lessons', Boolean(l1 && l2 && l3))
ok('other user cannot log lessons on placement', await as(parent2, () => throws(() => q(`insert into lessons (placement_id, tutor_id, lesson_date, hours) values ($1,$2,$3,1)`, [pl.id, parent2, d(4)]))))
ok('tutor cannot insert confirmed lesson', await as(tutor, () => throws(() => q(`insert into lessons (placement_id, tutor_id, lesson_date, hours, status) values ($1,$2,$3,1,'confirmed')`, [pl.id, tutor, d(4)]))))
ok('tutor cannot confirm own lesson', await as(tutor, () => throws(() => q(`update lessons set status='confirmed' where id=$1`, [l2.id]))))
ok('parent confirms lesson', await as(parent, async () => (await q(`update lessons set status='confirmed' where id=$1 returning id`, [l2.id])).length === 1))
ok('parent cannot change lesson hours', await as(parent, () => throws(() => q(`update lessons set hours=1 where id=$1`, [l3.id]))))
ok('parent disputes lesson', await as(parent, async () => (await q(`update lessons set status='disputed', parent_comment='Tutor did not come' where id=$1 returning id`, [l3.id])).length === 1))
ok('admins notified of dispute', (await q(`select 1 from notifications where user_id=$1 and title='Lesson disputed by parent'`, [adminId])).length === 1)
ok('tutor cannot edit confirmed lesson', await as(tutor, () => throws(() => q(`update lessons set hours=5 where id=$1`, [l2.id]))))
ok('other parent cannot see lessons', await as(parent2, async () => (await q(`select * from lessons`)).length === 0))
await as(parent, () => q(`update lessons set status='confirmed' where id=$1`, [l1.id]))
ok('parent cannot generate invoice', await as(parent, () => throws(() => q(`select generate_invoice($1, $2::date)`, [pl.id, month]))))
const [{ generate_invoice: invId }] = await as(adminId, () => q(`select generate_invoice($1, $2::date, -50, 'Thanks')`, [pl.id, month]))
const [inv] = await q(`select * from invoices where id=$1`, [invId])
// confirmed: l1 (trial, free) + l2 (2h). l3 disputed. 2h * 400 = 800 - 50 = 750; commission 20% = 150
ok('invoice bills confirmed non-trial hours only', Number(inv.hours) === 2 && Number(inv.subtotal) === 800, JSON.stringify([inv.hours, inv.subtotal]))
ok('adjustment + commission split', Number(inv.total) === 750 && Number(inv.commission_amount) === 150 && Number(inv.tutor_amount) === 600)
ok('duplicate month invoice rejected', await as(adminId, () => throws(() => q(`select generate_invoice($1, $2::date)`, [pl.id, month]))))
ok('invoiced lesson cannot be changed by parent', await as(parent, () => throws(() => q(`update lessons set status='disputed' where id=$1`, [l2.id]))))
const pinv = await as(parent, () => q(`select * from parent_invoices`))
ok('parent sees invoice without commission', pinv.length === 1 && !('commission_amount' in pinv[0]) && !('tutor_amount' in pinv[0]))
ok('parent cannot read invoices table', await as(parent, async () => (await q(`select * from invoices`)).length === 0))
ok('parent2 cannot pay parent1 invoice', await as(parent2, () => throws(() => q(`insert into payments (payer_id, purpose, amount, invoice_id) values ($1,'tuition',750,$2)`, [parent2, invId]))))
const [pp] = await as(parent, () => q(`insert into payments (payer_id, purpose, amount, invoice_id, transaction_ref, method_id) values ($1,'tuition',750,$2,'FT999',1) returning id`, [parent, invId]))
ok('parent pays own invoice (pending)', Boolean(pp))
ok('pending payment does not mark invoice paid', (await q(`select status from invoices where id=$1`, [invId]))[0].status === 'issued')
const te = await as(tutor, () => q(`select * from tutor_earnings`))
ok('tutor sees earning share only', te.length === 1 && Number(te[0].tutor_amount) === 600 && !('total' in te[0]))
ok('payout refused before parent paid', await as(adminId, () => throws(() => q(`select create_payout($1, array[$2]::uuid[], 'cash')`, [tutor, invId]))))
ok('cancel refused while payment pending', await as(adminId, () => throws(() => q(`select cancel_invoice($1)`, [invId]))))
await as(adminId, () => q(`update payments set status='approved' where id=$1`, [pp.id]))
const [paid] = await q(`select status, paid_amount from invoices where id=$1`, [invId])
ok('approved payment marks invoice paid', paid.status === 'paid' && Number(paid.paid_amount) === 750)
ok('tutor notified of earnings', (await q(`select 1 from notifications where user_id=$1 and title='Earnings confirmed'`, [tutor])).length === 1)
ok('tutor cannot create payout', await as(tutor, () => throws(() => q(`select create_payout($1, array[$2]::uuid[], 'cash')`, [tutor, invId]))))
const [{ create_payout: poId }] = await as(adminId, () => q(`select create_payout($1, array[$2]::uuid[], 'bank_transfer', 'TX1')`, [tutor, invId]))
ok('payout amount = tutor share', Number((await q(`select amount from tutor_payouts where id=$1`, [poId]))[0].amount) === 600)
ok('invoice cannot be paid out twice', await as(adminId, () => throws(() => q(`select create_payout($1, array[$2]::uuid[], 'cash')`, [tutor, invId]))))
ok('tutor sees own payout', await as(tutor, async () => (await q(`select * from tutor_payouts`)).length === 1))
ok('parent cannot see payouts', await as(parent, async () => (await q(`select * from tutor_payouts`)).length === 0))
const [{ issue_placement_fee: feeId }] = await as(adminId, () => q(`select issue_placement_fee($1, 500)`, [pl.id]))
const [fee] = await q(`select commission_amount, tutor_amount from invoices where id=$1`, [feeId])
ok('placement fee goes fully to agency', Number(fee.commission_amount) === 500 && Number(fee.tutor_amount) === 0)
await as(adminId, () => q(`select cancel_invoice($1)`, [feeId]))
ok('admin cancels unpaid invoice', (await q(`select status from invoices where id=$1`, [feeId]))[0].status === 'cancelled')
await as(adminId, () => q(`update placements set status='ended' where id=$1`, [pl.id]))
ok('tutor cannot log lessons on ended placement', await as(tutor, () => throws(() => logLesson(d(5), 1))))

console.log('\nProgress reports, reviews, referrals, online checkout')
const [rep] = await as(tutor, () => q(`insert into progress_reports (placement_id, tutor_id, period_start, summary, effort) values ($1,$2,$3,'Good progress on algebra this month.',4) returning id, period_start`, [pl.id, tutor, d(15)]))
ok('tutor writes draft report (period normalised)', Boolean(rep) && String(rep.period_start instanceof Date ? rep.period_start.toISOString() : rep.period_start).includes(month.slice(0, 7)))
ok('parent cannot see draft report', await as(parent, async () => (await q(`select * from progress_reports`)).length === 0))
ok('other user cannot write report for placement', await as(parent2, () => throws(() => q(`insert into progress_reports (placement_id, tutor_id, period_start, summary) values ($1,$2,$3,'xxxxxxxxxxxx')`, [pl.id, parent2, d(1)]))))
await as(tutor, () => q(`update progress_reports set status='shared' where id=$1`, [rep.id]))
ok('parent sees shared report + notified', await as(parent, async () => (await q(`select * from progress_reports`)).length === 1) && (await q(`select 1 from notifications where user_id=$1 and title='New progress report'`, [parent])).length === 1)
ok('tutor cannot edit shared report', await as(tutor, () => throws(() => q(`update progress_reports set summary='Changed after sharing!!' where id=$1`, [rep.id]))))
ok('parent can mark report read', await as(parent, async () => (await q(`update progress_reports set parent_seen_at=now() where id=$1 returning id`, [rep.id])).length === 1))
ok('parent cannot change report text', await as(parent, () => throws(() => q(`update progress_reports set summary='Parent rewrote this' where id=$1`, [rep.id]))))
ok('other parent cannot see report', await as(parent2, async () => (await q(`select * from progress_reports`)).length === 0))

ok('parent without lessons cannot review tutor', await as(parent2, () => throws(() => q(`insert into reviews (tutor_id, parent_id, rating, comment) values ($1,$2,5,'Great')`, [tutor, parent2]))))
ok('parent cannot self-approve review', await as(parent, () => throws(() => q(`insert into reviews (tutor_id, parent_id, rating, status) values ($1,$2,5,'approved')`, [tutor, parent]))))
ok('parent with confirmed lessons reviews tutor', await as(parent, async () => (await q(`insert into reviews (tutor_id, parent_id, placement_id, rating, comment) values ($1,$2,$3,5,'Very patient teacher') returning id`, [tutor, parent, pl.id])).length === 1))
ok('only one review per tutor', await as(parent, () => throws(() => q(`insert into reviews (tutor_id, parent_id, rating) values ($1,$2,4)`, [tutor, parent]))))
ok('admins notified of review', (await q(`select 1 from notifications where user_id=$1 and title='New review to moderate'`, [adminId])).length === 1)
ok('pending review not public', (await q(`select * from public_reviews where tutor_id=$1`, [tutor])).length === 0)

const [{ referral_code: code1 }] = await q(`select referral_code from parents where id=$1`, [parent])
ok('parents get referral code', /^[A-Z2-9]{6}$/.test(code1))
ok('parent cannot change own referral code', await as(parent, () => throws(() => q(`update parents set referral_code='AAAAAA' where id=$1`, [parent]))))
ok('parent cannot apply referral', await as(parent2, () => throws(() => q(`select apply_referral($1, $2)`, [parent2, code1]))))
ok('self-referral refused', (await q(`select apply_referral($1, $2) r`, [parent, code1]))[0].r === false)
const newParent = await newUser({ full_name: 'Referred Family', phone: '+251911000009', role: 'parent' })
ok('server applies referral code', (await q(`select apply_referral($1, lower($2)) r`, [newParent, code1]))[0].r === true)
ok('second referral for same family refused', (await q(`select apply_referral($1, $2) r`, [newParent, code1]))[0].r === false)
const mr = await as(parent, () => q(`select * from my_referrals`))
ok('referrer sees masked referral', mr.length === 1 && mr[0].referred_first_name === 'Referred' && !('referred_id' in mr[0]))
ok('referred parent cannot read referrals table', await as(newParent, async () => (await q(`select * from referrals`)).length === 0))
await q(`update settings set value = value || '{"referral_enabled": true, "referral_reward_amount": 200}'::jsonb where key='business'`)
const [pl2] = await as(adminId, () => q(`insert into placements (parent_id, tutor_id, rate_type, parent_rate, commission_value, status) values ($1,$2,'monthly',3000,15,'active') returning id`, [newParent, tutor]))
const [{ generate_invoice: inv2 }] = await as(adminId, () => q(`select generate_invoice($1, $2::date)`, [pl2.id, month]))
await as(adminId, () => q(`insert into payments (payer_id, purpose, amount, invoice_id, status) values ($1,'tuition',3000,$2,'approved')`, [newParent, inv2]))
const [refRow] = await q(`select status, reward_amount from referrals where referred_id=$1`, [newParent])
ok('referral qualifies on first paid invoice', refRow.status === 'qualified' && Number(refRow.reward_amount) === 200, JSON.stringify(refRow))
ok('referrer notified', (await q(`select 1 from notifications where user_id=$1 and title='Thank you for your referral!'`, [parent])).length === 1)

const [pl3] = await as(adminId, () => q(`insert into placements (parent_id, tutor_id, rate_type, parent_rate, commission_value, status) values ($1,$2,'monthly',2000,10,'active') returning id`, [parent, tutor]))
const [{ generate_invoice: inv3 }] = await as(adminId, () => q(`select generate_invoice($1, $2::date)`, [pl3.id, month]))
ok('users cannot create checkouts directly', await as(parent, () => throws(() => q(`insert into online_checkouts (tx_ref, payer_id, purpose, amount) values ('x',$1,'tuition',1)`, [parent]))))
await q(`insert into online_checkouts (tx_ref, payer_id, purpose, invoice_id, amount) values ('APT-T1',$1,'tuition',$2,2000)`, [parent, inv3])
ok('users cannot complete checkout', await as(parent, () => throws(() => q(`select complete_online_checkout('APT-T1', true, 2000, 'ETB', 'CH1', '{}')`))))
ok('amount mismatch not recorded', (await q(`select complete_online_checkout('APT-T1', true, 20, 'ETB', 'CH1', '{}') r`))[0].r === null && (await q(`select status from online_checkouts where tx_ref='APT-T1'`))[0].status === 'mismatch')
await q(`insert into online_checkouts (tx_ref, payer_id, purpose, invoice_id, amount) values ('APT-T2',$1,'tuition',$2,2000)`, [parent, inv3])
const [{ r: pay1 }] = await q(`select complete_online_checkout('APT-T2', true, 2000, 'etb', 'CH2', '{}') r`)
const [{ r: pay2 }] = await q(`select complete_online_checkout('APT-T2', true, 2000, 'ETB', 'CH2', '{}') r`)
ok('verified checkout records approved payment once', Boolean(pay1) && pay1 === pay2 && (await q(`select count(*)::int c from payments where invoice_id=$1`, [inv3]))[0].c === 1)
ok('invoice paid by online payment', (await q(`select status from invoices where id=$1`, [inv3]))[0].status === 'paid')
ok('payer sees own checkout only', await as(parent, async () => (await q(`select * from online_checkouts`)).length === 2) && await as(parent2, async () => (await q(`select * from online_checkouts`)).length === 0))

console.log('\nSchools and tutor fees')
const [sch] = await q(`insert into tutoring_requests (client_type, school_name, contact_name, contact_phone, teachers_needed, engagement, subject_ids, grade_ids) values ('school','Burayu Academy','Director','+251911000009',2,'full_time','{1}','{5,6}') returning id`)
ok('school request stored', Boolean(sch?.id))
ok('school request needs a school name', await throws(() => q(`insert into tutoring_requests (client_type, contact_name, contact_phone) values ('school','x','+251911000009')`)))
ok('admins notified of school request', (await q(`select count(*)::int c from notifications where title='New school request'`))[0].c > 0)
ok('tutor cannot issue a charge', await as(tutor, () => throws(() => q(`insert into tutor_charges (tutor_id, description, amount) values ($1,'x',100)`, [tutor]))))
const [chg] = await as(adminId, () => q(`insert into tutor_charges (tutor_id, description, amount, request_id) values ($1,'School placement fee',1500,$2) returning id`, [tutor, sch.id]))
ok('admin issues charge', Boolean(chg?.id))
ok('tutor notified of charge', (await q(`select count(*)::int c from notifications where user_id=$1 and title like 'Fee due%'`, [tutor]))[0].c === 1)
ok('tutor sees own charge', await as(tutor, async () => (await q(`select id from tutor_charges`)).length === 1))
ok('parent cannot see charges', await as(parent, async () => (await q(`select id from tutor_charges`)).length === 0))
ok('parent cannot pay a tutor charge', await as(parent, () => throws(() => q(`insert into payments (payer_id, purpose, amount, charge_id) values ($1,'tutor_fee',1500,$2)`, [parent, chg.id]))))
const [cp] = await as(tutor, () => q(`insert into payments (payer_id, purpose, amount, charge_id, method_id, transaction_ref) values ($1,'tutor_fee',1500,$2,1,'TF-PAY-1') returning id`, [tutor, chg.id]))
ok('tutor pays own charge (pending)', Boolean(cp?.id) && (await q(`select status from tutor_charges where id=$1`, [chg.id]))[0].status === 'open')
ok('tutor cannot mark charge paid', await as(tutor, async () => (await q(`update tutor_charges set status='paid' where id=$1 returning id`, [chg.id])).length === 0))
await as(adminId, () => q(`update payments set status='approved' where id=$1`, [cp.id]))
ok('verified payment marks charge paid', (await q(`select status, paid_amount from tutor_charges where id=$1`, [chg.id]))[0].status === 'paid')

console.log('\nSettings, storage, audit')
ok('anon reads public settings only', await as('anon', async () => { const r = await q(`select key from settings`); return r.length === 5 && !r.find(x => x.key === 'business') }))
ok('anon cannot write settings', await as('anon', async () => (await q(`update settings set value='{}' where key='site' returning key`)).length === 0))
ok('admin reads business', await as(adminId, async () => (await q(`select key from settings where key='business'`)).length === 1))
ok('tutor uploads own document file', await as(tutor, async () => (await q(`insert into storage.objects (bucket_id, name) values ('tutor-documents', $1) returning id`, [tutor + '/id.jpg'])).length === 1))
ok('user cannot upload into another folder', await as(parent, () => throws(() => q(`insert into storage.objects (bucket_id, name) values ('tutor-documents', $1)`, [tutor + '/x.jpg']))))
ok('parent cannot read tutor documents', await as(parent, async () => (await q(`select * from storage.objects where bucket_id='tutor-documents'`)).length === 0))
ok('admin reads tutor documents', await as(adminId, async () => (await q(`select * from storage.objects where bucket_id='tutor-documents'`)).length === 1))
ok('audit log has entries', (await q(`select count(*)::int c from audit_logs`))[0].c > 5)
ok('parent cannot read audit log', await as(parent, async () => (await q(`select * from audit_logs`)).length === 0))
ok('parent cannot call notify()', await as(parent, () => throws(() => q(`select notify($1,'x','y','z')`, [parent]))))
ok('own notifications only', await as(parent, async () => (await q(`select distinct user_id from notifications`)).every(r => r.user_id === parent)))

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
