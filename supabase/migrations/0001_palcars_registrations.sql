-- Palestine Cars Week 2027: visitor registrations, gift draw entries, referrals, check-ins, media accreditation.
-- Tables are prefixed pcw_ so they can live in any Supabase project. RLS is on with no policies:
-- only the server (service role key) reads and writes; the browser never talks to the database.

create table if not exists public.pcw_registrations (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique check (code ~ '^[2-9A-HJ-NP-Z]{8}$'),
  name               text not null check (char_length(name) between 3 and 80),
  phone              text not null unique check (phone ~ '^[0-9]{9,15}$'),
  city               text not null check (char_length(city) <= 40),
  visit_day          text not null default 'any' check (visit_day in ('any','0','1','2','3')),
  interests          text[] not null default '{}',
  buying             text not null default 'not' check (buying in ('6m','12m','not')),
  quiz               text check (quiz in ('ev','phev','either')),
  consent_reminders  boolean not null default false,
  consent_exhibitors boolean not null default false,
  ref_code           text check (ref_code ~ '^[2-9A-HJ-NP-Z]{8}$'),
  lang               text not null default 'ar' check (lang in ('ar','en')),
  utm_source         text check (char_length(utm_source) <= 80),
  utm_medium         text check (char_length(utm_medium) <= 80),
  utm_campaign       text check (char_length(utm_campaign) <= 80),
  phone_verified     boolean not null default false,
  checked_in_at      timestamptz,
  created_at         timestamptz not null default now()
);
create index if not exists pcw_registrations_ref_idx on public.pcw_registrations (ref_code);
create index if not exists pcw_registrations_created_idx on public.pcw_registrations (created_at);
alter table public.pcw_registrations enable row level security;

create table if not exists public.pcw_accreditations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 3 and 80),
  outlet     text not null check (char_length(outlet) between 2 and 120),
  role       text not null check (role in ('press','creator','photo')),
  phone      text not null check (phone ~ '^[0-9]{9,15}$'),
  email      text check (char_length(email) <= 120),
  links      text check (char_length(links) <= 500),
  lang       text not null default 'ar',
  created_at timestamptz not null default now()
);
alter table public.pcw_accreditations enable row level security;

-- Gift draw entries: 1 for registering, +1 per referred friend (up to 10), +2 for checking in at the gate.
create or replace view public.pcw_passes with (security_invoker = true) as
select r.code,
       split_part(r.name, ' ', 1) as first_name,
       r.visit_day,
       r.checked_in_at,
       r.created_at,
       coalesce(f.n, 0)::int as referrals,
       (1 + least(coalesce(f.n, 0), 10) + case when r.checked_in_at is not null then 2 else 0 end)::int as entries
from public.pcw_registrations r
left join (select ref_code, count(*) as n from public.pcw_registrations where ref_code is not null group by ref_code) f
  on f.ref_code = r.code;

-- Gate check-in, called by the staff scanner through the server.
create or replace function public.pcw_checkin(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare r public.pcw_registrations; already boolean;
begin
  select * into r from public.pcw_registrations where code = upper(p_code) for update;
  if not found then return json_build_object('ok', false); end if;
  already := r.checked_in_at is not null;
  if not already then update public.pcw_registrations set checked_in_at = now() where id = r.id; end if;
  return json_build_object('ok', true, 'already', already, 'first_name', split_part(r.name, ' ', 1),
    'entries', (select entries from public.pcw_passes where code = r.code));
end $$;

-- Organiser dashboard numbers. No personal data leaves the database through this function.
create or replace function public.pcw_admin_stats()
returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'total', (select count(*) from pcw_registrations),
    'today', (select count(*) from pcw_registrations where created_at >= date_trunc('day', now())),
    'checked_in', (select count(*) from pcw_registrations where checked_in_at is not null),
    'referred', (select count(*) from pcw_registrations where ref_code is not null),
    'consent_reminders', (select count(*) from pcw_registrations where consent_reminders),
    'consent_exhibitors', (select count(*) from pcw_registrations where consent_exhibitors),
    'accreditations', (select count(*) from pcw_accreditations),
    'by_day', (select coalesce(json_agg(x order by x.d), '[]') from (select to_char(created_at, 'YYYY-MM-DD') d, count(*) n from pcw_registrations group by 1) x),
    'by_city', (select coalesce(json_agg(x order by x.n desc), '[]') from (select city k, count(*) n from pcw_registrations group by 1) x),
    'by_buying', (select coalesce(json_agg(x order by x.n desc), '[]') from (select buying k, count(*) n from pcw_registrations group by 1) x),
    'by_source', (select coalesce(json_agg(x order by x.n desc), '[]') from (select coalesce(utm_source, case when ref_code is not null then 'referral' else 'direct' end) k, count(*) n from pcw_registrations group by 1) x),
    'by_visit_day', (select coalesce(json_agg(x order by x.k), '[]') from (select visit_day k, count(*) n from pcw_registrations group by 1) x),
    'by_interest', (select coalesce(json_agg(x order by x.n desc), '[]') from (select unnest(interests) k, count(*) n from pcw_registrations group by 1) x),
    'top_referrers', (select coalesce(json_agg(x), '[]') from (select code k, first_name, referrals n from pcw_passes where referrals > 0 order by referrals desc limit 10) x)
  );
$$;

revoke all on function public.pcw_checkin(text) from public, anon, authenticated;
revoke all on function public.pcw_admin_stats() from public, anon, authenticated;
revoke all on public.pcw_passes from anon, authenticated;
