# StrataRank — Evidence-Backed AI SEO Agent (V1.0)

StrataRank is a multi-tenant B2B SaaS platform that researches, plans, drafts, QA-verifies, publishes, and monitors organic search optimization with human oversight.

## Core Capabilities Implemented

- **SSRF-Safe Live Crawler & Technical Audit (`/api/audit`)**: Validates DNS & IPv4/IPv6 ranges on every request and redirect, parses HTML with Cheerio, and computes a transparent weighted health score (unknown checks are excluded, never marked passed).
- **AI-Readiness Checks**: Every audit also checks robots.txt access for AI search crawlers, readable content without JavaScript, Organization schema and llms.txt (see `AI-SEO.md`).
- **Verified Business Profile (FR-002)**: Distinguishes `verified` facts (with source URL evidence) from `assumed` fields.
- **Keyword Opportunity Engine (`/api/keywords`)**: Implements the FR-005 Opportunity Score (`Demand 20% + Business Relevance 30% + Intent Value 20% + Ranking Feasibility 20% + Content Gap 10%`), tail/intent classification, and confidence flags without substituting advertiser competition for organic difficulty.
- **Independent Content QA Gate (`/api/content/qa`)**: Scores drafts across 6 weighted dimensions (`Factual Evidence 25%`, `Intent 20%`, `Originality 20%`, `Relevance 15%`, `Readability 10%`, `On-Page SEO 10%`) with an `85/100` pass threshold and hard-fail blocks for missing sources.
- **11-Module Workspace (`/app`)**: `Overview`, `AI Agent`, `Audit`, `Keywords`, `Competitors`, `Content`, `Calendar`, `Tasks`, `Analytics`, `Integrations`, and `Settings`.
- **Landing Page & BRD/PRD Pricing (`/`)**: Free (`$0/mo`), Starter (`$19/mo`), Growth (`$39/mo`), and Agency (`$99/mo`).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your keys (`FREEMODEL_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`, Google Ads Explorer credentials, Search Console credentials).
3. Run tests and start the dev server:
   ```bash
   npm test
   npm run dev
   ```

## AI writing with FreeModel

Briefs, drafts, the AI agent and the analysis's suggested titles can run on a [FreeModel](https://freemodel.in) key, which reaches several vendors' models through one OpenAI-style endpoint. Set `FREEMODEL_API_KEY` in Vercel and redeploy. When `AI_PROVIDER` is empty, FreeModel is used first; set `AI_PROVIDER=freemodel` to use it alone.

`FREEMODEL_MODEL` is an optional comma-separated list of model ids, tried in order (default `gemini-4-hydrogen,gpt-6.2-astra`). A model that isn't on the key's plan, an exhausted allowance, an error or an empty answer moves on to the next one. `FREEMODEL_BASE_URL` defaults to `https://freemodel.in/v1`.

AI answer sampling (rules A4 and A5) and the visibility pilot still use `GEMINI_API_KEY` and `OPENAI_API_KEY`, because they measure what Gemini and ChatGPT themselves answer.

## Competitors (FR-006)

The Competitors tab tracks up to five competitors per website, each marked as competing for the sale (a business) or for the click (a guide, directory or blog). Compare reads up to 15 of a competitor's public pages with the same whole-site check (robots.txt respected, no speed lookup) and compares them with this website's latest check: page topics from each page's main heading or title, which of them this website has a page on, structure measures and schema types. A topic gap can be saved as a keyword, which puts it in the 30-day plan. Competitors are saved in the workspace; no database change is needed.

"Who ranks for your keywords" lists the sites in Google's top 10 for up to five saved keywords, from DataForSEO's live search results. It stays off until `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` are set in Vercel, and runs only when someone presses the button: each keyword is one paid request. Daily attempts share the `competitors` limit (`SEO_LIMIT_COMPETITORS`, default 12 per website).

## Seofonic's own crawler (background job)

The whole-site check has two parts. The quick check (`src/lib/crawler/site.ts`) reads up to 25 pages inside the `/api/site-check` request. Seofonic's own crawler (`src/lib/crawler/deep.ts`, built on Crawlee) reads up to 100 pages, respects robots.txt, fetches pages over plain HTTP first and opens a headless Chromium (Playwright) only for pages that show their content with JavaScript. A browser can't run inside a Vercel function, so the crawler runs as a [Trigger.dev](https://trigger.dev) task (`src/trigger/crawl-site.ts`) and saves its result to the workspace with the Supabase secret key.

It stays off until `TRIGGER_SECRET_KEY` is set in Vercel. To switch it on:

1. The Trigger.dev project is `proj_qxdmygtqkymvgnjtcwfs` (set in `trigger.config.ts`). Copy its production secret key.
2. In Trigger.dev's environment variables, set `SUPABASE_SECRET_KEY` (and optionally `CRUX_API_KEY`, `PAGESPEED_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_JSON`, an AI key) so the job can save and run the analysis.
3. Deploy the job: connect this repo with Trigger.dev's GitHub app (production branch `main`), or run `npx trigger.dev@latest deploy`. For a local test run, `npx trigger.dev@latest login` then `npx trigger.dev@latest dev`.
4. Set `TRIGGER_SECRET_KEY` in Vercel and redeploy.

With Trigger.dev's Vercel integration connected, each Vercel deploy also deploys the crawl job, Trigger.dev writes `TRIGGER_SECRET_KEY` into Vercel, and Vercel's variables are copied into Trigger.dev before each build. Steps 3 and 4 then come down to one new Vercel deploy.

Tests: `npm test` runs the crawler against a small local website. With `CHROMIUM_PATH` pointing at a Chromium build, the browser part runs too.
