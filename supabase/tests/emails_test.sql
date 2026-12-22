-- Email choices and the email log: each person reads and changes only their
-- own choices, nobody signed in can read the log or the recipient list, and
-- the server's list holds the owner and team of active websites only.
\set ON_ERROR_STOP 1
\o /dev/null
set client_min_messages = warning;

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
end $$;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon, service_role;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a7', 'gina@example.com', now()),
  ('00000000-0000-0000-0000-0000000000b7', 'hugo@example.com', now()),
  ('00000000-0000-0000-0000-0000000000c7', 'ivy@example.com', null);
insert into public.seofonic_accounts (owner_id) values ('00000000-0000-0000-0000-0000000000a7');
insert into public.seofonic_workspaces (id, owner_id, hostname, state) values
  ('00000000-0000-0000-0000-00000000aaa7', '00000000-0000-0000-0000-0000000000a7', 'gina.example',
   '{"organizationName":"Gina","websiteDomain":"https://gina.example","latestAudit":{},"businessProfile":[],"keywords":[]}');
insert into public.seofonic_members (workspace_id, user_id, email, role) values
  ('00000000-0000-0000-0000-00000000aaa7', '00000000-0000-0000-0000-0000000000b7', 'hugo@example.com', 'viewer'),
  ('00000000-0000-0000-0000-00000000aaa7', '00000000-0000-0000-0000-0000000000c7', 'ivy@example.com', 'editor');

-- Gina turns weekly reports off; the row is hers without naming her id.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
set role authenticated;
insert into public.seofonic_email_settings (weekly) values (false);
select pg_temp.check((select count(*) = 1 and not bool_or(weekly) from public.seofonic_email_settings), 'gina sees her choice');
update public.seofonic_email_settings set alerts = false;
do $$ begin
  insert into public.seofonic_email_settings (user_id, weekly) values ('00000000-0000-0000-0000-0000000000b7', false);
  raise exception 'FAILED: choice written for hugo';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.seofonic_email_log;
  raise exception 'FAILED: log readable when signed in';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.seofonic_email_recipients();
  raise exception 'FAILED: recipient list callable when signed in';
exception when insufficient_privilege then null; end $$;
reset role;

-- Hugo can't see Gina's choices.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b7');
set role authenticated;
select pg_temp.check((select count(*) = 0 from public.seofonic_email_settings), 'hugo sees no choices of gina');
update public.seofonic_email_settings set weekly = true;
reset role;
select pg_temp.check((select not weekly from public.seofonic_email_settings
  where user_id = '00000000-0000-0000-0000-0000000000a7'), 'hugo could not change gina');

-- The server's list: Gina (owner, weekly and alerts off) and Hugo (viewer,
-- all on); Ivy hasn't confirmed her email address, so she isn't on it.
set role service_role;
select pg_temp.check((select count(*) = 2 from public.seofonic_email_recipients()
  where workspace_id = '00000000-0000-0000-0000-00000000aaa7'), 'two recipients');
select pg_temp.check((select role = 'owner' and not weekly and monthly and not alerts
  from public.seofonic_email_recipients() where email = 'gina@example.com'
  and workspace_id = '00000000-0000-0000-0000-00000000aaa7'), 'gina choices applied');
select pg_temp.check((select role = 'viewer' and weekly and monthly and alerts
  from public.seofonic_email_recipients() where email = 'hugo@example.com'
  and workspace_id = '00000000-0000-0000-0000-00000000aaa7'), 'hugo defaults on');

-- The log takes each email once.
insert into public.seofonic_email_log (workspace_id, user_id, kind, key) values
  ('00000000-0000-0000-0000-00000000aaa7', '00000000-0000-0000-0000-0000000000b7', 'weekly', '2026-12-14');
insert into public.seofonic_email_log (workspace_id, user_id, kind, key) values
  ('00000000-0000-0000-0000-00000000aaa7', '00000000-0000-0000-0000-0000000000b7', 'weekly', '2026-12-14')
  on conflict do nothing;
select pg_temp.check((select count(*) = 1 from public.seofonic_email_log), 'one log row');
reset role;

-- An expired trial takes the website off the list.
update public.seofonic_workspaces set trial_end = now() - interval '1 minute';
set role service_role;
select pg_temp.check((select count(*) = 0 from public.seofonic_email_recipients()
  where workspace_id = '00000000-0000-0000-0000-00000000aaa7'), 'expired site has no recipients');
reset role;

-- Deleting a website removes its log; deleting a person removes their choices.
delete from public.seofonic_workspaces where id = '00000000-0000-0000-0000-00000000aaa7';
select pg_temp.check((select count(*) = 0 from public.seofonic_email_log), 'log removed with website');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a7';
select pg_temp.check((select count(*) = 0 from public.seofonic_email_settings), 'choices removed with person');
\o
\echo 'Email tests passed.'
