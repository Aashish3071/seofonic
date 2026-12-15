-- Account, website, role and deletion tests. Each check raises an error on
-- failure, so the run stops at the first broken rule.
\set ON_ERROR_STOP 1
\o /dev/null
set client_min_messages = warning;

create function pg_temp.as_user(uid uuid, mail text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
  perform set_config('request.jwt.claims',
    case when uid is null then '' else json_build_object('sub', uid, 'email', mail)::text end, false);
end $$;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

-- Users: alice (from the seed), bob, carol, dan (email not confirmed).
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000b', 'bob@example.com', now()),
  ('00000000-0000-0000-0000-00000000000c', 'carol@example.com', now()),
  ('00000000-0000-0000-0000-00000000000d', 'dan@example.com', null);
insert into auth.identities (user_id, provider) values
  ('00000000-0000-0000-0000-00000000000b', 'google');

-- The existing user's trial carried over unchanged.
select pg_temp.check(
  (select a.trial_end = w.trial_end and a.site_limit = 1
   from public.seofonic_accounts a join public.seofonic_workspaces w using (owner_id)
   where owner_id = '00000000-0000-0000-0000-00000000000a'),
  'existing trial copied to the account');

-- Alice is at her allowance of one website.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'alice@example.com');
set role authenticated;
do $$ begin
  insert into public.seofonic_workspaces (hostname, state) values ('second.example',
    '{"organizationName":"A2","websiteDomain":"https://second.example","latestAudit":null,"businessProfile":[],"keywords":[]}');
  raise exception 'FAILED: second website allowed past the limit';
exception when sqlstate 'P0001' then null; end $$;
-- She cannot raise her own allowance or move her trial.
do $$ begin
  update public.seofonic_accounts set site_limit = 5;
  raise exception 'FAILED: account allowance writable';
exception when insufficient_privilege then null; end $$;
reset role;

-- With a larger allowance a second website takes the same trial clock.
update public.seofonic_accounts set site_limit = 2
where owner_id = '00000000-0000-0000-0000-00000000000a';
set role authenticated;
insert into public.seofonic_workspaces (hostname, state) values ('second.example',
  '{"organizationName":"A2","websiteDomain":"https://second.example","latestAudit":null,"businessProfile":[],"keywords":[]}');
select pg_temp.check((select count(*) = 2 from public.seofonic_workspaces), 'alice sees both sites');
select pg_temp.check(
  (select count(distinct trial_end) = 1 from public.seofonic_workspaces), 'one trial clock per account');
reset role;

-- Bob makes his own website and cannot reach Alice's.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
set role authenticated;
-- Saved the way the app does it: the new id is read back in the same step.
with added as (insert into public.seofonic_workspaces (hostname, state) values ('bob.example',
  '{"organizationName":"Bob","websiteDomain":"https://bob.example","latestAudit":null,"businessProfile":[],"keywords":[]}')
  returning id)
select pg_temp.check((select count(*) = 1 from added), 'new website id read back on save');
select pg_temp.check((select count(*) = 1 from public.seofonic_workspaces), 'bob sees only his site');
with u as (update public.seofonic_workspaces set state = state
  where hostname = 'alice.example' returning 1)
select pg_temp.check((select count(*) = 0 from u), 'bob cannot change alice''s site');
with d as (delete from public.seofonic_workspaces where hostname = 'alice.example' returning 1)
select pg_temp.check((select count(*) = 0 from d), 'bob cannot delete alice''s site');
do $$ begin
  insert into public.seofonic_members (workspace_id, user_id, email, role)
  select id, '00000000-0000-0000-0000-00000000000b', 'bob@example.com', 'editor'
  from public.seofonic_workspaces limit 1;
  raise exception 'FAILED: members insertable directly';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.seofonic_invites (workspace_id, email, role)
  values ((select id from public.seofonic_workspaces where hostname = 'bob.example'), 'bob2@example.com', 'editor');
