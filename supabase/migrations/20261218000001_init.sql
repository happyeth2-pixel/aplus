-- =====================================================================
-- A Plus Tutors — initial schema
-- Roles: super_admin, admin, tutor, parent
-- Auth model: phone number + password. Supabase Auth needs an email, so the
-- app maps each phone to an internal address (see src/lib/phone.ts). Users
-- are created server-side with the service role; public sign-ups should be
-- DISABLED in the Supabase dashboard.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.user_role as enum ('super_admin', 'admin', 'tutor', 'parent');
create type public.account_status as enum ('active', 'suspended');
create type public.application_status as enum ('draft', 'pending', 'needs_correction', 'approved', 'rejected');
create type public.request_status as enum (
  'new',              -- submitted by parent / guest
  'contacted',        -- agency has called the parent
  'reviewing',        -- admin reviewing requirements
  'tutor_proposed',   -- suitable tutor selected and proposed
  'parent_confirmed', -- parent accepted the tutor
  'payment_pending',  -- payment arranged, awaiting verification
  'active',           -- tutoring has started
  'completed',
  'cancelled'
);
create type public.payment_status as enum ('pending', 'approved', 'rejected');
create type public.payment_purpose as enum ('tutor_registration', 'parent_registration', 'placement_fee', 'tuition', 'other');
create type public.document_type as enum ('national_id', 'kebele_id', 'passport', 'degree', 'diploma', 'transcript', 'student_id', 'certificate', 'police_clearance', 'other');
create type public.review_status as enum ('pending', 'approved', 'rejected');
create type public.gender as enum ('male', 'female');

-- ---------------------------------------------------------------------
-- Utility: updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'parent',
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null unique check (phone ~ '^\+251[79][0-9]{8}$'),
  phone_verified boolean not null default false,
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role helpers. SECURITY DEFINER so they can read profiles under RLS.
create or replace function public.current_user_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin', 'super_admin') from public.profiles
                   where id = auth.uid() and status = 'active'), false)
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from public.profiles
                   where id = auth.uid() and status = 'active'), false)
$$;

-- Non-admin users may only change their own name. Role, status, phone and
-- verification are admin-only. Only a super admin may grant or remove the
-- admin roles. auth.uid() is null for the service role / SQL editor.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if not public.is_admin() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.phone is distinct from old.phone
       or new.phone_verified is distinct from old.phone_verified then
      raise exception 'Not allowed to change protected profile fields';
    end if;
  end if;
  if new.role is distinct from old.role
     and (new.role in ('admin', 'super_admin') or old.role in ('admin', 'super_admin'))
     and not public.is_super_admin() then
    raise exception 'Only a super administrator can change administrator roles';
  end if;
  if old.role = 'super_admin' and new.id = auth.uid()
     and (new.role is distinct from old.role or new.status <> 'active') then
    raise exception 'You cannot demote or suspend your own super administrator account';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------
