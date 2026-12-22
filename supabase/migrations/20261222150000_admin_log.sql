-- FR-020 admin panel: a record of every time someone opens it.
--
-- Apply after 20261218230000_operation_limits.sql. Safe to apply before the
-- matching app code ships: the older code never reads this table. The admin
-- panel at /app/admin refuses to show anything until this table exists,
-- because each visit must be recorded first.
--
-- Server only. Signed-in users and visitors can't read or write it. The
-- server's secret key can add rows and read them, but not change or delete
-- them, so the record can't be rewritten from the app.

create table public.seofonic_admin_log (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  -- No foreign key, so the record stays if the admin's sign-in is deleted.
  admin_id uuid not null,
  admin_email text not null check (length(admin_email) between 3 and 254),
  action text not null check (length(action) between 1 and 60),
  detail text not null default '' check (length(detail) <= 500)
);
create index seofonic_admin_log_at on public.seofonic_admin_log (at desc);

alter table public.seofonic_admin_log enable row level security;
revoke all on public.seofonic_admin_log from public, anon, authenticated, service_role;
grant select, insert on public.seofonic_admin_log to service_role;
create policy server_admin_log_read on public.seofonic_admin_log
  for select to service_role using (true);
create policy server_admin_log_add on public.seofonic_admin_log
  for insert to service_role with check (true);
