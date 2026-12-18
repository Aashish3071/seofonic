create table public.seofonic_search_connections (
  workspace_id uuid primary key references public.seofonic_workspaces(id) on delete cascade,
  property text not null,
  ciphertext text not null
);
alter table public.seofonic_search_connections enable row level security;
revoke all on public.seofonic_search_connections from public, anon, authenticated;
grant select, insert, update, delete on public.seofonic_search_connections to service_role;
