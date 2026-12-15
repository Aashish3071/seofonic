# Private workspace rollout

The Seofonic project uses Supabase Auth and Postgres. The default configuration contains only its URL and publishable key. The server sends each confirmed user's session to PostgREST. No service-role key is used. For an isolated environment, set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY and apply the migration to that environment.

## Authentication

- Set the Supabase Auth site URL to https://www.seofonic.com and allow the exact callback https://www.seofonic.com/auth/callback. Set SITE_URL to that origin in production. For a trusted preview set its own SITE_URL and allow its exact callback. The local default is http://localhost:3000/auth/callback.
- Email and password registration requires email confirmation. Passwordless sign-in supports the standard confirmation link and optional numeric email codes. Open links in the initiating browser. Verify both email templates and configure transactional SMTP for external customers.
- Google is optional and stays hidden until GOOGLE_SIGN_IN=true. To turn it on: in Google Cloud, set up the OAuth consent screen and create an OAuth client of type Web application with the authorized redirect URI https://imgnwowkctjfspwujhza.supabase.co/auth/v1/callback (and https://www.seofonic.com as an authorized JavaScript origin). In Supabase, open Authentication > Sign In / Providers > Google, enable it and paste that client's ID and secret. Then set GOOGLE_SIGN_IN=true in Vercel and redeploy. Do not put provider secrets in browser code or in this repository.
- Password reset sends Supabase's Reset password email. Its link must reach https://www.seofonic.com/auth/callback (already allowed), and it lands on /app/account where a new password can be saved. Check the Reset password email template.

## Access model

Apply supabase/migrations/202612150001_accounts.sql after the first migration, before deploying the matching code. It is safe to apply first: the older code keeps working.

- An account owns its trial clock (seofonic_accounts.trial_end, 168 hours from its first website) and its website allowance (site_limit, 1 by default, matching the trial). Adding or deleting websites never restarts the trial. Raise site_limit for an account in the database until billing exists.
- Each website has one owner. The owner can invite people by email as editor (can change the workspace) or viewer (read only). Invitations last 14 days; the invited person accepts on /app/account after signing in with that confirmed address. No invitation email is sent yet.
- Row policies decide access: owners and members read; owners and editors save while the trial is active; only owners invite, change roles, remove members, verify the domain or delete the website. Members can leave. Other accounts see nothing.
- A public homepage can be audited without proof of ownership. The DNS TXT challenge is read live. No third-party publishing or private analytics access is granted. DNS failure leaves the website unverified.
- Workspace JSON contains editable project data, including the last ten scans. It must never be trusted for billing, verification, roles or quotas. The database owns the account, site, deadline, roles and challenge. The app also gates workspace views and API access after expiry and for viewers. Concurrent updates check the revision and stale tabs must reload.
- /api/account/export downloads the account's data as JSON. Deleting an account calls seofonic_delete_account(), which deletes the Supabase auth user; that cascades to the account row, every website it owns with their members and invitations, its memberships elsewhere and invitations it sent, and removes invitations sent to its address. Supabase's own logs and backups follow Supabase's retention.

## Checks

Run npm test, npm run build, then npm run test:content. To test the database rules, run sh supabase/tests/run.sh against a throwaway local PostgreSQL (PGHOST, PGPORT and PGUSER set); it applies both migrations with a stand-in auth schema and checks cross-account access, roles, trial and deletion. For the browser regression, use two dedicated confirmed test users with fresh workspaces. The test registers a public website you choose, reads its homepage, edits a profile and saves a keyword. It does not publish or modify that website. Set SF_TEST_SITE_NAME and SF_TEST_SITE_URL to that business name and website. Set SF_TEST_EMAIL_1, SF_TEST_PASSWORD_1, SF_TEST_EMAIL_2 and SF_TEST_PASSWORD_2 in the test process only. Run the built app on 127.0.0.1 port 3100 and run python scripts/test-private-workspace.py with Playwright and Chromium installed. CHROMIUM_PATH is optional. Remove the dedicated users after testing. Deleting them cascades to their own workspace rows.
