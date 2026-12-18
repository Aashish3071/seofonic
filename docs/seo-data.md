# Connecting SEO data

## Release

Apply the included Supabase migration before enabling OAuth. Only the backend service role can read this table. Check anon and authenticated roles have no privileges. Use the same Supabase project and server-side configuration for Vercel and the background worker. Deploy both versions together. A Vercel deployment alone does not update Trigger.dev.

## Search Console

1. Enable Search Console API in Google Cloud. Create a web OAuth client or reuse the Ads client ID and secret. Register exactly `https://www.seofonic.com/api/search-console/callback` and use that host for the workspace. Use a separate OAuth client for staging.
2. For a separate client set GSC_CLIENT_ID and GSC_CLIENT_SECRET. Generate a new GSC_ENCRYPTION_KEY once using `openssl rand -base64 32`. Store that same value in both secret stores. Never expose it in browser variables or logs. Replacing it requires reconnecting existing grants. The existing Supabase server secret is required.
3. As the workspace owner, verify DNS in Seofonic. Under Connections save the domain or URL prefix property belonging to the site. Connect Google using an account with access to the property. Consent is for webmasters.readonly only. Ads consent cannot substitute for Search Console.
4. Check access, refresh search data, then inspect Performance. Re-run a full check and verify that the background report uses the same property. Empty results can be legitimate. Disconnect removes the stored grant. Prior reports remain. To revoke Google authorization use Google Account permissions. Existing service-account access must be removed separately in Search Console.

## Keyword research

Google Ads uses GOOGLE_ADS_CUSTOMER_ID, GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET and GOOGLE_ADS_REFRESH_TOKEN. GOOGLE_ADS_LOGIN_CUSTOMER_ID is optional for manager access. The default adapter is google_ads. Confirm project access and permitted use before enabling Keyword Planner for any production use. For crawl-only mode set SEO_KEYWORD_PROVIDER to off.

For DataForSEO set SEO_KEYWORD_PROVIDER to dataforseo, DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD. Use API credentials. Live overview requests are billable, including during background analysis. No automatic failover. Discovery sends public page phrases, and historical lookups use saved keywords. Queries are limited to 100 saved phrases per analysis. Organic difficulty comes only from a provider that supplies it.

Test an English target market in Keywords. Review the source and date, add a phrase and compare the exact market with the provider. Missing estimates stay blank. Unknown markets must never request global volumes.
