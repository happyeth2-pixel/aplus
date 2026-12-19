-- =====================================================================
-- Phase 2 — placements, lessons, monthly invoices, commission, payouts
--
-- Money tables (placements, invoices) are admin-only. Parents and tutors
-- read restricted views:
--   parent_placements / parent_invoices — no commission, no tutor share
--   tutor_placements  / tutor_earnings  — only the tutor's own share
-- =====================================================================

create type public.placement_status as enum ('trial', 'active', 'paused', 'ended');
create type public.lesson_status as enum ('logged', 'confirmed', 'disputed');
create type public.invoice_status as enum ('issued', 'paid', 'cancelled');
create type public.rate_type as enum ('hourly', 'monthly');

create sequence public.placement_number_seq start 101;
create sequence public.invoice_number_seq start 2001;
create sequence public.payout_number_seq start 301;

-- ---------------------------------------------------------------------
-- Placements
-- ---------------------------------------------------------------------
create table public.placements (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('PLC-' || nextval('public.placement_number_seq')),
  request_id uuid references public.tutoring_requests (id) on delete set null,
  parent_id uuid references public.parents (id) on delete set null,
  tutor_id uuid not null references public.tutors (id) on delete restrict,
  student_name text,
  subject_ids int[] not null default '{}',
  rate_type public.rate_type not null default 'hourly',
  parent_rate numeric(12, 2) not null check (parent_rate >= 0),   -- per hour, or per month
  commission_type text not null default 'percent' check (commission_type in ('percent', 'fixed')),
  commission_value numeric(12, 2) not null default 0 check (commission_value >= 0),
  trial_free boolean not null default true,
  schedule_note text,
  start_date date not null default current_date,
  end_date date,
  status public.placement_status not null default 'trial',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (commission_type <> 'percent' or commission_value <= 100)
);
create index placements_tutor_idx on public.placements (tutor_id);
create index placements_parent_idx on public.placements (parent_id);
create unique index placements_request_unique on public.placements (request_id) where request_id is not null and status <> 'ended';
create trigger placements_updated_at before update on public.placements for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Tutor payouts (before invoices, which reference them)
-- ---------------------------------------------------------------------
create table public.tutor_payouts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('PO-' || nextval('public.payout_number_seq')),
  tutor_id uuid not null references public.tutors (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null check (method in ('cash', 'bank_transfer', 'mobile_money')),
  transaction_ref text,
  note text,
  paid_at date not null default current_date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index tutor_payouts_tutor_idx on public.tutor_payouts (tutor_id, paid_at desc);

-- ---------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('INV-' || nextval('public.invoice_number_seq')),
  placement_id uuid not null references public.placements (id) on delete restrict,
  parent_id uuid references public.parents (id) on delete set null,
  tutor_id uuid not null references public.tutors (id) on delete restrict,
  kind text not null default 'tuition' check (kind in ('tuition', 'placement_fee')),
  period_start date,
  period_end date,
  hours numeric(7, 2) not null default 0,
  rate numeric(12, 2),
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  adjustment numeric(12, 2) not null default 0,       -- negative = discount
  total numeric(12, 2) not null check (total >= 0),
  commission_amount numeric(12, 2) not null default 0 check (commission_amount >= 0),
  tutor_amount numeric(12, 2) not null default 0 check (tutor_amount >= 0),
  paid_amount numeric(12, 2) not null default 0,
  status public.invoice_status not null default 'issued',
  note text,                                          -- shown to the parent
  due_date date,
  payout_id uuid references public.tutor_payouts (id) on delete set null,
  issued_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (commission_amount + tutor_amount = total)
);
create index invoices_placement_idx on public.invoices (placement_id);
create index invoices_parent_idx on public.invoices (parent_id, created_at desc);
create index invoices_tutor_idx on public.invoices (tutor_id, status);
create unique index invoices_period_unique on public.invoices (placement_id, kind, period_start)
  where status <> 'cancelled' and period_start is not null;
create trigger invoices_updated_at before update on public.invoices for each row execute function public.set_updated_at();

alter table public.payments add column invoice_id uuid references public.invoices (id) on delete set null;
create index payments_invoice_idx on public.payments (invoice_id);

