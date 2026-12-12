"use client";
import { useState, useEffect, type ReactNode } from "react";
import { ManualReview } from "./ManualReview";
import {
  pilot,
  discovery,
  projectSchema,
  summarize,
  type Evidence,
  type Scan,
} from "@/lib/visibility";
import { hostName } from "@/lib/answers";

function Answer({ row }: { row: Evidence }) {
  const items: ReactNode[] = [];
  let cursor = 0;
  for (const [i, c] of [...row.citations]
    .sort((a, b) => a.start - b.start)
    .entries()) {
    if (c.start >= cursor) items.push(row.text.slice(cursor, c.start));
    items.push(
      <a key={i} href={c.url} target="_blank" rel="noopener noreferrer">
        {" "}
        [{i + 1} · {hostName(c.url)}]{" "}
      </a>,
    );
    cursor = Math.max(cursor, c.end);
  }
  return (
    <p className="answerBody">
      {items}
      {row.text.slice(cursor)}
    </p>
  );
}
function NextStep({ row }: { row: Evidence }) {
  if (row.cited)
    return (
      <>
        Check that the cited page supports the answer. Verify prices,
        availability and dates.
      </>
    );
  if (row.mentioned)
    return (
      <>
        Your name appears without a direct citation. Check which sources support
        the claim and make the corresponding facts clear on your own page.
      </>
    );
  return (
    <>
      Compare your page with the cited material. Look for an unanswered question
      about cost, eligibility or how the service works.
    </>
  );
}
function Report({ scan }: { scan: Scan }) {
  const score = summarize(scan.rows);
  const counts = new Map<string, number>();
  scan.rows.forEach((r) =>
    new Set(r.citations.map((c) => hostName(c.url))).forEach((s) =>
      counts.set(s, (counts.get(s) ?? 0) + 1),
    ),
  );
  return (
    <section className="sheet">
      <small>
        OpenAI web search ·{" "}
        {new Date(scan.date).toLocaleString("en-GB", { timeZone: "UTC" })} UTC
      </small>
      <h2>
        {scan.project.brand} · {scan.project.domain}
      </h2>
      <div className="scoreRow">
        <div>
          Visibility<strong>{score.visibility}%</strong>
          {scan.rows.filter((r) => r.mentioned).length} of {score.n} answers
        </div>
        <div>
          Citation rate<strong>{score.citation}%</strong>
          {scan.rows.filter((r) => r.cited).length} of {score.n} answers
        </div>
        <div>
          Coverage
          <strong>
            {score.n}/{scan.project.prompts.length}
          </strong>
          questions answered
        </div>
      </div>
      <p>
        This sample measures mentions and citations, including critical
        mentions. It cannot establish market share or recommendation quality.
      </p>
      {scan.failed.map((q) => (
        <p key={q}>Excluded incomplete answer · {q}</p>
      ))}
      {scan.project.competitors.trim() && (
        <>
          <h3>Competitor mentions</h3>
          <p>
            {Array.from(
              new Set(
                scan.project.competitors
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              ),
            )
              .map(
                (name) =>
                  name +
                  " (" +
                  scan.rows.filter((row) => row.others.includes(name)).length +
                  "/" +
                  score.n +
                  ")",
              )
              .join(" · ")}
          </p>
        </>
      )}
      <h3>Cited sites</h3>
      <p>
        {[...counts]
          .sort((a, b) => b[1] - a[1])
          .map(([host, n]) => host + " (" + n + ")")
          .join(" · ") || "No citations returned"}
      </p>
      <h3>Inspect answers</h3>
      {scan.rows.map((row) => (
        <details key={row.id}>
          <summary>
            {row.prompt}
            <small>
              {row.mentioned ? "Mentioned" : "No mention"} ·{" "}
              {row.cited ? "Website cited" : "No direct citation"}
            </small>
          </summary>
          <Answer row={row} />
          <small>
            {row.model} · {row.id}
          </small>
          <p>
            Other brands tracked here ·{" "}
            {row.others.join(", ") || "None mentioned"}
          </p>
          <h4>Next step</h4>
          <NextStep row={row} />
        </details>
      ))}
      <a
        download="seofonic-visibility.json"
        href={
          "data:application/json;charset=utf-8," +
          encodeURIComponent(JSON.stringify(scan, null, 2))
        }
      >
        Download evidence
      </a>
    </section>
  );
}
const storage = "seofonic:visibility:v1";
const starter = discovery(pilot.category, pilot.feature).join("\n");
export function AnswerReview({ enabled }: { enabled: boolean }) {
  const [manual, mode] = useState(false);
  const [site, setSite] = useState(pilot);
  const [questions, setQuestions] = useState(starter);
  const [history, setHistory] = useState<Scan[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [audit, setAudit] = useState<{
    url: string;
    healthScore: number;
    issues: { title: string }[];
  } | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) || "[]") as Scan[];
      if (saved.length) {
        setHistory(saved);
        const { prompts, ...profile } = saved[0].project;
        setSite({ ...pilot, ...profile });
        setQuestions(prompts.join("\n"));
      }
    } catch {
      setError("Saved history is unavailable.");
    }
  }, []);
  async function run(check: boolean) {
    setError("");
    const project = projectSchema.safeParse({
      ...site,
      prompts: questions
        .split("\n")
        .map((q) => q.trim())
        .filter(Boolean),
    });
    if (!check && !project.success) {
      setError(
        "Enter a valid brand, domain and up to five different questions without your brand name.",
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(check ? "/api/audit" : "/api/visibility", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(!check ? { Authorization: "Bearer " + code } : {}),
        },
        body: JSON.stringify(
          check ? { url: site.domain, saveToWorkspace: false } : project.data,
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not run this check.");
        return;
      }
      if (check) {
        setAudit(data.report);
        return;
      }
      const next = [data as Scan, ...history].slice(0, 10);
      setHistory(next);
      try {
        localStorage.setItem(storage, JSON.stringify(next));
      } catch {
        setError("Storage full. Download the evidence before leaving.");
      }
    } catch {
      setError("Request interrupted. No score recorded.");
    } finally {
      setBusy(false);
      setCode("");
    }
  }
  return (
    <div className="monitor">
      <div className="chartSwitch">
        {["Visibility monitor", "Check pasted answer"].map((label, i) => (
          <button
            key={label}
            aria-pressed={manual === !!i}
            onClick={() => mode(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      {manual ? (
        <ManualReview />
      ) : (
        <>
          <section className="sheet">
            <h2>Search visibility pilot</h2>
            <p>
              Start with StacksGPT or enter a different business. Only the
              questions go to the search model. Leave your brand out of them.
            </p>
            <fieldset disabled={busy}>
              <div className="profileFields">
                {(
                  [
                    ["brand", "Brand"],
                    ["domain", "Website domain"],
                    ["competitors", "Competitors, separated by commas"],
                    ["category", "Product category"],
                    ["feature", "Customer goal"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <input
                      value={site[field]}
                      onChange={(e) => {
                        setSite({ ...site, [field]: e.target.value });
                        setAudit(null);
                      }}
                    />
                  </label>
                ))}
              </div>
              <button
                className="subAction"
                onClick={() =>
                  setQuestions(
                    discovery(site.category, site.feature).join("\n"),
                  )
                }
              >
                Generate five questions
              </button>
              <label>
                Discovery questions · one per line
                <textarea
                  rows={6}
                  value={questions}
                  onChange={(e) => setQuestions(e.target.value)}
                />
              </label>
              {enabled ? (
                <label>
                  Operator code
                  <input
                    type="password"
                    autoComplete="off"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </label>
              ) : (
                <p>
                  Live AI scans are awaiting provider setup. You can audit the
                  website or check a pasted answer.
                </p>
              )}
              <div className="scanActions">
                <button disabled={!enabled || !code} onClick={() => run(false)}>
                  Run AI scan
                </button>
                <button onClick={() => run(true)}>Audit website</button>
              </div>
            </fieldset>
            {busy && <p role="status">Checking results…</p>}
            {error && <p role="alert">{error}</p>}
            {audit && (
              <div className="auditResult">
                <h3>Website audit · {audit.healthScore}/100</h3>
                {audit.url}
                {audit.issues.map((i) => (
                  <p key={i.title}>{i.title}</p>
                ))}
                <small>Website health is separate from AI visibility.</small>
              </div>
            )}
            <details>
              <summary>How we measure visibility</summary>A completed web search
              answer counts once if it names the brand in the text and once
              separately if it cites the website. Only provider citations to the
              exact domain or its www address count. Missing and failed answers
              are excluded. The model can give different answers on repeat runs.
            </details>
          </section>
          {history.length === 0 ? (
            <div className="sheet">
              <h2>No AI baseline yet</h2>
              <p>
                Successful scans will show mention and citation rates, sources
                and the original answers. Manual checks stay separate.
              </p>
            </div>
          ) : (
            <>
              <p>
                Last ten scans on this browser.{" "}
                <button
                  className="subAction"
                  onClick={() => {
                    if (confirm("Clear saved scans in this browser?")) {
                      localStorage.removeItem(storage);
                      setHistory([]);
                    }
                  }}
                >
                  Clear history
                </button>
              </p>
              {history.map((scan, i) => (
                <Report key={scan.date + i} scan={scan} />
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
