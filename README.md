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
2. Copy `.env.example` to `.env.local` and add your keys (`GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`, Google Ads Explorer credentials, Search Console credentials).
3. Run tests and start the dev server:
   ```bash
   npm test
   npm run dev
   ```
