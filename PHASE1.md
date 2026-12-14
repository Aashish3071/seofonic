# Private workspace rollout

The Seofonic project uses Supabase Auth and Postgres. The default configuration contains only its URL and publishable key. The server sends each confirmed user's session to PostgREST. No service-role key is used. For an isolated environment, set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY and apply the migration to that environment.

## Authentication

- Set the Supabase Auth site URL to https://www.seofonic.com and allow the exact callback https://www.seofonic.com/auth/callback. Set SITE_URL to that origin in production. For a trusted preview set its own SITE_URL and allow its exact callback. The local default is http://localhost:3000/auth/callback.
- Email and password registration requires email confirmation. Passwordless sign-in supports the standard confirmation link and optional numeric email codes. Open links in the initiating browser. Verify both email templates and configure transactional SMTP for external customers.
- Google is optional. Configure the provider and its Google OAuth client in Supabase before setting GOOGLE_SIGN_IN=true. Do not put provider secrets in browser code.

## Access model

Each confirmed account can create one owner-only project. The 168-hour trial starts at the first successful homepage import. A public homepage can be audited without proof of ownership. The DNS TXT challenge is read live. No third-party publishing or private analytics access is granted. DNS failure leaves the website unverified.

Workspace JSON contains editable project data, including the last ten scans. It must never be trusted for billing, verification, roles or quotas. The database owns the account, site, deadline and challenge. Row policies allow an owner to read their own record and block writes after trial expiry. The app also gates workspace views and API access after expiry. Concurrent updates check the revision and stale tabs must reload. No legacy shared data is imported.

## Checks

Run npm test, npm run build, then npm run test:content. For the browser regression, use two dedicated confirmed test users with fresh workspaces. The test registers a public website you choose, reads its homepage, edits a profile and saves a keyword. It does not publish or modify that website. Set SF_TEST_SITE_NAME and SF_TEST_SITE_URL to that business name and website. Set SF_TEST_EMAIL_1, SF_TEST_PASSWORD_1, SF_TEST_EMAIL_2 and SF_TEST_PASSWORD_2 in the test process only. Run the built app on 127.0.0.1 port 3100 and run python scripts/test-private-workspace.py with Playwright and Chromium installed. CHROMIUM_PATH is optional. Remove the dedicated users after testing. Deleting them cascades to their own workspace rows.
