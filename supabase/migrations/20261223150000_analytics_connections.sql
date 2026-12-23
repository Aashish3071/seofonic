-- Google Analytics grants, one per website. Same rules as Search Console:
-- only the server (service role) can read or change them, and the refresh
-- token is stored encrypted by the app. property is "" until the owner
-- chooses one.
create table if not exists public.seofonic_analytics_connections (
  workspace_id uuid primary key references public.seofonic_workspaces(id) on delete cascade,
  property text not null default '',
  ciphertext text not null
);
alter table public.seofonic_analytics_connections enable row level security;
revoke all on public.seofonic_analytics_connections from public, anon, authenticated;
grant select, insert, update, delete on public.seofonic_analytics_connections to service_role;
