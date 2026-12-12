-- One trial per confirmed account. The site, trial clock and DNS challenge
-- cannot be set again by clearing browser storage or updating project data.
create table public.seofonic_workspaces (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null unique default gen_random_uuid(),
  hostname text not null check (length(hostname) between 3 and 253 and hostname ~ '^[a-z0-9.-]+[.][a-z]{2,63}$'),
  challenge uuid not null default gen_random_uuid(),
  trial_end timestamptz not null default (now() + interval '168 hours'),
  revision integer not null default 1,
  state jsonb not null check (jsonb_typeof(state) = 'object'
    and octet_length(state::text) <= 4194304
    and state ?& array['organizationName','websiteDomain','latestAudit','businessProfile','keywords'])
);
alter table public.seofonic_workspaces enable row level security;
revoke all on public.seofonic_workspaces from public, anon, authenticated;
grant select, insert(hostname,state), update(state,revision) on public.seofonic_workspaces to authenticated;
create policy owner_read on public.seofonic_workspaces for select to authenticated
using (owner_id = (select auth.uid()));
create policy owner_create on public.seofonic_workspaces for insert to authenticated
with check (owner_id = (select auth.uid()) and (select auth.jwt()->>'email') <> '');
create policy owner_save on public.seofonic_workspaces for update to authenticated
using (owner_id = (select auth.uid()) and trial_end > now())
with check (owner_id = (select auth.uid()) and trial_end > now());
