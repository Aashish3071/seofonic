-- FR-001 accounts: more than one website per account, owner/editor/viewer
-- roles, invitations, and full account deletion.
--
-- Apply after 202612120001_private_workspaces.sql. Safe to apply before the
-- matching app code ships: the old code keeps working because each account
-- still starts with an allowance of one website.

-- Helpers live in a schema PostgREST does not expose, so they can be used by
-- row policies but not called from the browser.
create schema if not exists seofonic_private;
revoke all on schema seofonic_private from public;
grant usage on schema seofonic_private to authenticated;

-- The account owns the trial clock and the website allowance, so adding or
-- removing websites can never restart a trial.
create table public.seofonic_accounts (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  trial_end timestamptz not null default (now() + interval '168 hours'),
  site_limit integer not null default 1 check (site_limit between 0 and 100),
  created_at timestamptz not null default now()
);
alter table public.seofonic_accounts enable row level security;
revoke all on public.seofonic_accounts from public, anon, authenticated;
grant select on public.seofonic_accounts to authenticated;
create policy own_account on public.seofonic_accounts for select to authenticated
using (owner_id = (select auth.uid()));

insert into public.seofonic_accounts (owner_id, trial_end)
select owner_id, trial_end from public.seofonic_workspaces
on conflict (owner_id) do nothing;

-- Websites: the row id becomes the key, so one owner can have several.
alter table public.seofonic_workspaces drop constraint seofonic_workspaces_pkey;
alter table public.seofonic_workspaces add primary key (id);
alter table public.seofonic_workspaces drop constraint seofonic_workspaces_id_key;
alter table public.seofonic_workspaces alter column owner_id set not null;
alter table public.seofonic_workspaces
  add column created_at timestamptz not null default now();
alter table public.seofonic_workspaces
  add constraint seofonic_workspaces_owner_host unique (owner_id, hostname);
create index seofonic_workspaces_owner on public.seofonic_workspaces (owner_id);

-- Team members and invitations.
create table public.seofonic_members (
  workspace_id uuid not null references public.seofonic_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index seofonic_members_user on public.seofonic_members (user_id);

create table public.seofonic_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.seofonic_workspaces(id) on delete cascade,
  email text not null check (
    email = lower(email) and length(email) between 3 and 254 and position('@' in email) > 1
  ),
  role text not null check (role in ('editor', 'viewer')),
  invited_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  -- Filled in by the database so the invited person knows what they're joining.
  hostname text not null default '',
  invited_by_email text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days'),
  unique (workspace_id, email)
);

