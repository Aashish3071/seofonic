-- FR-018 reports and alerts by email.
--
-- Apply after 202612150002_profiles.sql. Safe to apply before the matching
-- app code ships: the old code never reads these tables. Nothing is emailed
-- until RESEND_API_KEY and EMAIL_FROM are also set on the server.

-- Which emails each person wants. No row means all on. Each person can read
-- and change only their own row; unsubscribe links change it on the server.
create table public.seofonic_email_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  weekly boolean not null default true,
  monthly boolean not null default true,
  alerts boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.seofonic_email_settings enable row level security;
revoke all on public.seofonic_email_settings from public, anon, authenticated;
grant select on public.seofonic_email_settings to authenticated;
grant insert (weekly, monthly, alerts) on public.seofonic_email_settings to authenticated;
grant update (weekly, monthly, alerts) on public.seofonic_email_settings to authenticated;
create policy own_email_settings_read on public.seofonic_email_settings for select to authenticated
using (user_id = (select auth.uid()));
create policy own_email_settings_add on public.seofonic_email_settings for insert to authenticated
with check (user_id = (select auth.uid()));
create policy own_email_settings_change on public.seofonic_email_settings for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
grant select, insert, update on public.seofonic_email_settings to service_role;
create policy server_email_settings on public.seofonic_email_settings
  for all to service_role using (true) with check (true);

create function seofonic_private.touch_email_settings() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end
$$;
revoke all on function seofonic_private.touch_email_settings() from public;
create trigger seofonic_email_settings_touch before update on public.seofonic_email_settings
for each row execute function seofonic_private.touch_email_settings();

-- Server only. One row per email sent (or being sent), so the same report or
-- alert never goes to the same person twice: the key is the report period
-- or the alert's event.
create table public.seofonic_email_log (
  workspace_id uuid not null references public.seofonic_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('weekly', 'monthly', 'alert')),
  key text not null check (length(key) between 1 and 300),
  sent_at timestamptz not null default now(),
  provider_id text,
  primary key (workspace_id, user_id, kind, key)
);
create index seofonic_email_log_recent on public.seofonic_email_log (workspace_id, user_id, kind, sent_at desc);
alter table public.seofonic_email_log enable row level security;
revoke all on public.seofonic_email_log from public, anon, authenticated;
grant select, insert, update, delete on public.seofonic_email_log to service_role;
create policy server_email_log on public.seofonic_email_log
  for all to service_role using (true) with check (true);

-- Server only: everyone who can open each website with an active trial,
-- with a confirmed email address and the emails they want.
create function public.seofonic_email_recipients()
returns table (
  workspace_id uuid, hostname text, user_id uuid, email text, role text,
  weekly boolean, monthly boolean, alerts boolean
)
language sql stable security definer set search_path = '' as $$
  with people as (
    select w.id as workspace_id, w.hostname, w.owner_id as user_id, 'owner'::text as role
    from public.seofonic_workspaces w where w.trial_end > now()
    union all
    select w.id, w.hostname, m.user_id, m.role
    from public.seofonic_workspaces w
    join public.seofonic_members m on m.workspace_id = w.id
    where w.trial_end > now()
  )
  select p.workspace_id, p.hostname, p.user_id, u.email::text, p.role,
    coalesce(s.weekly, true), coalesce(s.monthly, true), coalesce(s.alerts, true)
  from people p
  join auth.users u on u.id = p.user_id
  left join public.seofonic_email_settings s on s.user_id = p.user_id
  where u.email is not null and u.email <> '' and u.email_confirmed_at is not null
$$;
revoke all on function public.seofonic_email_recipients() from public, anon, authenticated;
grant execute on function public.seofonic_email_recipients() to service_role;
