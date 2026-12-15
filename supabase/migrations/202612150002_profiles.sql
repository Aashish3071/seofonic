-- Sign-up questions: who the person is and the company they work for.
--
-- Apply after 202612150001_accounts.sql. Safe to apply before the matching
-- app code ships: the old code never reads this table.
--
-- One row per person, written by that person only. It goes when their
-- account is deleted, because the row cascades from auth.users.

create table public.seofonic_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) between 1 and 100),
  company_name text not null check (length(btrim(company_name)) between 1 and 100),
  company_website text not null default '' check (length(company_website) <= 200),
  job_role text not null check (
    job_role in ('owner', 'marketing', 'seo', 'agency', 'developer', 'other')
  ),
  team_size text not null check (
    team_size in ('1', '2-10', '11-50', '51-200', '201+')
  ),
  heard_from text not null default '' check (
    heard_from in ('', 'search', 'ai', 'social', 'referral', 'blog', 'other')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.seofonic_profiles enable row level security;
revoke all on public.seofonic_profiles from public, anon, authenticated;
grant select on public.seofonic_profiles to authenticated;
grant insert (full_name, company_name, company_website, job_role, team_size, heard_from)
  on public.seofonic_profiles to authenticated;
grant update (full_name, company_name, company_website, job_role, team_size, heard_from)
  on public.seofonic_profiles to authenticated;

create policy own_profile_read on public.seofonic_profiles for select to authenticated
using (user_id = (select auth.uid()));
create policy own_profile_add on public.seofonic_profiles for insert to authenticated
with check (user_id = (select auth.uid()));
create policy own_profile_change on public.seofonic_profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create function seofonic_private.touch_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end
$$;
revoke all on function seofonic_private.touch_profile() from public;
create trigger seofonic_profile_touch before update on public.seofonic_profiles
for each row execute function seofonic_private.touch_profile();