-- The caller's role on one website: owner, editor, viewer or null.
create function seofonic_private.role_in(ws uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (
      select 1 from public.seofonic_workspaces w
      where w.id = ws and w.owner_id = (select auth.uid())
    ) then 'owner'
    else (
      select m.role from public.seofonic_members m
      where m.workspace_id = ws and m.user_id = (select auth.uid())
    )
  end
$$;

-- The caller's email, only once confirmed.
create function seofonic_private.confirmed_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null
$$;

revoke all on function seofonic_private.role_in(uuid) from public;
revoke all on function seofonic_private.confirmed_email() from public;
grant execute on function seofonic_private.role_in(uuid) to authenticated;
grant execute on function seofonic_private.confirmed_email() to authenticated;

-- New websites take the account's trial clock and must fit its allowance.
create function seofonic_private.before_workspace_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  acct public.seofonic_accounts;
begin
  insert into public.seofonic_accounts (owner_id) values (new.owner_id)
  on conflict (owner_id) do nothing;
  select * into acct from public.seofonic_accounts
  where owner_id = new.owner_id for update;
  if (select count(*) from public.seofonic_workspaces where owner_id = new.owner_id)
     >= acct.site_limit then
    raise exception 'website limit reached' using errcode = 'P0001';
  end if;
  new.trial_end := acct.trial_end;
  return new;
end
$$;
revoke all on function seofonic_private.before_workspace_insert() from public;
create trigger seofonic_workspace_insert before insert on public.seofonic_workspaces
for each row execute function seofonic_private.before_workspace_insert();

-- Invitations record the website and the inviter's address for the invitee,
-- who can't read the website until they accept.
create function seofonic_private.before_invite_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.hostname := (select w.hostname from public.seofonic_workspaces w where w.id = new.workspace_id);
  new.invited_by_email := coalesce((select u.email from auth.users u where u.id = new.invited_by), '');
  return new;
end
$$;
revoke all on function seofonic_private.before_invite_insert() from public;

-- Row policies for websites.
drop policy owner_read on public.seofonic_workspaces;
drop policy owner_save on public.seofonic_workspaces;
create policy team_read on public.seofonic_workspaces for select to authenticated
using (seofonic_private.role_in(id) is not null);
create policy team_save on public.seofonic_workspaces for update to authenticated
using (seofonic_private.role_in(id) in ('owner', 'editor') and trial_end > now())
with check (seofonic_private.role_in(id) in ('owner', 'editor') and trial_end > now());
create policy owner_remove on public.seofonic_workspaces for delete to authenticated
using (owner_id = (select auth.uid()));
grant delete on public.seofonic_workspaces to authenticated;

-- Row policies for members: owners manage, members see and leave their own.
alter table public.seofonic_members enable row level security;
revoke all on public.seofonic_members from public, anon, authenticated;
grant select, update(role), delete on public.seofonic_members to authenticated;
create policy member_read on public.seofonic_members for select to authenticated
using (user_id = (select auth.uid()) or seofonic_private.role_in(workspace_id) = 'owner');
create policy owner_set_role on public.seofonic_members for update to authenticated
using (seofonic_private.role_in(workspace_id) = 'owner')
with check (seofonic_private.role_in(workspace_id) = 'owner');
create policy member_remove on public.seofonic_members for delete to authenticated
using (user_id = (select auth.uid()) or seofonic_private.role_in(workspace_id) = 'owner');

-- Row policies for invitations: owners create and cancel; the invited
-- address sees and declines its own.
alter table public.seofonic_invites enable row level security;
revoke all on public.seofonic_invites from public, anon, authenticated;
grant select, insert(workspace_id, email, role), delete on public.seofonic_invites to authenticated;
create policy invite_read on public.seofonic_invites for select to authenticated
using (
  seofonic_private.role_in(workspace_id) = 'owner'
  or email = seofonic_private.confirmed_email()
);
create trigger seofonic_invite_insert before insert on public.seofonic_invites
for each row execute function seofonic_private.before_invite_insert();
create policy owner_invite on public.seofonic_invites for insert to authenticated
with check (
  seofonic_private.role_in(workspace_id) = 'owner'
  and invited_by = (select auth.uid())
  and email <> coalesce(seofonic_private.confirmed_email(), '')
);
create policy invite_remove on public.seofonic_invites for delete to authenticated
using (
  seofonic_private.role_in(workspace_id) = 'owner'
  or email = seofonic_private.confirmed_email()
);

-- Accept an invitation sent to the caller's confirmed email.
create function public.seofonic_accept_invite(invite uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me text := seofonic_private.confirmed_email();
  inv public.seofonic_invites;
begin
  if me is null then
    raise exception 'confirmed email required' using errcode = '42501';
  end if;
  select * into inv from public.seofonic_invites
  where id = invite and email = me and expires_at > now();
  if not found then
    raise exception 'invitation not found' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.seofonic_workspaces
    where id = inv.workspace_id and owner_id = (select auth.uid())
  ) then
    insert into public.seofonic_members (workspace_id, user_id, email, role)
    values (inv.workspace_id, (select auth.uid()), me, inv.role)
    on conflict (workspace_id, user_id) do update set role = excluded.role;
  end if;
  delete from public.seofonic_invites where id = inv.id;
  return inv.workspace_id;
end
$$;
revoke all on function public.seofonic_accept_invite(uuid) from public, anon;
grant execute on function public.seofonic_accept_invite(uuid) to authenticated;

-- Delete the caller's account. Removing the auth user cascades to their
-- account row, every website they own (with its members and invitations),
-- their memberships of other websites and invitations they sent. Supabase's
-- own auth tables (identities, sessions, refresh tokens) cascade too.
create function public.seofonic_delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  delete from public.seofonic_invites
  where email = (select lower(u.email) from auth.users u where u.id = me);
  delete from auth.users where id = me;
end
$$;
revoke all on function public.seofonic_delete_account() from public, anon;
grant execute on function public.seofonic_delete_account() to authenticated;