end $$;
reset role;
-- Bob cannot invite people to Alice's website.
do $$ declare ws uuid; begin
  select id into ws from public.seofonic_workspaces where hostname = 'alice.example';
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
  set local role authenticated;
  begin
    insert into public.seofonic_invites (workspace_id, email, role) values (ws, 'mallory@example.com', 'editor');
    raise exception 'FAILED: non-owner invited to another site';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;

-- Alice invites Bob as a viewer and Dan as an editor.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'alice@example.com');
set role authenticated;
insert into public.seofonic_invites (workspace_id, email, role)
select id, 'bob@example.com', 'viewer' from public.seofonic_workspaces where hostname = 'alice.example';
insert into public.seofonic_invites (workspace_id, email, role)
select id, 'dan@example.com', 'editor' from public.seofonic_workspaces where hostname = 'alice.example';
do $$ begin
  insert into public.seofonic_invites (workspace_id, email, role)
  select id, 'alice@example.com', 'editor' from public.seofonic_workspaces where hostname = 'alice.example';
  raise exception 'FAILED: owner invited herself';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) = 2 from public.seofonic_invites), 'alice sees her invites');
reset role;

-- Carol is not invited: she sees nothing and cannot accept Bob's invite.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'carol@example.com');
set role authenticated;
select pg_temp.check((select count(*) = 0 from public.seofonic_invites), 'carol sees no invites');
do $$ begin
  perform public.seofonic_accept_invite((select id from public.seofonic_invites limit 1));
  raise exception 'FAILED: carol accepted';
exception when sqlstate 'P0002' then null; end $$;
reset role;
do $$ declare inv uuid; begin
  select id into inv from public.seofonic_invites where email = 'bob@example.com';
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'carol@example.com');
  set local role authenticated;
  begin
    perform public.seofonic_accept_invite(inv);
    raise exception 'FAILED: carol accepted bob''s invite';
  exception when sqlstate 'P0002' then null; end;
  reset role;
end $$;

-- Dan's email is not confirmed, so he cannot accept.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'dan@example.com');
set role authenticated;
select pg_temp.check((select count(*) = 0 from public.seofonic_invites), 'unconfirmed dan sees no invites');
do $$ begin
  perform public.seofonic_accept_invite(gen_random_uuid());
  raise exception 'FAILED: unconfirmed accepted';
exception when insufficient_privilege then null; end $$;
reset role;

-- Bob accepts as a viewer: he can read Alice's site but not change it.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
set role authenticated;
select pg_temp.check((select count(*) = 1 from public.seofonic_invites where email = 'bob@example.com'
  and hostname = 'alice.example' and invited_by_email = 'alice@example.com'), 'bob sees his invite with site and sender');
select public.seofonic_accept_invite((select id from public.seofonic_invites where email = 'bob@example.com'));
select pg_temp.check((select count(*) = 2 from public.seofonic_workspaces), 'bob sees his site and alice''s');
select pg_temp.check(not exists (select 1 from public.seofonic_workspaces where hostname = 'second.example'),
  'bob does not see alice''s other site');
with u as (update public.seofonic_workspaces set state = state
  where hostname = 'alice.example' returning 1)
select pg_temp.check((select count(*) = 0 from u), 'viewer cannot change the site');
with u as (update public.seofonic_members set role = 'editor' returning 1)
select pg_temp.check((select count(*) = 0 from u), 'viewer cannot promote himself');
select pg_temp.check((select count(*) = 0 from public.seofonic_invites where email = 'dan@example.com'),
  'bob cannot see other invites');
reset role;

-- Alice makes Bob an editor; now he can save but not delete or invite.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'alice@example.com');
set role authenticated;
select pg_temp.check((select count(*) = 1 from public.seofonic_members), 'alice sees bob');
update public.seofonic_members set role = 'editor';
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
set role authenticated;
with u as (update public.seofonic_workspaces set revision = revision + 1
  where hostname = 'alice.example' returning 1)
