-- =====================================================================
-- Phase 3 — progress reports, parent reviews, referrals, online payments
-- =====================================================================

-- ---------------------------------------------------------------------
-- Progress reports (tutor → family, monthly)
-- ---------------------------------------------------------------------
create table public.progress_reports (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements (id) on delete cascade,
  tutor_id uuid not null references public.tutors (id) on delete restrict,
  period_start date not null,                       -- first day of the month reported on
  summary text not null check (length(summary) between 10 and 4000),
  strengths text,
  improvements text,
  next_steps text,
  effort smallint check (effort between 1 and 5),
  understanding smallint check (understanding between 1 and 5),
  status text not null default 'draft' check (status in ('draft', 'shared')),
  shared_at timestamptz,
  parent_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (placement_id, period_start)
);
create index progress_reports_placement_idx on public.progress_reports (placement_id, period_start desc);
create trigger progress_reports_updated_at before update on public.progress_reports for each row execute function public.set_updated_at();

create or replace function public.guard_progress_report()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.period_start := date_trunc('month', new.period_start)::date;
  end if;
  if new.status = 'shared' and (tg_op = 'INSERT' or old.status = 'draft') then
    new.shared_at := now();
  end if;
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_admin() then
    if new.placement_id is distinct from old.placement_id or new.tutor_id is distinct from old.tutor_id
       or new.period_start is distinct from old.period_start then
      raise exception 'Not allowed';
    end if;
    if old.tutor_id = auth.uid() then
      if old.status = 'shared' then
        raise exception 'This report was already shared with the family. Contact the agency to correct it.';
      end if;
      if new.parent_seen_at is distinct from old.parent_seen_at then
        raise exception 'Not allowed';
      end if;
    elsif public.is_placement_parent(old.placement_id) then
      -- Parents may only mark a shared report as read.
      if old.status <> 'shared' or (to_jsonb(new) - 'parent_seen_at' - 'updated_at') <> (to_jsonb(old) - 'parent_seen_at' - 'updated_at') then
        raise exception 'Not allowed';
      end if;
    else
      raise exception 'Not allowed';
    end if;
  end if;
  return new;
end $$;
create trigger progress_reports_guard before insert or update on public.progress_reports
  for each row execute function public.guard_progress_report();

create or replace function public.on_progress_report_shared()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_parent uuid;
begin
  if new.status = 'shared' and (tg_op = 'INSERT' or old.status = 'draft') then
    select parent_id into v_parent from public.placements where id = new.placement_id;
    if v_parent is not null then
      perform public.notify(v_parent, 'New progress report',
        'Your tutor shared a progress report for ' || to_char(new.period_start, 'FMMonth YYYY') || '.',
        '/parent/placements/' || new.placement_id || '#reports');
    end if;
  end if;
  return new;
end $$;
create trigger progress_reports_notify after insert or update of status on public.progress_reports
  for each row execute function public.on_progress_report_shared();

alter table public.progress_reports enable row level security;
create policy progress_select on public.progress_reports for select to authenticated
  using (public.is_admin() or tutor_id = auth.uid() or (status = 'shared' and public.is_placement_parent(placement_id)));
create policy progress_insert on public.progress_reports for insert to authenticated
  with check (public.is_admin() or (tutor_id = auth.uid() and public.is_placement_tutor(placement_id) and parent_seen_at is null));
create policy progress_update on public.progress_reports for update to authenticated
  using (public.is_admin() or tutor_id = auth.uid() or (status = 'shared' and public.is_placement_parent(placement_id)))
  with check (public.is_admin() or tutor_id = auth.uid() or public.is_placement_parent(placement_id));
create policy progress_delete on public.progress_reports for delete to authenticated
  using (public.is_admin() or (tutor_id = auth.uid() and status = 'draft'));

-- ---------------------------------------------------------------------
-- Parent reviews: only families who actually had lessons with the tutor
-- ---------------------------------------------------------------------
alter table public.reviews add column placement_id uuid references public.placements (id) on delete set null;
alter table public.reviews add column admin_note text;
create unique index reviews_one_per_parent_tutor on public.reviews (parent_id, tutor_id) where parent_id is not null;

create or replace function public.can_review_tutor(p_tutor uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.placements pl
    join public.lessons l on l.placement_id = pl.id and l.status = 'confirmed'
    where pl.parent_id = auth.uid() and pl.tutor_id = p_tutor)
$$;

create policy reviews_parent_insert on public.reviews for insert to authenticated
  with check (parent_id = auth.uid() and status = 'pending' and reviewed_at is null and admin_note is null
              and public.can_review_tutor(tutor_id));
