# AI search visibility pilot

The trial workspace opens the monitor at `/app?view=answers`. The registered website supplies the brand and domain, and saved business competitors fill the competitor list. Enter a product category and customer goal to generate five discovery questions, or write your own. Nothing is preset for any particular business. Manual reviews run in the browser and never enter scan scores.

## Run a baseline

Set the server environment variables `OPENAI_API_KEY` and `SEO_SCAN_TOKEN`. Generate a random operator code of at least 24 characters. Keep the provider key on the server. The operator enters only the separate code in the workspace. Optional `SEO_SCAN_MODEL` defaults to `gpt-5-mini`. Redeploy after changing settings. Do not distribute the operator code to trial customers. This limited pilot needs quotas and automated scheduling before self-service launch.

1. Review the business, competitors and questions. Each scan submits one to five distinct unbranded questions as independent OpenAI Responses API requests, with web search required and a maximum of two tool calls per request. Provider charges apply. Only send public information.
2. Open each answer and inspect the citation links. Check the content of the page against the claim before suggesting an edit. A link alone does not prove that the source supports the claim.
3. Export the evidence. The ten most recent completed scans are saved to your private workspace. Sign out on shared computers.
4. Compare repeat scans using the same wording, model, target, language and question set. Check missing rows before comparing. The current pilot is on demand and has no recurring schedule or model-independent coverage.

## Measurement

The denominator is the count of usable completed answers with a completed web search. Exclude failed, incomplete and empty answers. A completed answer with no citations counts as an answer without a citation. If none complete there is no estimate.

- Visibility counts answers naming the target in the prose. Match a case-insensitive whole name after removing source annotations, URLs and domain strings. Repetition counts once. This metric includes negative mentions.
- Citation rate counts answers with one or more provider URL citations to the target hostname. Ignore a leading www. Other subdomains, unannotated links and pages merely consulted do not count. Customer sites hosted on subdomains of the target are therefore excluded.
- Competitor mentions use the same text rule. Check ambiguous names manually. The pilot does not infer endorsement or personalised consumer search position.

Run `npm test` and `npm run build` before deploying.

## AI-readiness checks in the website audit

Every audit (`/api/audit`, onboarding and the website health page) also fetches `/robots.txt` and `/llms.txt` from the page's origin and scores four AI checks (category `ai`):

- **AI search crawlers allowed** (weight 12): robots.txt is evaluated per RFC 9309 for Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot and Perplexity-User. Any of them blocked from the page fails. Training-only crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, meta-externalagent) are listed in the evidence but not scored, because blocking them is a business choice. A missing robots.txt allows everything; a 5xx or failed fetch is unknown.
- **Content readable without JavaScript** (weight 12): at least 80 words of visible text and an H1 in the raw HTML, and no empty app container (`#root`, `#__next`, `#app`, ...).
- **Organization schema** (weight 8): JSON-LD declares an Organization, LocalBusiness (or subtype) or Person entity. A missing `sameAs` raises a low-severity issue. The existing JSON-LD check now also fails on invalid JSON and lists the types found.
- **llms.txt** (weight 3): a Markdown file with an H1 title. HTML fallbacks fail. Few engines confirm they read it, so it is low weight.