-- Settings (admin-configurable business rules & site content)
-- ---------------------------------------------------------------------
create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Catalog: subjects, grades, locations
-- ---------------------------------------------------------------------
create table public.subjects (
  id serial primary key,
  name text not null unique,
  name_am text,
  category text not null default 'general',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.grades (
  id serial primary key,
  name text not null unique,
  name_am text,
  level text not null default 'primary', -- kg, primary, middle, secondary, other
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.locations (
  id serial primary key,
  name text not null,
  city text not null default 'Addis Ababa',
  name_am text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (city, name)
);

-- ---------------------------------------------------------------------
-- Tutors
-- ---------------------------------------------------------------------
create table public.tutors (
  id uuid primary key references public.profiles (id) on delete cascade,
  slug text unique,
  first_name text not null default '',
  last_name text not null default '',
  gender public.gender,
  date_of_birth date,
  bio text,
  education_level text,          -- e.g. "BSc", "MSc", "University student (3rd year)"
  institution text,              -- university / college
  field_of_study text,
  graduation_year int check (graduation_year between 1960 and 2100),
  is_student boolean not null default false,
  years_experience int not null default 0 check (years_experience between 0 and 60),
  experience_summary text,
  teaching_methods text,
  languages text[] not null default '{}',
  availability text[] not null default '{}', -- slot codes, see src/lib/constants.ts
  hourly_rate numeric(10, 2) check (hourly_rate >= 0),
  photo_path text,               -- path in public bucket tutor-photos
  address_area text,             -- private: where the tutor lives
  guarantor_name text,           -- private
  guarantor_phone text,          -- private
  emergency_contact text,        -- private
  application_status public.application_status not null default 'draft',
  correction_notes text,         -- visible to the tutor
  rejection_reason text,         -- visible to the tutor
  is_verified boolean not null default false,
  is_published boolean not null default false,
  is_sample boolean not null default false, -- demo data, badge shown publicly
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tutors_public_idx on public.tutors (application_status, is_published);
create trigger tutors_updated_at before update on public.tutors
  for each row execute function public.set_updated_at();

create or replace function public.tutor_set_slug()
returns trigger language plpgsql as $$
begin
  if new.slug is null and coalesce(new.first_name, '') <> '' then
    new.slug := trim(both '-' from regexp_replace(lower(new.first_name), '[^a-z0-9]+', '-', 'g'))
                || '-' || substr(replace(new.id::text, '-', ''), 1, 6);
    if new.slug like '-%' then
      new.slug := 'tutor' || new.slug;
    end if;
  end if;
  return new;
end $$;
create trigger tutors_slug before insert or update of first_name on public.tutors
  for each row execute function public.tutor_set_slug();

-- Tutors cannot approve, verify or publish themselves. They can move their own
-- application from draft / needs_correction to pending (submit).
create or replace function public.guard_tutor_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    if new.application_status = 'pending' and old.application_status is distinct from 'pending' then
      new.submitted_at := now();
    end if;
    if new.application_status in ('approved', 'rejected', 'needs_correction')
       and new.application_status is distinct from old.application_status then
      new.reviewed_at := now();
      new.reviewed_by := auth.uid();
    end if;
    return new;
  end if;

  if old.application_status in ('pending', 'rejected') then
    raise exception 'Your application is locked while it is reviewed. Please contact the agency.';
  end if;

  if new.is_verified is distinct from old.is_verified
     or new.is_published is distinct from old.is_published
     or new.is_sample is distinct from old.is_sample
     or new.slug is distinct from old.slug
     or new.correction_notes is distinct from old.correction_notes
     or new.rejection_reason is distinct from old.rejection_reason
     or new.reviewed_at is distinct from old.reviewed_at
     or new.reviewed_by is distinct from old.reviewed_by
     or new.submitted_at is distinct from old.submitted_at then
    raise exception 'Not allowed to change protected tutor fields';
  end if;

  if new.application_status is distinct from old.application_status then
    if new.application_status = 'pending' and old.application_status in ('draft', 'needs_correction') then
      new.submitted_at := now();
    else
      raise exception 'Not allowed to change application status';
    end if;
  end if;
  return new;
end $$;
create trigger tutors_guard before update on public.tutors
  for each row execute function public.guard_tutor_update();

create table public.tutor_subjects (
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  subject_id int not null references public.subjects (id) on delete cascade,
  primary key (tutor_id, subject_id)
);
create table public.tutor_grades (
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  grade_id int not null references public.grades (id) on delete cascade,
  primary key (tutor_id, grade_id)
);
create table public.tutor_locations (
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  location_id int not null references public.locations (id) on delete cascade,
  primary key (tutor_id, location_id)
);

create table public.tutor_documents (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  doc_type public.document_type not null,
  title text,
  file_path text not null,       -- path in PRIVATE bucket tutor-documents
  status public.review_status not null default 'pending',
  admin_comment text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null
);
create index tutor_documents_tutor_idx on public.tutor_documents (tutor_id);

-- ---------------------------------------------------------------------
-- Parents, children, favorites
-- ---------------------------------------------------------------------
create table public.parents (
  id uuid primary key references public.profiles (id) on delete cascade,
  location_id int references public.locations (id) on delete set null,
  address_detail text,
  whatsapp_phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger parents_updated_at before update on public.parents
  for each row execute function public.set_updated_at();

create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  grade_id int references public.grades (id) on delete set null,
  school text,
  gender public.gender,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index children_parent_idx on public.children (parent_id);
create trigger children_updated_at before update on public.children
  for each row execute function public.set_updated_at();

create table public.favorites (
  parent_id uuid not null references public.parents (id) on delete cascade,
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, tutor_id)
);

-- ---------------------------------------------------------------------
-- Tutoring requests (guest or logged-in parent)
-- ---------------------------------------------------------------------
create sequence public.request_number_seq start 1001;

create table public.tutoring_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('REQ-' || nextval('public.request_number_seq')),
  parent_id uuid references public.parents (id) on delete set null,
  child_id uuid references public.children (id) on delete set null,
  contact_name text not null,
  contact_phone text not null check (contact_phone ~ '^\+251[79][0-9]{8}$'),
  location_id int references public.locations (id) on delete set null,
  area_detail text,
  grade_id int references public.grades (id) on delete set null,
  subject_ids int[] not null default '{}',
  student_name text,
  preferred_tutor_id uuid references public.tutors (id) on delete set null,
  gender_preference public.gender,
  sessions_per_week int check (sessions_per_week between 1 and 7),
  preferred_times text[] not null default '{}',
  budget_note text,
  wants_trial boolean not null default false,
  notes text,
  status public.request_status not null default 'new',
  assigned_tutor_id uuid references public.tutors (id) on delete set null,
  status_note text,              -- shown to the parent with the latest status
  source text not null default 'web', -- web, phone, whatsapp, walk_in, admin
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tutoring_requests_status_idx on public.tutoring_requests (status, created_at desc);
create index tutoring_requests_parent_idx on public.tutoring_requests (parent_id);
create index tutoring_requests_phone_idx on public.tutoring_requests (contact_phone);
create index tutoring_requests_tutor_idx on public.tutoring_requests (assigned_tutor_id);
create trigger tutoring_requests_updated_at before update on public.tutoring_requests
  for each row execute function public.set_updated_at();

-- Parents may only cancel their own early-stage requests.
create or replace function public.guard_request_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.status = 'cancelled' and old.status in ('new', 'contacted', 'reviewing')
     and (to_jsonb(new) - 'status' - 'updated_at') = (to_jsonb(old) - 'status' - 'updated_at') then
    return new;
  end if;
  raise exception 'Not allowed to change this request';
end $$;
create trigger tutoring_requests_guard before update on public.tutoring_requests
  for each row execute function public.guard_request_update();

create table public.request_events (
  id bigserial primary key,
  request_id uuid not null references public.tutoring_requests (id) on delete cascade,
  from_status public.request_status,
  to_status public.request_status,
  note text,
  is_public boolean not null default true,  -- visible to the parent
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index request_events_request_idx on public.request_events (request_id, created_at);

-- ---------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------
create table public.payment_methods (
  id serial primary key,
  name text not null,                         -- e.g. "Commercial Bank of Ethiopia", "telebirr", "Cash at office"
  kind text not null default 'manual' check (kind in ('manual', 'online')),
  account_name text,
  account_number text,
  instructions text,
  is_active boolean not null default true,
  requires_reference boolean not null default true,
  requires_proof boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create sequence public.payment_number_seq start 5001;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('PAY-' || nextval('public.payment_number_seq')),
  payer_id uuid references public.profiles (id) on delete set null,
  purpose public.payment_purpose not null,
  request_id uuid references public.tutoring_requests (id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'ETB',
  method_id int references public.payment_methods (id) on delete set null,
  transaction_ref text,
  proof_path text,               -- path in PRIVATE bucket payment-proofs
  payer_note text,
  status public.payment_status not null default 'pending',
  admin_note text,               -- shown to payer (e.g. rejection reason)
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_payer_idx on public.payments (payer_id, created_at desc);
create index payments_status_idx on public.payments (status, created_at desc);
create unique index payments_txref_unique on public.payments (method_id, lower(transaction_ref))
  where transaction_ref is not null and status <> 'rejected';
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

create or replace function public.guard_payment_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status <> 'pending' then
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
  end if;
  return new;
end $$;
create trigger payments_guard before update on public.payments
  for each row execute function public.guard_payment_update();

-- ---------------------------------------------------------------------
-- Content: reviews, testimonials, FAQs, contact messages
-- ---------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  parent_id uuid references public.parents (id) on delete set null,
  request_id uuid references public.tutoring_requests (id) on delete set null,
  rating int not null check (rating between 1 and 5),
  comment text,
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index reviews_tutor_idx on public.reviews (tutor_id, status);

create table public.testimonials (
  id serial primary key,
  author_name text not null,
  author_role text,              -- e.g. "Parent, Bole"
  body text not null,
  rating int check (rating between 1 and 5),
  is_published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.faqs (
  id serial primary key,
  question text not null,
  answer text not null,
  category text not null default 'general',
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  subject text,
  message text not null,
  kind text not null default 'general' check (kind in ('general', 'complaint', 'replacement', 'refund', 'partnership')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  user_id uuid references public.profiles (id) on delete set null,
  handled_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Internal admin notes, notifications, audit log
-- ---------------------------------------------------------------------
create table public.admin_notes (
  id bigserial primary key,
  entity text not null,          -- 'tutor', 'request', 'parent', 'payment'
  entity_id uuid not null,
  note text not null,
  author_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index admin_notes_entity_idx on public.admin_notes (entity, entity_id, created_at desc);

create table public.notifications (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.audit_logs (
  id bigserial primary key,
  actor_id uuid,
  action text not null,          -- INSERT / UPDATE / DELETE
  entity text not null,
  entity_id text,
  changes jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

create or replace function public.audit_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  diff jsonb;
  rec_id text;
begin
  if tg_op = 'DELETE' then
    diff := to_jsonb(old);
    rec_id := to_jsonb(old) ->> (case when tg_table_name = 'settings' then 'key' else 'id' end);
  elsif tg_op = 'INSERT' then
    diff := to_jsonb(new);
    rec_id := to_jsonb(new) ->> (case when tg_table_name = 'settings' then 'key' else 'id' end);
  else
    select jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value))
      into diff
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o on o.key = n.key
     where n.value is distinct from o.value and n.key <> 'updated_at';
    if diff is null then
      return new;
    end if;
    rec_id := to_jsonb(new) ->> (case when tg_table_name = 'settings' then 'key' else 'id' end);
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, changes)
  values (auth.uid(), tg_op, tg_table_name, rec_id, diff);
  return coalesce(new, old);
end $$;

create trigger audit_profiles after insert or update or delete on public.profiles for each row execute function public.audit_trigger();
create trigger audit_tutors after update or delete on public.tutors for each row execute function public.audit_trigger();
create trigger audit_requests after insert or update or delete on public.tutoring_requests for each row execute function public.audit_trigger();
create trigger audit_payments after insert or update or delete on public.payments for each row execute function public.audit_trigger();
create trigger audit_payment_methods after insert or update or delete on public.payment_methods for each row execute function public.audit_trigger();
create trigger audit_settings after insert or update or delete on public.settings for each row execute function public.audit_trigger();
create trigger audit_documents after update or delete on public.tutor_documents for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------
-- Notification triggers
-- ---------------------------------------------------------------------
create or replace function public.notify(p_user uuid, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, link) values (p_user, p_title, p_body, p_link)
$$;

create or replace function public.notify_admins(p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, link)
  select id, p_title, p_body, p_link from public.profiles
   where role in ('admin', 'super_admin') and status = 'active'
$$;

create or replace function public.on_tutor_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.application_status is not distinct from old.application_status then
    return new;
  end if;
  case new.application_status
    when 'pending' then
      perform public.notify(new.id, 'Application submitted',
        'Your application is now waiting for review. We will contact you by phone.', '/tutor');
      perform public.notify_admins('New tutor application',
        coalesce(new.first_name || ' ' || new.last_name, 'A tutor') || ' submitted an application.',
        '/admin/applications/' || new.id);
    when 'approved' then
      perform public.notify(new.id, 'Application approved',
        'Congratulations! Your profile has been approved.', '/tutor');
    when 'rejected' then
      perform public.notify(new.id, 'Application not approved',
        coalesce(new.rejection_reason, 'Please contact the agency for details.'), '/tutor');
    when 'needs_correction' then
      perform public.notify(new.id, 'Corrections requested',
        coalesce(new.correction_notes, 'Please review your application.'), '/tutor/application');
    else
      null;
  end case;
  return new;
end $$;
create trigger tutors_notify after update of application_status on public.tutors
  for each row execute function public.on_tutor_status_change();

create or replace function public.on_request_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_events (request_id, to_status, note, actor_id)
    values (new.id, new.status, 'Request received', auth.uid());
    perform public.notify_admins('New tutoring request',
      new.reference || ' from ' || new.contact_name || ' (' || new.contact_phone || ')',
      '/admin/requests/' || new.id);
    if new.parent_id is not null then
      perform public.notify(new.parent_id, 'Request received',
        'We received request ' || new.reference || '. Our team will call you soon.',
        '/parent/requests/' || new.id);
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.request_events (request_id, from_status, to_status, note, actor_id)
    values (new.id, old.status, new.status, new.status_note, auth.uid());
    if new.parent_id is not null then
      perform public.notify(new.parent_id, 'Request ' || new.reference || ' updated',
        'Status: ' || replace(new.status::text, '_', ' ') || coalesce(' — ' || new.status_note, ''),
        '/parent/requests/' || new.id);
    end if;
    if new.status = 'cancelled' and public.current_user_role() = 'parent' then
      perform public.notify_admins('Request cancelled by parent', new.reference, '/admin/requests/' || new.id);
    end if;
  end if;

  if new.assigned_tutor_id is distinct from old.assigned_tutor_id and new.assigned_tutor_id is not null then
    perform public.notify(new.assigned_tutor_id, 'New tutoring assignment',
      'You have been proposed for request ' || new.reference || '. The agency will call you with details.',
      '/tutor/assignments');
  end if;
  return new;
end $$;
create trigger tutoring_requests_notify after insert or update on public.tutoring_requests
  for each row execute function public.on_request_change();

create or replace function public.on_payment_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_admins('Payment awaiting verification',
      new.reference || ' — ' || new.amount || ' ' || new.currency, '/admin/payments/' || new.id);
    return new;
  end if;
  if new.status is distinct from old.status and new.payer_id is not null then
    if new.status = 'approved' then
      perform public.notify(new.payer_id, 'Payment confirmed',
        'Payment ' || new.reference || ' (' || new.amount || ' ' || new.currency || ') was verified.',
        '/receipt/' || new.id);
    elsif new.status = 'rejected' then
      perform public.notify(new.payer_id, 'Payment could not be verified',
        coalesce(new.admin_note, 'Please contact the agency.'), '/account/payments');
    end if;
  end if;
  return new;
end $$;
create trigger payments_notify after insert or update on public.payments
  for each row execute function public.on_payment_change();

-- When an admin marks a parent's phone as verified, attach guest requests
-- made from that number. (Phones are not verified at sign-up, so requests are
-- NOT linked automatically — that would let anyone read them.)
create or replace function public.on_phone_verified()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.phone_verified and not old.phone_verified and new.role = 'parent' then
    update public.tutoring_requests set parent_id = new.id
     where contact_phone = new.phone and parent_id is null;
  end if;
  return new;
end $$;
create trigger profiles_phone_verified after update of phone_verified on public.profiles
  for each row execute function public.on_phone_verified();

-- ---------------------------------------------------------------------
-- New auth user → profile (+ parent / tutor row)
-- Role from metadata is whitelisted: only 'tutor' or 'parent'.
-- Admins are promoted afterwards (scripts/create-admin.mjs or by a super admin).
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role public.user_role := case when meta ->> 'role' = 'tutor' then 'tutor'::public.user_role
                                  else 'parent'::public.user_role end;
  v_name text := coalesce(nullif(trim(meta ->> 'full_name'), ''), 'User');
begin
  insert into public.profiles (id, role, full_name, phone)
  values (new.id, v_role, v_name, meta ->> 'phone');

  if v_role = 'tutor' then
    insert into public.tutors (id, first_name, last_name)
    values (new.id,
            split_part(v_name, ' ', 1),
            nullif(trim(substr(v_name, length(split_part(v_name, ' ', 1)) + 1)), ''));
  else
    insert into public.parents (id) values (new.id);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Public views (safe projections — no phones, no last names, no documents)
-- These run with the view owner's rights on purpose, so the base tables can
-- stay closed to the public.
-- ---------------------------------------------------------------------
create or replace view public.public_tutors as
select
  t.id,
  t.slug,
  t.first_name,
  t.first_name || case when coalesce(t.last_name, '') <> '' then ' ' || upper(left(t.last_name, 1)) || '.' else '' end as display_name,
  t.gender,
  t.bio,
  t.education_level,
  t.institution,
  t.field_of_study,
  t.graduation_year,
  t.is_student,
  t.years_experience,
  t.experience_summary,
  t.teaching_methods,
  t.languages,
  t.availability,
  t.hourly_rate,
  t.photo_path,
  t.is_verified,
  t.is_sample,
  t.created_at,
  coalesce((select array_agg(s.id order by s.sort_order) from public.tutor_subjects ts join public.subjects s on s.id = ts.subject_id where ts.tutor_id = t.id and s.is_active), '{}') as subject_ids,
  coalesce((select array_agg(s.name order by s.sort_order) from public.tutor_subjects ts join public.subjects s on s.id = ts.subject_id where ts.tutor_id = t.id and s.is_active), '{}') as subject_names,
  coalesce((select array_agg(g.id order by g.sort_order) from public.tutor_grades tg join public.grades g on g.id = tg.grade_id where tg.tutor_id = t.id and g.is_active), '{}') as grade_ids,
  coalesce((select array_agg(g.name order by g.sort_order) from public.tutor_grades tg join public.grades g on g.id = tg.grade_id where tg.tutor_id = t.id and g.is_active), '{}') as grade_names,
  coalesce((select array_agg(l.id order by l.sort_order) from public.tutor_locations tl join public.locations l on l.id = tl.location_id where tl.tutor_id = t.id and l.is_active), '{}') as location_ids,
  coalesce((select array_agg(l.name order by l.sort_order) from public.tutor_locations tl join public.locations l on l.id = tl.location_id where tl.tutor_id = t.id and l.is_active), '{}') as location_names,
  (select round(avg(r.rating)::numeric, 1) from public.reviews r where r.tutor_id = t.id and r.status = 'approved') as rating,
  (select count(*) from public.reviews r where r.tutor_id = t.id and r.status = 'approved')::int as review_count
from public.tutors t
join public.profiles p on p.id = t.id
where t.application_status = 'approved'
  and t.is_published
  and p.status = 'active';

create or replace view public.public_reviews as
select r.id, r.tutor_id, r.rating, r.comment, r.created_at,
       coalesce(split_part(p.full_name, ' ', 1), 'Parent') as parent_first_name
from public.reviews r
left join public.profiles p on p.id = r.parent_id
where r.status = 'approved';

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.subjects enable row level security;
alter table public.grades enable row level security;
alter table public.locations enable row level security;
alter table public.tutors enable row level security;
alter table public.tutor_subjects enable row level security;
alter table public.tutor_grades enable row level security;
alter table public.tutor_locations enable row level security;
alter table public.tutor_documents enable row level security;
alter table public.parents enable row level security;
alter table public.children enable row level security;
alter table public.favorites enable row level security;
alter table public.tutoring_requests enable row level security;
alter table public.request_events enable row level security;
alter table public.payment_methods enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.testimonials enable row level security;
alter table public.faqs enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_notes enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- settings
create policy settings_public_read on public.settings for select to anon, authenticated
  using (is_public or public.is_admin());
create policy settings_admin_write on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- catalog
create policy subjects_read on public.subjects for select to anon, authenticated using (is_active or public.is_admin());
create policy subjects_admin on public.subjects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy grades_read on public.grades for select to anon, authenticated using (is_active or public.is_admin());
create policy grades_admin on public.grades for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy locations_read on public.locations for select to anon, authenticated using (is_active or public.is_admin());
create policy locations_admin on public.locations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- tutors: own row or admin. The public reads public_tutors instead.
create policy tutors_select on public.tutors for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy tutors_update on public.tutors for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy tutors_admin_insert on public.tutors for insert to authenticated with check (public.is_admin());
create policy tutors_admin_delete on public.tutors for delete to authenticated using (public.is_admin());

-- tutor join tables
create policy tutor_subjects_rw on public.tutor_subjects for all to authenticated
  using (tutor_id = auth.uid() or public.is_admin()) with check (tutor_id = auth.uid() or public.is_admin());
create policy tutor_grades_rw on public.tutor_grades for all to authenticated
  using (tutor_id = auth.uid() or public.is_admin()) with check (tutor_id = auth.uid() or public.is_admin());
create policy tutor_locations_rw on public.tutor_locations for all to authenticated
  using (tutor_id = auth.uid() or public.is_admin()) with check (tutor_id = auth.uid() or public.is_admin());

-- tutor documents: owner can add / view / remove while not approved; admin all
create policy tutor_documents_select on public.tutor_documents for select to authenticated
  using (tutor_id = auth.uid() or public.is_admin());
create policy tutor_documents_insert on public.tutor_documents for insert to authenticated
  with check ((tutor_id = auth.uid() and status = 'pending') or public.is_admin());
create policy tutor_documents_delete on public.tutor_documents for delete to authenticated
  using ((tutor_id = auth.uid() and status <> 'approved') or public.is_admin());
create policy tutor_documents_admin_update on public.tutor_documents for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- parents
create policy parents_select on public.parents for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy parents_update on public.parents for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy parents_admin_insert on public.parents for insert to authenticated with check (public.is_admin());

-- children
create policy children_rw on public.children for all to authenticated
  using (parent_id = auth.uid() or public.is_admin()) with check (parent_id = auth.uid() or public.is_admin());

-- favorites
create policy favorites_rw on public.favorites for all to authenticated
  using (parent_id = auth.uid() or public.is_admin()) with check (parent_id = auth.uid() or public.is_admin());

-- tutoring requests: parent sees own; assigned tutor sees theirs (via view below); admin all.
-- Guest requests are inserted by the server with the service role.
create policy requests_select on public.tutoring_requests for select to authenticated
  using (parent_id = auth.uid() or public.is_admin());
create policy requests_insert on public.tutoring_requests for insert to authenticated
  with check ((parent_id = auth.uid() and status = 'new' and assigned_tutor_id is null) or public.is_admin());
create policy requests_update on public.tutoring_requests for update to authenticated
  using (parent_id = auth.uid() or public.is_admin()) with check (parent_id = auth.uid() or public.is_admin());
create policy requests_admin_delete on public.tutoring_requests for delete to authenticated using (public.is_admin());

-- Tutors see a limited projection of requests assigned to them (no phone until active).
create or replace view public.tutor_assignments as
select r.id, r.reference, r.status, r.grade_id, g.name as grade_name, r.subject_ids,
       l.name as location_name, r.area_detail, r.sessions_per_week, r.preferred_times,
       r.student_name, r.created_at, r.updated_at,
       case when r.status in ('active', 'completed') then r.contact_name end as contact_name,
       case when r.status in ('active', 'completed') then r.contact_phone end as contact_phone
from public.tutoring_requests r
left join public.grades g on g.id = r.grade_id
left join public.locations l on l.id = r.location_id
where r.assigned_tutor_id = auth.uid();

create policy request_events_select on public.request_events for select to authenticated
  using (public.is_admin() or (is_public and exists (
    select 1 from public.tutoring_requests r where r.id = request_id and r.parent_id = auth.uid())));
create policy request_events_admin on public.request_events for insert to authenticated with check (public.is_admin());

-- payment methods
create policy payment_methods_read on public.payment_methods for select to anon, authenticated
  using (is_active or public.is_admin());
create policy payment_methods_admin on public.payment_methods for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- payments: payer reads own and creates pending; only admins update
create policy payments_select on public.payments for select to authenticated
  using (payer_id = auth.uid() or public.is_admin());
create policy payments_insert on public.payments for insert to authenticated
  with check ((payer_id = auth.uid() and status = 'pending' and reviewed_by is null) or public.is_admin());
create policy payments_admin_update on public.payments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy payments_admin_delete on public.payments for delete to authenticated using (public.is_super_admin());

-- reviews (public reads public_reviews)
create policy reviews_select on public.reviews for select to authenticated
  using (parent_id = auth.uid() or public.is_admin());
create policy reviews_admin on public.reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- testimonials & faqs
create policy testimonials_read on public.testimonials for select to anon, authenticated using (is_published or public.is_admin());
create policy testimonials_admin on public.testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy faqs_read on public.faqs for select to anon, authenticated using (is_published or public.is_admin());
create policy faqs_admin on public.faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- contact messages: inserted by server (service role); users can read their own
create policy contact_select on public.contact_messages for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy contact_admin on public.contact_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- admin notes
create policy admin_notes_admin on public.admin_notes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- notifications
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- audit log: admins read only
create policy audit_read on public.audit_logs for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------
revoke all on public.public_tutors, public.public_reviews, public.tutor_assignments from anon, authenticated;
grant select on public.public_tutors, public.public_reviews to anon, authenticated;
grant select on public.tutor_assignments to authenticated;

revoke execute on function public.notify(uuid, text, text, text) from public, anon, authenticated;
revoke execute on function public.notify_admins(text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Storage buckets & policies
--   tutor-photos     public  (only approved profiles link to them)
--   tutor-documents  PRIVATE (IDs, degrees — admins + owner only)
--   payment-proofs   PRIVATE (receipts — admins + payer only)
-- Files are stored under "<user id>/<file name>".
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('tutor-photos', 'tutor-photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('tutor-documents', 'tutor-documents', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "photos owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'tutor-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "photos owner update" on storage.objects for update to authenticated
  using (bucket_id = 'tutor-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "photos owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'tutor-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "documents owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'tutor-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "documents owner or admin read" on storage.objects for select to authenticated
  using (bucket_id = 'tutor-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "documents owner or admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'tutor-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "proofs owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "proofs owner or admin read" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
