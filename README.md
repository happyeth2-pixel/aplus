# A Plus Tutors — Home-to-Home Tutoring Agency Platform

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, Row Level Security)

A public website plus parent, tutor and admin dashboards for an Ethiopian home-tutoring agency.
Phone + WhatsApp are the main channels; login is **phone number + password** (no SMS, no email).

## What is included (Phases 1–3)

**Public site:** home, tutor search (subject, grade, area, gender, experience, availability, max rate, sort, pagination),
tutor profiles, request form (works without an account), how it works, subjects & grades, pricing, about, contact,
FAQ, trust & safety, become-a-tutor, login, parent & tutor registration, SEO (metadata, sitemap, robots, JSON-LD).

**Parents:** dashboard, request tracking with timeline, cancel early requests, children, saved tutors,
payments + registration fee (if enabled), profile, password change.

**Tutors:** guided application (profile, photo, subjects/grades/areas, availability, guarantor, private documents,
registration fee if enabled), checklist + submit, status & correction notes, assignments, payment history.

**Admin:** overview with setup checklist, requests (status workflow, tutor matching ranked by fit, internal/public notes,
phone/walk-in intake), applications (document review with expiring links, approve / ask for changes / reject,
verified badge, publish), tutors, parents (verify phone, suspend, reset password), manual account creation,
payments (verify / reject, record cash, receipts), payment methods, settings (contact numbers, registration open/closed,
self-registration, fees, commission, trial/replacement/referral rules, pricing page, policies, homepage text),
subjects / grades / areas, FAQs, testimonials, review moderation, messages & complaints, administrators (super admin), audit log.

**Billing (Phase 2):**
- **Placements.** Created from a request once the family confirms a tutor. Each placement records an hourly or fixed monthly fee, a commission (percent or fixed, copied from settings and editable per placement), free trial lessons, the schedule, and a status (trial / active / paused / ended).
- **Lesson log.** The tutor logs each lesson with date, hours, topic and progress notes. The parent confirms it or reports a problem. Disputed lessons notify the admins and are never billed.
- **Monthly invoices.** Generated per placement from confirmed, unbilled lessons (or the flat monthly fee), with an optional adjustment. The commission split is calculated in the database. Optional one-time placement fee. Invoices are printable at `/invoice/<id>`.
- **Payments.** Families pay invoices through the usual pay-and-upload-receipt flow. When an admin verifies a payment, the invoice is marked paid automatically.
- **Tutor payouts.** Admins pay tutors from invoices the family has paid. Payouts are recorded as cash, bank or mobile money with a reference. An invoice can only be paid out once.
- **Dashboards.**
  - Tutors: students, lesson log, and an earnings page (ready / waiting / paid out).
  - Parents: lessons to confirm, invoices with amount due.
  - Admins: placements, invoices, payouts by tutor, and a yearly finance overview (billed, agency share, collected, owed by families, owed to tutors).
- **Who sees what.** Parents never see the commission or the tutor's share. Tutors never see the parent's price or the commission. Both read through restricted database views.

**Families & trust (Phase 3):**
- **Progress reports.** Tutors write a monthly report on each placement: summary, strengths, what to improve, next steps, and effort and understanding scores. Drafts are private. Once shared, the report is locked and the family is notified. Parents see reports on the placement page, where they are marked as read.
- **Parent reviews.** A parent can review a tutor only after at least one confirmed lesson with that tutor, once per tutor. Reviews wait for approval under *Admin → Website content* before they appear on the tutor's profile, and they show the parent's first name only.
- **Referrals.** Every parent has a referral code and a share link (`/register?ref=CODE`). A referral qualifies automatically when the referred family's first tuition invoice is paid, if the programme is enabled in Settings. Admins record how the reward was given under *Admin → Referrals*.
- **Online payments with Chapa** (telebirr, CBE Birr, M-Pesa, cards). This is optional. It turns on when `CHAPA_SECRET_KEY` is set and an active payment method of type *Online* exists. The server checks every transaction with Chapa's verify API before recording it, so the redirect, callback and webhook never mark anything as paid by themselves. Recording is idempotent, so a payment is never counted twice. Manual payments keep working as before.
- **Amharic.** A language switch (English / አማርኛ) covers the public site, the request form, login, parent sign-up and the parent menu. Subject, grade and area names come from the database's Amharic columns. The homepage headline has Amharic fields under *Settings → Homepage*. Admin and tutor dashboards, notifications and error messages are still English. **The Amharic text should be reviewed by a native speaker before launch.**

**Not yet built:** Amharic for dashboards and notifications, automatic SMS, Chapa payouts to tutors.

## Security model

- Every table has **RLS**. Role checks run in the database (`is_admin()`), not only in the UI.
- Guard triggers stop users changing protected fields (role, status, approval, verification, publishing), lock
  applications under review, and only let a super admin grant admin rights.
- The public reads tutors only through the `public_tutors` view: first name + last initial, **no phone, no guarantor,
  no documents, no last name**. Pending, hidden or suspended tutors are never visible.
- Tutor documents and payment proofs live in **private** buckets; admins get 10-minute signed links.
- Payments always start as `pending`; the amount comes from admin settings, never from the browser.
  A receipt exists only after an admin approves.
- Guest requests are attached to a parent account only after an admin **verifies the parent's phone**
  (phones are not verified at sign-up, so automatic linking would leak requests).