create policy reviews_parent_delete on public.reviews for delete to authenticated
  using (parent_id = auth.uid() and status = 'pending');

create or replace function public.on_review_submitted()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_admins('New review to moderate', new.rating || '★' || coalesce(' — ' || left(new.comment, 80), ''), '/admin/content#reviews');
  return new;
end $$;
create trigger reviews_notify after insert on public.reviews
  for each row when (new.status = 'pending') execute function public.on_review_submitted();

-- ---------------------------------------------------------------------
-- Referrals
-- ---------------------------------------------------------------------
create or replace function public.new_referral_code()
returns text language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no 0/O/1/I
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.parents where referral_code = code);
  end loop;
  return code;
end $$;

alter table public.parents add column referral_code text unique;
alter table public.parents add column referred_by uuid references public.parents (id) on delete set null;
update public.parents set referral_code = public.new_referral_code() where referral_code is null;
alter table public.parents alter column referral_code set default public.new_referral_code();
alter table public.parents alter column referral_code set not null;

create or replace function public.guard_parent_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.referral_code is distinct from old.referral_code or new.referred_by is distinct from old.referred_by) then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
create trigger parents_guard before update on public.parents for each row execute function public.guard_parent_update();

create type public.referral_status as enum ('pending', 'qualified', 'rewarded', 'rejected');

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.parents (id) on delete cascade,
  referred_id uuid not null unique references public.parents (id) on delete cascade,
  status public.referral_status not null default 'pending',
  reward_amount numeric(12, 2),
  qualifying_invoice_id uuid references public.invoices (id) on delete set null,
  qualified_at timestamptz,
  rewarded_at timestamptz,
  reward_note text,
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_id)
);
create index referrals_referrer_idx on public.referrals (referrer_id);

alter table public.referrals enable row level security;
create policy referrals_admin on public.referrals for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Referrers read their referrals through my_referrals (masked names).

create or replace view public.my_referrals as
select r.id, r.status, r.reward_amount, r.created_at, r.qualified_at, r.rewarded_at,
       coalesce(split_part(p.full_name, ' ', 1), 'Family') as referred_first_name
from public.referrals r
left join public.profiles p on p.id = r.referred_id
where r.referrer_id = auth.uid();
revoke all on public.my_referrals from anon, authenticated;
grant select on public.my_referrals to authenticated;

