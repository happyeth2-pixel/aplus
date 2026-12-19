-- =====================================================================
-- Explicit API role privileges.
-- New Supabase projects do not grant table privileges to the API roles
-- automatically. Row Level Security (enabled on every table) decides
-- WHICH rows each role sees; these grants only allow the role to ask.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Visitors (anon): read-only. RLS limits them to public rows
-- (active subjects/grades/areas, public settings, published FAQs, …).
grant select on all tables in schema public to anon;

-- Logged-in users: RLS policies and guard triggers decide what they may change.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Server (secret key): full access, used only server-side after permission checks.
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;

-- Views that are only meaningful for a logged-in user stay closed to visitors.
revoke all on public.tutor_assignments, public.parent_placements, public.parent_invoices,
              public.tutor_placements, public.tutor_earnings, public.my_referrals from anon;

-- Same rules for objects created later.
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