- The service-role key is used only on the server, after permission checks, for: creating accounts,
  resetting passwords, inserting guest requests and contact messages.
- Billing tables (placements, invoices) are admin-only. Invoices, cancellations and payouts are created by database
  functions that check `is_admin()` and run atomically. Tutors cannot confirm their own lessons, parents can only
  confirm or dispute (never change hours), and invoiced lessons are locked.
- Audit log of changes to profiles, tutors, requests, payments, payment methods, settings, placements, invoices and payouts.

Run the database security tests (135 checks, embedded Postgres, no setup needed):

```bash
npm run test:db
```

## Setup

### 1. Supabase project
1. Create a project at https://supabase.com (choose a region close to Ethiopia, e.g. EU Frankfurt).
2. **Authentication → Sign In / Providers → Email:** turn **off** "Confirm email".
3. **Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up".
   (Accounts are created by the server with the service role; this blocks direct sign-ups through the API.)
4. Run the migrations, in order, in **SQL Editor** (or with the Supabase CLI: `supabase db push`):
   - `supabase/migrations/20261218000001_init.sql`: tables, RLS, triggers, views, storage buckets
   - `supabase/migrations/20261218000002_reference_data.sql`: grades, subjects, Addis Ababa sub-cities, default settings, FAQs
   - `supabase/migrations/20261218000003_billing.sql`: placements, lessons, invoices, payouts, billing functions and views
   - `supabase/migrations/20261218000004_engagement.sql`: progress reports, reviews, referrals, online checkouts
   - `supabase/migrations/20261218000005_api_grants.sql`: table privileges for the API roles. New Supabase projects no longer grant these automatically; RLS still decides which rows each role sees.
   - `supabase/migrations/20261219000006_schools_tutor_fees.sql`: school requests (schools ask the agency for teachers) and tutor fees (amounts a tutor pays the agency, e.g. after a school placement, paid by screenshot and verified by an admin).

   With the CLI, use the **Session pooler** connection string from *Project Settings → Database → Connect*. The direct `db.<ref>.supabase.co` host is IPv6-only:
   `npx supabase db push --db-url "postgresql://postgres.<ref>:<url-encoded-password>@aws-1-<region>.pooler.supabase.com:5432/postgres"`

   Then in **Authentication → Sign In / Providers**, turn **off** "Allow new users to sign up". Accounts are created by the server only.

### 2. Environment
```bash
cp .env.example .env.local   # then fill in the values from Supabase → Project Settings → API
npm install
```

### 3. First super administrator
```bash
npm run create-admin -- 0911234567 "Your Full Name" "a-strong-password"
```

### 4. Run
```bash
npm run dev        # http://localhost:3000
```
Log in at `/login` with the admin phone number, then follow the **Finish setting up** checklist:
office phone, WhatsApp, payment methods, and your first tutors.

### Optional demo data
```bash
npm run seed:demo             # 4 clearly labelled "Demo profile" tutors
npm run seed:demo -- --remove # delete them before launch
```
Never publish invented tutors, testimonials or reviews as real.

## Deploy to Vercel
1. Push the repository to GitHub and import it in Vercel (framework: Next.js, defaults are fine).
2. Add the variables from `.env.example` in **Settings → Environment Variables**; set `NEXT_PUBLIC_SITE_URL` to your domain.
   Mark `SUPABASE_SERVICE_ROLE_KEY` as **Sensitive**.
3. Deploy. Then add your custom domain in Vercel.
4. In Supabase → Authentication → URL Configuration, set the Site URL to your domain.
5. Optional online payments: add `CHAPA_SECRET_KEY` (and `CHAPA_WEBHOOK_SECRET`). In the Chapa dashboard, set the webhook URL to
   `https://<your-domain>/api/payments/chapa` with the same secret hash. Then add a payment method of type **Online** under *Admin → Payment methods*.
   Test with a `CHASECK_TEST-…` key first.

## Day-to-day workflow
1. A parent sends a request (web, phone or WhatsApp → *Admin → Requests → Phone / walk-in request*).
2. Admin calls → status **Contacted** → **Finding a tutor**.
3. Admin assigns a tutor (the list is ranked by subject, grade, area and gender fit) → **Tutor proposed**. The tutor is notified.
4. Parent confirms → **Confirmed** → **Payment pending** → admin verifies payment → **Tutoring active**.
   The tutor sees the family's contact details only once the request is active.
5. On the request, **Create placement**: choose the tutor, the fee and the commission. The request becomes active and the tutor and parent are notified.
6. The tutor logs each lesson. The parent confirms it (or you confirm after calling the family). Disputes show up as a badge in **Placements**.
7. At the end of the month, open the placement and **Generate invoice**. The parent is notified and pays through the website, or you record cash under the invoice.
8. Once the family's payment is verified, go to **Tutor payouts**, pay the tutor and record the payout. The tutor sees it under **Earnings**.
9. Follow-up notes go on the request timeline (public or internal). Complaints and replacement requests arrive in **Messages**.

## Useful commands
| Command | |
|---|---|
| `npm run dev` | development server |
| `npm run build` / `npm start` | production build / server |
| `npm run lint` · `npm run typecheck` | code checks |
| `npm run test:db` | RLS & business-rule tests |
