"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AuditReport } from "@/lib/types";
import { UrlForm } from "./UrlForm";
import { IconCheck } from "./IconCheck";
import { routes } from "./routes";

type State =
  | { kind: "idle" }
  | { kind: "loading"; url: string }
  | { kind: "error"; url: string; message: string }
  | { kind: "done"; report: AuditReport };

/** The 14 checks behind the score, in plain words. */
export const auditChecks = [
  "Secure connection (HTTPS)",
  "Page loads and can be indexed",
  "Page title length",
  "Search description length",
  "Canonical address",
  "One main heading",
  "Mobile viewport",
  "Image descriptions",
  "Structured data",
  "Real-visitor speed data",
  "AI search crawlers allowed",
  "Readable without JavaScript",
  "Business details for AI tools",
  "llms.txt file",
];

/**
 * Hero for the website audit page. The address form runs the free audit right
 * here and the report replaces the sample on the right. The home page form
 * links here as /website-health?url=..., which starts the check on arrival.
 */
export function AuditHero() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [initial, setInitial] = useState<string | undefined>();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const target = new URLSearchParams(window.location.search).get("url");
    if (target) {
      setInitial(target.replace(/^https?:\/\//i, "").replace(/\/+$/, ""));
      void run(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(address: string) {
    const url = /^https?:\/\//i.test(address.trim())
      ? address.trim()
      : "https://" + address.trim();
    setState({ kind: "loading", url });
    const query = new URLSearchParams({ url }).toString();
    window.history.replaceState(null, "", `?${query}#check`);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, saveToWorkspace: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({
          kind: "error",
          url,
          message: data.error ?? "We couldn’t check that address.",
        });
      } else {
        setState({ kind: "done", report: data.report });
      }
    } catch {
      setState({
        kind: "error",
        url,
        message: "The connection dropped before the check finished.",
      });
    }
  }

  return (
    <section
      className="hero hero--feature"
      id="check"
      aria-labelledby="hero-title"
    >
      <div className="container hero__inner">
        <div>
          <p className="label">Website audit</p>
          <h1 id="hero-title">
            Find what’s stopping search engines from understanding your page.
          </h1>
          <p className="hero__sub">
            A free check of 14 things that decide how search engines and AI
            tools read a page. You get a score out of 100 and the exact fix for every issue.
          </p>
          <div className="hero__form">
            <UrlForm
              key={initial ?? "empty"}
              defaultValue={initial}
              busy={state.kind === "loading"}
              onUrl={(url) => void run(url)}
            />
          </div>
          <p className="hero__alt">
            Want every tool?{" "}
            <Link href={routes.workspace}>Try the workspace for 7 days</Link>
          </p>
          <ul className="hero__checks" role="list">
            <li>
              <IconCheck /> No account or card
            </li>
            <li>
              <IconCheck /> Public pages only
            </li>
            <li>
              <IconCheck /> Doesn’t start a trial
            </li>
          </ul>
        </div>
        <div
          className="hero__tabs"
          aria-live="polite"
          aria-busy={state.kind === "loading"}
        >
          {state.kind === "idle" && <SampleReport />}
          {state.kind === "loading" && <Checking url={state.url} />}
          {state.kind === "error" && (
            <Problem url={state.url} message={state.message} />
          )}
          {state.kind === "done" && <Report report={state.report} />}
        </div>
      </div>
    </section>
  );
}

function SampleReport() {
  return (
    <>
      <div className="ui ui--lift">
        <div className="ui__summary">
          <span
            className="ring ring--lg"
            style={{ "--v": 72 } as CSSProperties}
          >
            <span>72</span>
          </span>
          <div>
            <strong>emberstreetbakery.com/delivery</strong>
            <p>12 of 14 checks scored · 3 things to fix</p>
          </div>
        </div>
        <ul className="ui__rows">
          <li className="ui__row">
            <span className="dot dot--high" aria-hidden="true" />
            <span className="ui__row-main">Page title is just “Delivery”</span>
            <span className="ui__row-meta">Title</span>
          </li>
          <li className="ui__row">
            <span className="dot dot--med" aria-hidden="true" />
            <span className="ui__row-main">
              4 of 9 images have no description
            </span>
            <span className="ui__row-meta">Images</span>
          </li>
          <li className="ui__row">
            <span className="dot dot--med" aria-hidden="true" />
            <span className="ui__row-main">
              No structured data for the business
            </span>
            <span className="ui__row-meta">Schema</span>
          </li>
          <li className="ui__row">
            <span className="dot dot--ok" aria-hidden="true" />
            <span className="ui__row-main">
              One main heading, secure connection
            </span>
            <span className="ui__row-meta">Passed</span>
          </li>
        </ul>
        <div className="audit-fix">
          <span className="ui__tile-label">Suggested fix</span>
          <p>“Sourdough and cake delivery in Leeds | Ember Street Bakery”</p>
        </div>
      </div>
      <p className="ui__caption">Sample report with example data.</p>
    </>
  );
}

function Checking({ url }: { url: string }) {
  return (
    <div className="ui ui--lift">
      <div className="ui__summary">
        <span className="ring ring--lg audit-pending" aria-hidden="true">
          <span>…</span>
        </span>
        <div>
          <strong className="ui__url">{url}</strong>
          <p>Reading the page and running 14 checks.</p>
        </div>
      </div>
      <ul className="ui__rows">
        {auditChecks.slice(0, 5).map((check) => (
          <li className="ui__row" key={check}>
            <span className="dot" aria-hidden="true" />
            <span className="ui__row-main">{check}</span>
            <span className="ui__row-meta">Checking</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Problem({ url, message }: { url: string; message: string }) {
  return (
    <div className="ui ui--lift" role="alert">
      <div className="ui__summary">
        <div>
          <strong className="ui__url">{url}</strong>
          <p>{message}</p>
        </div>
      </div>
      <div className="audit-fix">
        <p>
          Check the address is public and opens in a browser, then try again.
          Pages behind a login can’t be checked.
        </p>
      </div>
    </div>
  );
}

function Report({ report }: { report: AuditReport }) {
  const status = (s: AuditReport["checks"][number]["status"]) =>
    s === "pass" ? "Passed" : s === "fail" ? "Fix" : "Unavailable";
  const dot = (s: AuditReport["checks"][number]["status"]) =>
    s === "pass" ? "dot--ok" : s === "fail" ? "dot--high" : "";
  return (
    <div className="ui ui--lift audit-report">
      <div className="ui__summary">
        <span
          className="ring ring--lg"
          style={{ "--v": report.healthScore } as CSSProperties}
        >
          <span>{report.healthScore}</span>
        </span>
        <div>
          <strong className="ui__url">{report.url}</strong>
          <p>
            {report.knownChecksCount} of{" "}
            {report.knownChecksCount + report.unknownChecksCount} checks scored
            ·{" "}
            {report.issues.length === 0
              ? "nothing to fix"
              : `${report.issues.length} thing${report.issues.length === 1 ? "" : "s"} to fix`}
          </p>
        </div>
      </div>
      {report.issues.length > 0 && (
        <ul className="ui__rows audit-issues">
          {report.issues.map((issue) => (
            <li key={issue.id}>
              <strong>{issue.title}</strong>
              <p>{issue.fix}</p>
            </li>
          ))}
        </ul>
      )}
      <details className="audit-evidence">
        <summary>
          See all {report.checks.length} checks
          {report.unknownChecksCount > 0 &&
            ` · unavailable checks don’t count toward the score`}
        </summary>
        <ul className="ui__rows">
          {report.checks.map((check) => (
            <li className="ui__row audit-check" key={check.id}>
              <span className={`dot ${dot(check.status)}`} aria-hidden="true" />
              <span>
                <span className="audit-check__name">{check.label}</span>
                <span className="audit-check__evidence">{check.evidence}</span>
              </span>
              <span className="ui__row-meta">{status(check.status)}</span>
            </li>
          ))}
        </ul>
      </details>
      <div className="ui__actions">
        <Link
          className="ui__btn ui__btn--go"
          href={`${routes.workspace}?view=audit`}
        >
          Track fixes in the workspace
        </Link>
      </div>
    </div>
  );
}