-- ---------------------------------------------------------------------
-- Lessons (session log)
-- ---------------------------------------------------------------------
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements (id) on delete cascade,
  tutor_id uuid not null references public.tutors (id) on delete restrict,
  lesson_date date not null,
  hours numeric(4, 2) not null check (hours > 0 and hours <= 8),
  is_trial boolean not null default false,
  topic text,
  notes text,
  status public.lesson_status not null default 'logged',
  parent_comment text,
  invoice_id uuid references public.invoices (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lessons_placement_idx on public.lessons (placement_id, lesson_date desc);
create trigger lessons_updated_at before update on public.lessons for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Helpers (SECURITY DEFINER so policies can look across RLS)
-- ---------------------------------------------------------------------
create or replace function public.is_placement_tutor(p uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.placements where id = p and tutor_id = auth.uid())
$$;

create or replace function public.is_placement_parent(p uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.placements where id = p and parent_id = auth.uid())
$$;

create or replace function public.placement_open_for_tutor(p uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.placements where id = p and tutor_id = auth.uid() and status in ('trial', 'active'))
$$;

create or replace function public.invoice_belongs_to_me(i uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.invoices where id = i and parent_id = auth.uid() and status = 'issued')
$$;

-- ---------------------------------------------------------------------
-- Lesson guard: what tutors and parents may change
-- ---------------------------------------------------------------------
create or replace function public.guard_lesson_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if old.invoice_id is not null or new.invoice_id is distinct from old.invoice_id then
    raise exception 'This lesson is already invoiced and cannot be changed';
  end if;
  if new.placement_id is distinct from old.placement_id or new.tutor_id is distinct from old.tutor_id then
    raise exception 'Not allowed';
  end if;

  if old.tutor_id = auth.uid() then
    if old.status <> 'logged' then
      raise exception 'Confirmed or disputed lessons cannot be edited. Contact the agency.';
    end if;
    if new.status is distinct from old.status or new.parent_comment is distinct from old.parent_comment then
      raise exception 'Only the parent can confirm a lesson';
    end if;
    return new;
  end if;

  if public.is_placement_parent(old.placement_id) then
    if (to_jsonb(new) - 'status' - 'parent_comment' - 'updated_at') <> (to_jsonb(old) - 'status' - 'parent_comment' - 'updated_at') then
      raise exception 'Parents can only confirm or dispute lessons';
    end if;
    if new.status = 'logged' then
      raise exception 'Not allowed';
    end if;
    return new;
  end if;

  raise exception 'Not allowed';
end $$;
create trigger lessons_guard before update on public.lessons for each row execute function public.guard_lesson_update();

-- ---------------------------------------------------------------------
-- Invoice generation (admin only, atomic)
-- ---------------------------------------------------------------------
create or replace function public.split_commission(p_total numeric, p_type text, p_value numeric)
returns numeric language sql immutable as $$
  select case when p_type = 'percent' then round(p_total * p_value / 100, 2)
              else least(p_value, p_total) end
$$;

create or replace function public.generate_invoice(p_placement uuid, p_month date, p_adjustment numeric default 0, p_note text default null, p_due date default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  pl public.placements%rowtype;
  v_start date := date_trunc('month', p_month)::date;
  v_end date := (date_trunc('month', p_month) + interval '1 month - 1 day')::date;
  v_hours numeric := 0;
  v_subtotal numeric;
  v_total numeric;
  v_commission numeric;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can issue invoices';
  end if;
  select * into pl from public.placements where id = p_placement for update;
  if not found then
    raise exception 'Placement not found';
  end if;
  if exists (select 1 from public.invoices where placement_id = p_placement and kind = 'tuition'
             and period_start = v_start and status <> 'cancelled') then
    raise exception 'An invoice for this month already exists';
  end if;

  if pl.rate_type = 'hourly' then
    select coalesce(sum(hours), 0) into v_hours
      from public.lessons
     where placement_id = p_placement and lesson_date between v_start and v_end
       and status = 'confirmed' and invoice_id is null
       and not (is_trial and pl.trial_free);
    if v_hours = 0 then
      raise exception 'No confirmed, unbilled lessons in this month';
    end if;
    v_subtotal := round(v_hours * pl.parent_rate, 2);
  else
    v_subtotal := pl.parent_rate;
    select coalesce(sum(hours), 0) into v_hours
      from public.lessons
     where placement_id = p_placement and lesson_date between v_start and v_end
       and status = 'confirmed' and invoice_id is null;
  end if;

  v_total := greatest(v_subtotal + coalesce(p_adjustment, 0), 0);
  v_commission := public.split_commission(v_total, pl.commission_type, pl.commission_value);

  insert into public.invoices (placement_id, parent_id, tutor_id, kind, period_start, period_end, hours, rate,
                               subtotal, adjustment, total, commission_amount, tutor_amount, note, due_date, issued_by)
  values (p_placement, pl.parent_id, pl.tutor_id, 'tuition', v_start, v_end, v_hours, pl.parent_rate,
          v_subtotal, coalesce(p_adjustment, 0), v_total, v_commission, v_total - v_commission, p_note,
          coalesce(p_due, current_date + 7), auth.uid())
  returning id into v_id;

  update public.lessons set invoice_id = v_id
   where placement_id = p_placement and lesson_date between v_start and v_end
     and status = 'confirmed' and invoice_id is null;

  if v_total = 0 then
    update public.invoices set status = 'paid' where id = v_id;
  end if;
  return v_id;
end $$;

create or replace function public.issue_placement_fee(p_placement uuid, p_amount numeric, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  pl public.placements%rowtype;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can issue invoices';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter a positive amount';
  end if;
  select * into pl from public.placements where id = p_placement;
  if not found then
    raise exception 'Placement not found';
  end if;
  insert into public.invoices (placement_id, parent_id, tutor_id, kind, subtotal, total, commission_amount, tutor_amount, note, due_date, issued_by)
  values (p_placement, pl.parent_id, pl.tutor_id, 'placement_fee', p_amount, p_amount, p_amount, 0, p_note, current_date + 7, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- Cancelling releases the lessons so they can be billed again.
create or replace function public.cancel_invoice(p_invoice uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  inv public.invoices%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can cancel invoices';
  end if;
  select * into inv from public.invoices where id = p_invoice for update;
  if not found then
    raise exception 'Invoice not found';
  end if;
  if inv.paid_amount > 0 or exists (select 1 from public.payments where invoice_id = p_invoice and status = 'pending') then
    raise exception 'This invoice has payments. Reject or move them first.';
  end if;
  if inv.payout_id is not null then
    raise exception 'This invoice was already paid out to the tutor';
  end if;
  update public.invoices set status = 'cancelled' where id = p_invoice;
  update public.lessons set invoice_id = null where invoice_id = p_invoice;
end $$;

-- ---------------------------------------------------------------------
-- Payouts (admin only, atomic): pays out selected paid invoices
-- ---------------------------------------------------------------------
create or replace function public.create_payout(p_tutor uuid, p_invoices uuid[], p_method text, p_ref text default null, p_note text default null, p_paid_at date default current_date)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_count int;
  v_amount numeric;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can record payouts';
  end if;
  if coalesce(array_length(p_invoices, 1), 0) = 0 then
    raise exception 'Choose at least one invoice';
  end if;
  select count(*), coalesce(sum(tutor_amount), 0) into v_count, v_amount
    from (select tutor_amount from public.invoices
           where id = any (p_invoices) and tutor_id = p_tutor and kind = 'tuition'
             and status = 'paid' and payout_id is null
           for update) s;
  if v_count <> array_length(p_invoices, 1) then
    raise exception 'Some invoices are not paid by the parent yet, belong to another tutor, or were already paid out';
  end if;
  if v_amount <= 0 then
    raise exception 'Nothing to pay out';
  end if;
  insert into public.tutor_payouts (tutor_id, amount, method, transaction_ref, note, paid_at, created_by)
  values (p_tutor, v_amount, p_method, p_ref, p_note, coalesce(p_paid_at, current_date), auth.uid())
  returning id into v_id;
  update public.invoices set payout_id = v_id where id = any (p_invoices);
  perform public.notify(p_tutor, 'Payout recorded',
    'The agency paid you ' || v_amount || ' ETB (' || (select reference from public.tutor_payouts where id = v_id) || ').', '/tutor/earnings');
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- Keep invoice paid_amount / status in sync with verified payments
-- ---------------------------------------------------------------------
create or replace function public.sync_invoice_payments()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  ids uuid[] := array_remove(array[
    case when tg_op <> 'INSERT' then old.invoice_id end,
    case when tg_op <> 'DELETE' then new.invoice_id end], null);
  i uuid;
  v_paid numeric;
begin
  foreach i in array ids loop
    select coalesce(sum(amount), 0) into v_paid from public.payments where invoice_id = i and status = 'approved';
    update public.invoices
       set paid_amount = v_paid,
           status = case when status = 'cancelled' then status
                         when v_paid >= total then 'paid'::public.invoice_status
                         else 'issued'::public.invoice_status end
     where id = i;
  end loop;
  return coalesce(new, old);
end $$;
create trigger payments_sync_invoice after insert or update or delete on public.payments
  for each row execute function public.sync_invoice_payments();

-- ---------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------
create or replace function public.on_invoice_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.parent_id is not null and new.total > 0 then
    perform public.notify(new.parent_id, 'New invoice ' || new.reference,
      'Amount due: ' || new.total || ' ETB' || coalesce(', due ' || to_char(new.due_date, 'DD Mon YYYY'), '') || '.', '/parent/invoices/' || new.id);
  elsif tg_op = 'UPDATE' and new.status = 'paid' and old.status <> 'paid' then
    if new.parent_id is not null then
      perform public.notify(new.parent_id, 'Invoice ' || new.reference || ' paid', 'Thank you — your payment is complete.', '/parent/invoices/' || new.id);
    end if;
    if new.kind = 'tuition' and new.tutor_amount > 0 then
      perform public.notify(new.tutor_id, 'Earnings confirmed',
        'The family paid for ' || coalesce(to_char(new.period_start, 'Mon YYYY'), 'lessons') || '. Your share: ' || new.tutor_amount || ' ETB.', '/tutor/earnings');
    end if;
  end if;
  return new;
end $$;
create trigger invoices_notify after insert or update of status on public.invoices
  for each row execute function public.on_invoice_change();

create or replace function public.on_placement_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify(new.tutor_id, 'New placement ' || new.reference,
      'You have been placed with a family. Log every lesson in your dashboard.', '/tutor/placements/' || new.id);
    if new.parent_id is not null then
      perform public.notify(new.parent_id, 'Your tutor is confirmed',
        'Placement ' || new.reference || ' has started. You can confirm lessons in your dashboard.', '/parent/placements/' || new.id);
    end if;
  elsif new.status is distinct from old.status then
    perform public.notify(new.tutor_id, 'Placement ' || new.reference || ' updated', 'Status: ' || new.status, '/tutor/placements/' || new.id);
  end if;
  return new;
end $$;
create trigger placements_notify after insert or update of status on public.placements
  for each row execute function public.on_placement_change();

create or replace function public.on_lesson_disputed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'disputed' and old.status is distinct from 'disputed' then
    perform public.notify_admins('Lesson disputed by parent',
      to_char(new.lesson_date, 'DD Mon') || coalesce(': ' || new.parent_comment, ''), '/admin/placements/' || new.placement_id);
    perform public.notify(new.tutor_id, 'A lesson was disputed',
      'The parent disputed the lesson on ' || to_char(new.lesson_date, 'DD Mon') || '. The agency will contact you.', '/tutor/placements/' || new.placement_id);
  end if;
  return new;
end $$;
create trigger lessons_disputed after update of status on public.lessons
  for each row execute function public.on_lesson_disputed();

-- ---------------------------------------------------------------------
-- Restricted views
-- ---------------------------------------------------------------------
create or replace view public.parent_placements as
select pl.id, pl.reference, pl.request_id, pl.student_name, pl.subject_ids, pl.rate_type, pl.parent_rate,
       pl.trial_free, pl.schedule_note, pl.start_date, pl.end_date, pl.status, pl.created_at,
       t.first_name || case when coalesce(t.last_name, '') <> '' then ' ' || upper(left(t.last_name, 1)) || '.' else '' end as tutor_name,
       t.slug as tutor_slug, t.photo_path as tutor_photo, t.id as tutor_id
from public.placements pl
join public.tutors t on t.id = pl.tutor_id
where pl.parent_id = auth.uid();

create or replace view public.parent_invoices as
select i.id, i.reference, i.placement_id, pl.reference as placement_reference, i.kind, i.period_start, i.period_end,
       i.hours, i.rate, i.subtotal, i.adjustment, i.total, i.paid_amount, i.status, i.note, i.due_date, i.created_at
from public.invoices i
join public.placements pl on pl.id = i.placement_id
where i.parent_id = auth.uid();

create or replace view public.tutor_placements as
select pl.id, pl.reference, pl.student_name, pl.subject_ids, pl.rate_type, pl.schedule_note, pl.start_date, pl.end_date,
       pl.status, pl.trial_free, pl.created_at,
       case when pl.commission_type = 'percent' then round(pl.parent_rate * (100 - pl.commission_value) / 100, 2)
            else greatest(pl.parent_rate - pl.commission_value, 0) end as tutor_rate,
       coalesce(pr.full_name, r.contact_name) as family_name,
       case when pl.status in ('trial', 'active', 'paused') then coalesce(pr.phone, r.contact_phone) end as family_phone,
       l.name as location_name, r.area_detail
from public.placements pl
left join public.tutoring_requests r on r.id = pl.request_id
left join public.profiles pr on pr.id = pl.parent_id
left join public.locations l on l.id = r.location_id
where pl.tutor_id = auth.uid();

create or replace view public.tutor_earnings as
select i.id, i.reference, pl.reference as placement_reference, pl.student_name, i.period_start, i.period_end, i.hours,
       i.tutor_amount, i.status, i.created_at, po.reference as payout_reference, po.paid_at as paid_out_at
from public.invoices i
join public.placements pl on pl.id = i.placement_id
left join public.tutor_payouts po on po.id = i.payout_id
where i.tutor_id = auth.uid() and i.kind = 'tuition' and i.status <> 'cancelled';

revoke all on public.parent_placements, public.parent_invoices, public.tutor_placements, public.tutor_earnings from anon, authenticated;
grant select on public.parent_placements, public.parent_invoices, public.tutor_placements, public.tutor_earnings to authenticated;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.placements enable row level security;
alter table public.lessons enable row level security;
alter table public.invoices enable row level security;
alter table public.tutor_payouts enable row level security;

create policy placements_admin on public.placements for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy invoices_admin on public.invoices for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy payouts_admin on public.tutor_payouts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy payouts_tutor_read on public.tutor_payouts for select to authenticated using (tutor_id = auth.uid());

create policy lessons_select on public.lessons for select to authenticated
  using (public.is_admin() or tutor_id = auth.uid() or public.is_placement_parent(placement_id));
create policy lessons_tutor_insert on public.lessons for insert to authenticated
  with check (public.is_admin() or (tutor_id = auth.uid() and public.placement_open_for_tutor(placement_id)
                                    and status = 'logged' and invoice_id is null and parent_comment is null));
create policy lessons_update on public.lessons for update to authenticated
  using (public.is_admin() or tutor_id = auth.uid() or public.is_placement_parent(placement_id))
  with check (public.is_admin() or tutor_id = auth.uid() or public.is_placement_parent(placement_id));
create policy lessons_delete on public.lessons for delete to authenticated
  using (public.is_admin() or (tutor_id = auth.uid() and status = 'logged' and invoice_id is null));

-- Payers may attach a payment only to their own open invoice.
drop policy payments_insert on public.payments;
create policy payments_insert on public.payments for insert to authenticated
  with check (public.is_admin() or (payer_id = auth.uid() and status = 'pending' and reviewed_by is null
                                    and (invoice_id is null or public.invoice_belongs_to_me(invoice_id))));

revoke execute on function public.generate_invoice(uuid, date, numeric, text, date) from public, anon;
revoke execute on function public.issue_placement_fee(uuid, numeric, text) from public, anon;
revoke execute on function public.cancel_invoice(uuid) from public, anon;
revoke execute on function public.create_payout(uuid, uuid[], text, text, text, date) from public, anon;

-- Audit
create trigger audit_placements after insert or update or delete on public.placements for each row execute function public.audit_trigger();
create trigger audit_invoices after insert or update or delete on public.invoices for each row execute function public.audit_trigger();
create trigger audit_payouts after insert or update or delete on public.tutor_payouts for each row execute function public.audit_trigger();
