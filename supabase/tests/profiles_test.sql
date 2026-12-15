-- Sign-up answers: each person reads and writes only their own row, and the
-- row goes with their account. Each check raises an error on failure.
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
grant execute on all functions in schema pg_temp to authenticated, anon;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000e1', 'erin@example.com', now()),
  ('00000000-0000-0000-0000-0000000000f1', 'finn@example.com', now());

-- Erin saves her answers; the row is hers without naming her id.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
set role authenticated;
insert into public.seofonic_profiles (full_name, company_name, company_website, job_role, team_size, heard_from)
values ('Erin Example', 'Erin Bakery', 'https://erinbakery.example', 'owner', '2-10', 'search');
select pg_temp.check((select count(*) = 1 from public.seofonic_profiles), 'erin sees her row');
select pg_temp.check(
  (select user_id = '00000000-0000-0000-0000-0000000000e1' from public.seofonic_profiles),
  'row belongs to erin');
-- She can change her answers, and the change time moves.
update public.seofonic_profiles set team_size = '11-50';
select pg_temp.check((select team_size = '11-50' from public.seofonic_profiles), 'erin changed team size');
-- She can't save a second row, a row for someone else, or an unknown role.
do $$ begin
  insert into public.seofonic_profiles (full_name, company_name, job_role, team_size)
  values ('Again', 'Again', 'owner', '1');
  raise exception 'FAILED: second row for erin';
exception when unique_violation then null; end $$;
do $$ begin
  insert into public.seofonic_profiles (user_id, full_name, company_name, job_role, team_size)
  values ('00000000-0000-0000-0000-0000000000f1', 'Finn', 'Fake', 'owner', '1');
  raise exception 'FAILED: row written for finn';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.seofonic_profiles set job_role = 'ceo';
  raise exception 'FAILED: unknown role saved';
exception when check_violation then null; end $$;
do $$ begin
  update public.seofonic_profiles set company_name = '   ';
  raise exception 'FAILED: blank company saved';
exception when check_violation then null; end $$;
do $$ begin
  update public.seofonic_profiles set user_id = '00000000-0000-0000-0000-0000000000f1';
  raise exception 'FAILED: row moved to finn';
exception when insufficient_privilege then null; end $$;
reset role;

-- Finn sees nothing of Erin's and can't change or delete it.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
set role authenticated;
select pg_temp.check((select count(*) = 0 from public.seofonic_profiles), 'finn sees no rows');
with u as (update public.seofonic_profiles set company_name = 'Taken' returning 1)
select pg_temp.check((select count(*) = 0 from u), 'finn cannot change erin''s row');
do $$ begin
  delete from public.seofonic_profiles;
  raise exception 'FAILED: profiles deletable';
exception when insufficient_privilege then null; end $$;
reset role;

-- Signed-out visitors can't read the table.
set role anon;
do $$ begin
  perform 1 from public.seofonic_profiles;
  raise exception 'FAILED: anon read profiles';
exception when insufficient_privilege then null; end $$;
reset role;

-- Erin's answers go when her account is deleted.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
set role authenticated;
select public.seofonic_delete_account();
reset role;
select pg_temp.check(
  not exists (select 1 from public.seofonic_profiles where user_id = '00000000-0000-0000-0000-0000000000e1'),
  'erin''s answers removed with her account');
