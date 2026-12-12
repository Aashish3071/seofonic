# AI search visibility pilot

The trial workspace opens the monitor at `/app?view=answers`. The registered website supplies the initial brand and domain. StacksGPT has preset test questions. Manual reviews run in the browser and never enter scan scores.

## Run a baseline

Set the server environment variables `OPENAI_API_KEY` and `SEO_SCAN_TOKEN`. Generate a random operator code of at least 24 characters. Keep the provider key on the server. The operator enters only the separate code in the workspace. Optional `SEO_SCAN_MODEL` defaults to `gpt-5-mini`. Redeploy after changing settings. Do not distribute the operator code to trial customers. This limited pilot needs quotas and automated scheduling before self-service launch.

1. Review the business, competitors and questions. Each scan submits one to five distinct unbranded questions as independent OpenAI Responses API requests, with web search required and a maximum of two tool calls per request. Provider charges apply. Only send public information.
2. Open each answer and inspect the citation links. Check the content of the page against the claim before suggesting an edit. A link alone does not prove that the source supports the claim.
3. Export the evidence. The ten most recent completed scans are saved to your private workspace. Sign out on shared computers.
4. Compare repeat scans using the same wording, model, target, language and question set. Check missing rows before comparing. The current pilot is on demand and has no recurring schedule or model-independent coverage.

## Measurement

The denominator is the count of usable completed answers with a completed web search. Exclude failed, incomplete and empty answers. A completed answer with no citations counts as an answer without a citation. If none complete there is no estimate.

- Visibility counts answers naming the target in the prose. Match a case-insensitive whole name after removing source annotations, URLs and domain strings. Repetition counts once. This metric includes negative mentions.
- Citation rate counts answers with one or more provider URL citations to the target hostname. Ignore a leading www. Other subdomains, unannotated links and pages merely consulted do not count. Customer sites hosted under stacksgpt.com are therefore excluded.
- Competitor mentions use the same text rule. Check ambiguous names manually. The pilot does not infer endorsement or personalised consumer search position.

Run `npm test` and `npm run build` before deploying.