-- Apply a referral code to a (new) parent. Service role or admin only.
create or replace function public.apply_referral(p_referred uuid, p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_referrer uuid;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  select id into v_referrer from public.parents where referral_code = upper(trim(p_code));
  if v_referrer is null or v_referrer = p_referred then
    return false;
  end if;
  if exists (select 1 from public.referrals where referred_id = p_referred) then
    return false;
  end if;
  update public.parents set referred_by = v_referrer where id = p_referred;
  insert into public.referrals (referrer_id, referred_id) values (v_referrer, p_referred);
  return true;
end $$;
revoke execute on function public.apply_referral(uuid, text) from public, anon;
grant execute on function public.apply_referral(uuid, text) to authenticated;  -- admins only (checked inside)

-- A referral qualifies when the referred family's first tuition invoice is paid.
create or replace function public.on_invoice_paid_referral()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  ref public.referrals%rowtype;
  v_enabled boolean;
  v_amount numeric;
begin
  if new.status = 'paid' and old.status <> 'paid' and new.kind = 'tuition' and new.parent_id is not null then
    select * into ref from public.referrals where referred_id = new.parent_id and status = 'pending' for update;
    if found then
      select coalesce((value ->> 'referral_enabled')::boolean, false), coalesce((value ->> 'referral_reward_amount')::numeric, 0)
        into v_enabled, v_amount from public.settings where key = 'business';
      if coalesce(v_enabled, false) then
        update public.referrals set status = 'qualified', qualified_at = now(), qualifying_invoice_id = new.id, reward_amount = v_amount
         where id = ref.id;
        perform public.notify_admins('Referral reward due', 'A referred family paid its first invoice. Reward: ' || v_amount || ' ETB.', '/admin/referrals');
        perform public.notify(ref.referrer_id, 'Thank you for your referral!',
          'A family you referred has started tutoring. The agency will contact you about your reward.', '/parent/referrals');
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger invoices_referral after update of status on public.invoices
  for each row execute function public.on_invoice_paid_referral();

-- ---------------------------------------------------------------------
-- Online payments (Chapa). The server creates a checkout, the gateway
-- redirects back, and the server VERIFIES the transaction with the
-- gateway's API before anything is recorded. Browser data is never trusted.
-- ---------------------------------------------------------------------
create table public.online_checkouts (
  id uuid primary key default gen_random_uuid(),
  tx_ref text not null unique,
  provider text not null default 'chapa',
  payer_id uuid not null references public.profiles (id) on delete cascade,
  purpose public.payment_purpose not null,
  invoice_id uuid references public.invoices (id) on delete set null,
  method_id int references public.payment_methods (id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'ETB',
  status text not null default 'initiated' check (status in ('initiated', 'success', 'failed', 'mismatch')),
  provider_reference text,
  payment_id uuid references public.payments (id) on delete set null,
  provider_response jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index online_checkouts_payer_idx on public.online_checkouts (payer_id, created_at desc);
alter table public.online_checkouts enable row level security;
create policy checkouts_select on public.online_checkouts for select to authenticated
  using (payer_id = auth.uid() or public.is_admin());
-- Inserts/updates only via the service role (server) and complete_online_checkout().

alter table public.payments add column provider text;
alter table public.payments add column provider_reference text;
create unique index payments_provider_ref_unique on public.payments (provider, provider_reference) where provider_reference is not null;

-- Idempotently record a gateway-verified payment. Called by the server
-- (service role) only AFTER verifying with the gateway API.
create or replace function public.complete_online_checkout(p_tx_ref text, p_ok boolean, p_amount numeric, p_currency text, p_provider_reference text, p_response jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  c public.online_checkouts%rowtype;
  v_payment uuid;
begin
  if auth.uid() is not null then
    raise exception 'Not allowed';
  end if;
  select * into c from public.online_checkouts where tx_ref = p_tx_ref for update;
  if not found then
    return null;
  end if;
  if c.status = 'success' then
    return c.payment_id;                      -- already recorded (webhook + redirect both arrive)
  end if;
  if not p_ok then
    update public.online_checkouts set status = 'failed', provider_response = p_response, completed_at = now() where id = c.id;
    return null;
  end if;
  if p_amount is null or p_amount < c.amount or upper(coalesce(p_currency, '')) <> upper(c.currency) then
    update public.online_checkouts set status = 'mismatch', provider_response = p_response, completed_at = now() where id = c.id;
    perform public.notify_admins('Online payment needs checking',
      'Gateway amount/currency did not match checkout ' || c.tx_ref || '.', '/admin/payments');
    return null;
  end if;
  insert into public.payments (payer_id, created_by, purpose, invoice_id, amount, currency, method_id, transaction_ref,
                               provider, provider_reference, status, admin_note, reviewed_at)
  values (c.payer_id, c.payer_id, c.purpose, c.invoice_id, c.amount, c.currency, c.method_id, c.tx_ref,
          c.provider, p_provider_reference, 'approved', 'Verified automatically with ' || c.provider, now())
  returning id into v_payment;
  update public.online_checkouts
     set status = 'success', provider_reference = p_provider_reference, payment_id = v_payment,
         provider_response = p_response, completed_at = now()
   where id = c.id;
  return v_payment;
end $$;
revoke execute on function public.complete_online_checkout(text, boolean, numeric, text, text, jsonb) from public, anon, authenticated;

-- Payment notifications: an insert that is already approved (online) is a
-- confirmation, not a "please verify".
create or replace function public.on_payment_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'approved' then
      if new.payer_id is not null then
        perform public.notify(new.payer_id, 'Payment confirmed',
          'Payment ' || new.reference || ' (' || new.amount || ' ' || new.currency || ') was received.', '/receipt/' || new.id);
      end if;
      if new.provider is not null then
        perform public.notify_admins('Online payment received', new.reference || ' — ' || new.amount || ' ' || new.currency, '/admin/payments/' || new.id);
      end if;
    else
      perform public.notify_admins('Payment awaiting verification',
        new.reference || ' — ' || new.amount || ' ' || new.currency, '/admin/payments/' || new.id);
    end if;
    return new;
  end if;
  if new.status is distinct from old.status and new.payer_id is not null then
    if new.status = 'approved' then
      perform public.notify(new.payer_id, 'Payment confirmed',
        'Payment ' || new.reference || ' (' || new.amount || ' ' || new.currency || ') was verified.', '/receipt/' || new.id);
    elsif new.status = 'rejected' then
      perform public.notify(new.payer_id, 'Payment could not be verified',
        coalesce(new.admin_note, 'Please contact the agency.'), '/account/payments');
    end if;
  end if;
  return new;
end $$;

-- Audit
create trigger audit_progress_reports after insert or update or delete on public.progress_reports for each row execute function public.audit_trigger();
create trigger audit_referrals after insert or update or delete on public.referrals for each row execute function public.audit_trigger();
create trigger audit_checkouts after insert or update on public.online_checkouts for each row execute function public.audit_trigger();
