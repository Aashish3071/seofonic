-- A user who signed up before the accounts change, with one website.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@example.com', now());
insert into auth.identities (user_id, provider) values
  ('00000000-0000-0000-0000-00000000000a', 'email');
insert into auth.sessions (user_id) values
  ('00000000-0000-0000-0000-00000000000a');
insert into public.seofonic_workspaces (owner_id, hostname, trial_end, state) values
  ('00000000-0000-0000-0000-00000000000a', 'alice.example', now() + interval '100 hours',
   '{"organizationName":"Alice","websiteDomain":"https://alice.example","latestAudit":null,"businessProfile":[],"keywords":[]}');
