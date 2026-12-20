-- =====================================================================
-- Schools as clients + fees that tutors pay the agency
--
-- 1. A tutoring request can come from a school (client_type = 'school').
--    The agency acts as the school's recruiting agent: the school names
--    how many teachers it needs, for which subjects and grades, and may
--    pick teachers it liked from the public list.
-- 2. tutor_charges: amounts a tutor owes the agency (e.g. a school
--    placement fee). The tutor pays manually with a screenshot; an admin
--    verifies the payment, which marks the charge paid.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. School requests
-- ---------------------------------------------------------------------
alter table public.tutoring_requests
  add column if not exists client_type text not null default 'family',
  add column if not exists school_name text,
  add column if not exists contact_role text,
  add column if not exists teachers_needed int,
  add column if not exists engagement text,
  add column if not exists grade_ids int[] not null default '{}',
  add column if not exists preferred_tutor_ids uuid[] not null default '{}';

alter table public.tutoring_requests
  add constraint tutoring_requests_client_type_check check (client_type in ('family', 'school')),
  add constraint tutoring_requests_teachers_needed_check check (teachers_needed is null or teachers_needed between 1 and 100),
  add constraint tutoring_requests_engagement_check check (engagement is null or engagement in ('full_time', 'part_time', 'short_term', 'exam_prep')),
  add constraint tutoring_requests_school_name_check check (client_type <> 'school' or char_length(coalesce(school_name, '')) between 2 and 160);

create index if not exists tutoring_requests_client_type_idx on public.tutoring_requests (client_type, status, created_at desc);

create or replace function public.on_request_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_events (request_id, to_status, note, actor_id)
    values (new.id, new.status, 'Request received', auth.uid());
    if new.client_type = 'school' then
      perform public.notify_admins('New school request',
        new.reference || ' — ' || new.school_name || ': ' || coalesce(new.teachers_needed, 1) || ' teacher(s). Call ' || new.contact_name || ' (' || new.contact_phone || ')',
        '/admin/requests/' || new.id);
    else
      perform public.notify_admins('New tutoring request',
        new.reference || ' from ' || new.contact_name || ' (' || new.contact_phone || ')',
        '/admin/requests/' || new.id);
    end if;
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

-- ---------------------------------------------------------------------
-- 2. Fees tutors pay the agency
-- ---------------------------------------------------------------------
alter type public.payment_purpose add value if not exists 'tutor_fee';

create sequence if not exists public.tutor_charge_number_seq start 701;

create table if not exists public.tutor_charges (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('TF-' || nextval('public.tutor_charge_number_seq')),
  tutor_id uuid not null references public.tutors (id) on delete restrict,
  kind text not null default 'school_placement' check (kind in ('school_placement', 'family_placement', 'listing', 'other')),
  description text not null check (char_length(description) between 2 and 300),
  amount numeric(12, 2) not null check (amount > 0),
  paid_amount numeric(12, 2) not null default 0,
  status text not null default 'open' check (status in ('open', 'paid', 'cancelled')),
  request_id uuid references public.tutoring_requests (id) on delete set null,
  due_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tutor_charges_tutor_idx on public.tutor_charges (tutor_id, status, created_at desc);
create trigger tutor_charges_updated_at before update on public.tutor_charges for each row execute function public.set_updated_at();

alter table public.payments add column if not exists charge_id uuid references public.tutor_charges (id) on delete set null;
create index if not exists payments_charge_idx on public.payments (charge_id);

create or replace function public.charge_belongs_to_me(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tutor_charges where id = c and tutor_id = auth.uid() and status = 'open')
$$;
revoke execute on function public.charge_belongs_to_me(uuid) from public, anon;

-- Keep paid_amount / status in step with verified payments.
create or replace function public.sync_charge_payments()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  ids uuid[] := array_remove(array[
    case when tg_op <> 'INSERT' then old.charge_id end,
    case when tg_op <> 'DELETE' then new.charge_id end], null);
  i uuid;
  v_paid numeric;
begin
  foreach i in array ids loop
    select coalesce(sum(amount), 0) into v_paid from public.payments where charge_id = i and status = 'approved';
    update public.tutor_charges
       set paid_amount = v_paid,
           status = case when status = 'cancelled' then status
                         when v_paid >= amount then 'paid'
                         else 'open' end
     where id = i;
  end loop;
  return coalesce(new, old);
end $$;
create trigger payments_sync_charge after insert or update or delete on public.payments
  for each row execute function public.sync_charge_payments();

create or replace function public.on_tutor_charge_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify(new.tutor_id, 'Fee due ' || new.reference,
      new.description || ' — ' || new.amount || ' ETB. Pay it from your dashboard.', '/tutor/payments');
  elsif new.status = 'paid' and old.status <> 'paid' then
    perform public.notify(new.tutor_id, 'Fee ' || new.reference || ' paid', 'Thank you — your payment was verified.', '/tutor/payments');
  end if;
  return new;
end $$;
create trigger tutor_charges_notify after insert or update of status on public.tutor_charges
  for each row execute function public.on_tutor_charge_change();

alter table public.tutor_charges enable row level security;
create policy tutor_charges_admin on public.tutor_charges for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy tutor_charges_own on public.tutor_charges for select to authenticated using (tutor_id = auth.uid());

grant select, insert, update, delete on public.tutor_charges to authenticated;
grant all on public.tutor_charges to service_role;
grant usage, select on sequence public.tutor_charge_number_seq to authenticated, service_role;

-- A tutor may attach a payment only to their own open charge.
drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments for insert to authenticated
  with check (public.is_admin() or (payer_id = auth.uid() and status = 'pending' and reviewed_by is null
                                    and (invoice_id is null or public.invoice_belongs_to_me(invoice_id))
                                    and (charge_id is null or public.charge_belongs_to_me(charge_id))));

create trigger audit_tutor_charges after insert or update or delete on public.tutor_charges for each row execute function public.audit_trigger();
