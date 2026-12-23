# Connecting SEO data

## Release

Apply the included Supabase migration before enabling OAuth. Only the backend service role can read this table. Check anon and authenticated roles have no privileges. Use the same Supabase project and server-side configuration for Vercel and the background worker. Deploy both versions together. A Vercel deployment alone does not update Trigger.dev.

## Search Console

1. Enable Search Console API in Google Cloud. Create a web OAuth client or reuse the Ads client ID and secret. Register exactly `https://www.seofonic.com/api/search-console/callback` and use that host for the workspace. Use a separate OAuth client for staging.
2. For a separate client set GSC_CLIENT_ID and GSC_CLIENT_SECRET. Generate a new GSC_ENCRYPTION_KEY once using `openssl rand -base64 32`. Store that same value in both secret stores. Never expose it in browser variables or logs. Replacing it requires reconnecting existing grants. The existing Supabase server secret is required.
3. As the workspace owner, verify DNS in Seofonic. Under Connections save the domain or URL prefix property belonging to the site. Connect Google using an account with access to the property. Consent is for webmasters.readonly only. Ads consent cannot substitute for Search Console.
4. Check access, refresh search data, then inspect Performance. Re-run a full check and verify that the background report uses the same property. Empty results can be legitimate. Disconnect removes the stored grant. Prior reports remain. To revoke Google authorization use Google Account permissions. Existing service-account access must be removed separately in Search Console.

## Google Analytics

Google Analytics 4 uses the same OAuth client and GSC_ENCRYPTION_KEY as Search Console, with its own scope (analytics.readonly), its own callback and its own table. Nothing new goes in Vercel or Trigger.dev.

1. Apply `supabase/migrations/20261223150000_analytics_connections.sql`. Only the service role can read the table.
2. In Google Cloud, in the project that owns the OAuth client, enable the Google Analytics Data API and the Google Analytics Admin API.
3. On the OAuth client, add the redirect URI `https://www.seofonic.com/api/analytics/callback` next to the Search Console one.
4. On the OAuth consent screen (Data access), add the scope `https://www.googleapis.com/auth/analytics.readonly`. It is a sensitive scope: until Google verifies the app, only test users listed on the consent screen can connect, and they see an "unverified app" warning. Submit the scope for verification before opening it to customers; the privacy policy already names Google Analytics data.
5. As the owner of a verified website, open Connections and press Connect Google Analytics. Seofonic lists only properties with a web stream on the website's domain, and reads the chosen one. Every report is filtered to hosts on that domain, so a property that measures several sites shows this one alone.
6. Refresh traffic data reads the last 28 finished days: channels, top 50 landing pages from organic search and top 50 from all channels, with sessions, engaged sessions, key events and revenue. Disconnect revokes the grant with Google and removes the stored copy and the saved report.

## Keyword research

Google Ads uses GOOGLE_ADS_CUSTOMER_ID, GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET and GOOGLE_ADS_REFRESH_TOKEN. GOOGLE_ADS_LOGIN_CUSTOMER_ID is optional for manager access. The default adapter is google_ads. Confirm project access and permitted use before enabling Keyword Planner for any production use. For crawl-only mode set SEO_KEYWORD_PROVIDER to off.

For DataForSEO set SEO_KEYWORD_PROVIDER to dataforseo, DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD. Use API credentials. Live overview requests are billable, including during background analysis. No automatic failover. Discovery sends public page phrases, and historical lookups use saved keywords. Queries are limited to 100 saved phrases per analysis. Organic difficulty comes only from a provider that supplies it.

Test an English target market in Keywords. Review the source and date, add a phrase and compare the exact market with the provider. Missing estimates stay blank. Unknown markets must never request global volumes.