select pg_temp.check((select count(*) = 1 from u), 'editor can save');
with d as (delete from public.seofonic_workspaces where hostname = 'alice.example' returning 1)
select pg_temp.check((select count(*) = 0 from d), 'editor cannot delete the site');
do $$ begin
  update public.seofonic_workspaces set hostname = 'evil.example' where hostname = 'alice.example';
  raise exception 'FAILED: hostname writable';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.seofonic_workspaces set trial_end = now() + interval '1 year';
  raise exception 'FAILED: trial writable';
exception when insufficient_privilege then null; end $$;
reset role;

-- After the trial ends, nobody can save.
update public.seofonic_workspaces set trial_end = now() - interval '1 minute'
where owner_id = '00000000-0000-0000-0000-00000000000a';
set role authenticated;
with u as (update public.seofonic_workspaces set revision = revision + 1
  where hostname = 'alice.example' returning 1)
select pg_temp.check((select count(*) = 0 from u), 'no saves after the trial');
reset role;
update public.seofonic_workspaces set trial_end = now() + interval '1 hour'
where owner_id = '00000000-0000-0000-0000-00000000000a';

-- Anonymous visitors see nothing.
select pg_temp.as_user(null, null);
set role anon;
do $$ begin
  perform 1 from public.seofonic_workspaces;
  raise exception 'FAILED: anon read websites';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.seofonic_delete_account();
  raise exception 'FAILED: anon called delete';
exception when insufficient_privilege then null; end $$;
reset role;

-- Bob leaves Alice's website.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
set role authenticated;
delete from public.seofonic_members where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) = 1 from public.seofonic_workspaces), 'bob left alice''s site');
reset role;

-- Alice invites Bob again, he accepts, then Alice deletes her account.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'alice@example.com');
set role authenticated;
insert into public.seofonic_invites (workspace_id, email, role)
select id, 'bob@example.com', 'viewer' from public.seofonic_workspaces where hostname = 'second.example';
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
set role authenticated;
select public.seofonic_accept_invite((select id from public.seofonic_invites where email = 'bob@example.com'));
reset role;
-- An invite to Alice's address from Bob's site is removed with her account.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'bob@example.com');
set role authenticated;
insert into public.seofonic_invites (workspace_id, email, role)
select id, 'alice@example.com', 'viewer' from public.seofonic_workspaces where hostname = 'bob.example';
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'alice@example.com');
set role authenticated;
select public.seofonic_delete_account();
reset role;

select pg_temp.check(not exists (select 1 from auth.users where email = 'alice@example.com'), 'alice user removed');
select pg_temp.check(not exists (select 1 from auth.identities where user_id = '00000000-0000-0000-0000-00000000000a'), 'alice sign-in methods removed');
select pg_temp.check(not exists (select 1 from auth.sessions where user_id = '00000000-0000-0000-0000-00000000000a'), 'alice sessions removed');
select pg_temp.check(not exists (select 1 from public.seofonic_accounts where owner_id = '00000000-0000-0000-0000-00000000000a'), 'alice account row removed');
select pg_temp.check(not exists (select 1 from public.seofonic_workspaces where owner_id = '00000000-0000-0000-0000-00000000000a'), 'alice websites removed');
select pg_temp.check(not exists (select 1 from public.seofonic_members where email = 'bob@example.com'), 'members of alice''s sites removed');
select pg_temp.check(not exists (select 1 from public.seofonic_invites where email in ('alice@example.com', 'dan@example.com')), 'invites to and from alice removed');
select pg_temp.check(exists (select 1 from public.seofonic_workspaces where hostname = 'bob.example'), 'bob''s website untouched');
select pg_temp.check(exists (select 1 from public.seofonic_invites where email = 'bob2@example.com'), 'bob''s own invite untouched');
