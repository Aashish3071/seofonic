"use client";

import { visibleCrawl } from "@/lib/crawler/lifecycle";
import { KeywordDiscovery } from "./KeywordDiscovery";
import { KeywordGroups } from "./KeywordGroups";
import { AnswerReview } from "./AnswerReview";
import { Dashboard } from "./Dashboard";
import { ActionsModule } from "./ActionsModule";
import { ConnectionsModule, PerformanceModule, SitePages } from "./EngineModules";
import { CalendarModule, ContentModule } from "./ContentModules";
import { CompetitorsModule } from "./CompetitorsModule";
import type { SourceState } from "@/lib/engine/model";
import { dueForRerun } from "@/lib/engine/schedule";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MessagesSquare,
  BarChart3,
  Bot,
  Calendar,
  FileText,
  Globe,
  ListChecks,
  LayoutDashboard,
  Plug,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { BrandLogo } from "../BrandLogo";
import {
  AgentModule,
  AuditModule,
  type OtherSiteCheck,
  KeywordsModule,
  OverviewModule,
  SettingsModule,
} from "@/components/workspace/WorkspaceModules";
import type { WorkspaceState } from "@/lib/types";
import { AnalyticsCard, TrafficModule, type AnalyticsOAuth } from "@/components/workspace/AnalyticsModules";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "actions", label: "Action list", icon: ListChecks },
  { id: "agent", label: "SEO assistant", icon: Bot },
  { id: "audit", label: "Website check", icon: Search, group: "Research" },
  { id: "answers", label: "AI SEO", icon: MessagesSquare },
  { id: "keywords", label: "Keywords", icon: Globe },
  { id: "competitors", label: "Competitors", icon: Users },
  { id: "content", label: "Content", icon: FileText, group: "Write" },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "analytics", label: "Performance", icon: BarChart3, group: "Measure" },
  { id: "integrations", label: "Connections", icon: Plug },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

/** Older links: the task list is now part of the Action list. */
const ALIASES: Record<string, string> = { tasks: "actions" };
const pick = (view: string | null | undefined) =>
  NAV_ITEMS.find((item) => item.id === (view && (ALIASES[view] ?? view)))?.id ?? "overview";

type NavId = (typeof NAV_ITEMS)[number]["id"];

export function WorkspaceShell({
  initialState,
  workspaceId,
  controls,
  expires,
  scansEnabled,
  view,
  readOnly = false,
  sources = [],
  searchOAuth,
  analyticsOAuth,
  serviceAccount = null,
  ownershipVerified = false,
  hostname = "",
  aiProvider = null,
  isOwner = false,
  serpEnabled = false,
}: {
  /** Only the owner may change what Seofonic does on its own. */
  isOwner?: boolean;
  /** Whether a licensed search results source (DataForSEO) is set up. */
  serpEnabled?: boolean;
  /** The AI model that writes briefs and drafts, or null when no AI key is set. */
  aiProvider?: string | null;
  /** Source states read from the server's settings, shown until the first analysis. */
  sources?: SourceState[];
  /** The Search Console service account email users add, or null when it isn't set up. */
  searchOAuth?: "linked" | "ready" | "error";
  /** The owner's Google Analytics connection, or undefined when it isn't switched on or for other roles. */
  analyticsOAuth?: AnalyticsOAuth;
  serviceAccount?: string | null;
  ownershipVerified?: boolean;
  hostname?: string;
  /** Viewers see the workspace with every control switched off. */
  readOnly?: boolean;
  expires: number;
  scansEnabled: boolean;
  initialState: WorkspaceState;
  workspaceId: string;
  controls: React.ReactNode;
  view?: string;
}) {
  const [state, setState] = useState<WorkspaceState>(initialState);
  const [activeTab, setActiveTab] = useState<NavId>(pick(view));
  useEffect(() => {
    const timer = setTimeout(
      () => window.location.reload(),
      Math.max(0, expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [expires]);
  function navigate(tab: NavId) {
    if (tab === activeTab) return;
    window.history.pushState(null, "", "/app?view=" + tab);
    setActiveTab(tab);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    function restore() {
      setActiveTab(pick(new URLSearchParams(location.search).get("view")));
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // A check of a page from another website: shown, never saved.
  const [otherSite, setOtherSite] = useState<OtherSiteCheck | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // The automatic run: the whole-site check, then the analysis. It starts
  // by itself when the site has never had a whole-site check or the last
  // analysis is a week old, and after every single-page check.
  const [running, setRunning] = useState<string | null>(null);
  const canRun = !readOnly;

  async function runAnalysis() {
    setRunning("Running the analysis…");
    try {
      const res = await fetch("/api/analysis", {
        method: "POST",
        headers: { "x-workspace": workspaceId, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setToast(data.error ?? "The analysis didn’t finish. Try again from the Action list.");
      else setState((prev) => ({ ...prev, analysis: data.analysis, keywords: data.keywords ?? prev.keywords }));
    } catch {
      setToast("Could not reach the workspace. Please try again.");
    } finally {
      setRunning(null);
    }
  }

  async function checkSiteAndAnalyse() {
    setRunning("Checking your website, up to 25 pages. This takes about a minute…");
    try {
      const res = await fetch("/api/site-check", {
        method: "POST",
        headers: { "x-workspace": workspaceId, "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error ?? "Website check failed. Your previous results are unchanged.");
        setRunning(null);
        return;
      }
        setState((prev) => ({
          ...prev,
          siteCheck: data.siteCheck,
          latestAudit: data.latestAudit,
          ...(data.crawl ? { crawl: data.crawl } : {}),
        }));
    } catch {
      setToast("Could not reach the workspace. Please try again.");
      setRunning(null);
      return;
    }
    await runAnalysis();
  }

  // While Seofonic's own crawler reads the site in the background, look for
  // its result every 30 seconds and show it when it's saved.
  const crawl = state.crawl;
  useEffect(() => {
    if (crawl?.status !== "queued" && crawl?.status !== "running") return;
    const controller = new AbortController();
    let pending = false;
    const timer = setInterval(async () => {
      const display = visibleCrawl(crawl);
      if (display?.status === "failed") {
        clearInterval(timer);
        controller.abort();
        setState((prev) => prev.crawl === crawl ? { ...prev, crawl: display } : prev);
        return;
      }
      if (pending) return;
      pending = true;
      try {
        const res = await fetch("/api/workspace", {
          headers: { "x-workspace": workspaceId }, cache: "no-store", signal: controller.signal,
        });
        if (!res.ok) return;
        const fresh = (await res.json()) as WorkspaceState;
        if (controller.signal.aborted || (fresh.crawl?.status === crawl.status &&
            fresh.crawl.requestedAt === crawl.requestedAt && fresh.crawl.message === crawl.message)) return;
        setState((prev) => prev.crawl !== crawl ? prev : ({
          ...prev,
          crawl: fresh.crawl,
          siteCheck: fresh.siteCheck,
          latestAudit: fresh.latestAudit,
          analysis: fresh.analysis,
          tasks: fresh.tasks,
        }));
      } catch {
        // Retry transient network failures only until the deadline.
      } finally {
        pending = false;
      }
    }, 30_000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [crawl, workspaceId]);

  useEffect(() => {
    if (!canRun) return;
    const today = new Date().toISOString().slice(0, 10);
    if (state.siteCheck && !dueForRerun(state.analysis?.ranAt, today)) return;
    // Once per browser session, so a failing site isn't fetched on every reload.
    const key = "sf-autorun-" + workspaceId;
    if (sessionStorage.getItem(key) === today) return;
    sessionStorage.setItem(key, today);
    void checkSiteAndAnalyse();
    // Runs once when the workspace opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handlePatch(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: {
          "x-workspace": workspaceId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error ?? "Update failed");
      } else {
        setState((prev) => ({ ...data, latestAudit: prev.latestAudit }));
        setToast("Workspace updated");
      }
    } catch {
      setToast("Could not reach the workspace. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRunAudit(url: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: {
          "x-workspace": workspaceId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: /^https?:\/\//i.test(url.trim())
            ? url.trim()
            : "https://" + url.trim(),
          saveToWorkspace: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error ?? "Audit failed");
      } else if (data.saved === false) {
        setOtherSite({ report: data.report, host: data.checkedHost });
        setToast(`Checked ${data.checkedHost}: ${data.report.healthScore}/100. Not saved to this workspace.`);
      } else {
        setOtherSite(null);
        setState((prev) => ({
          ...prev,
          latestAudit: data.report,
          tasks: data.tasks ?? prev.tasks,
        }));
        setToast(`Check complete: ${data.report.healthScore}/100`);
        if (canRun) void runAnalysis();
      }
    } catch {
      setToast("Could not reach the workspace. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddKeyword(payload: {
    keyword: string;
    avgMonthlySearches: number | null;
    organicDifficultyEstimate: number | null;
    cluster: string;
  }) {
    setBusy(true);
    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: {
          "x-workspace": workspaceId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error ?? "Failed to add keyword");
      } else {
        setState((prev) => ({ ...prev, keywords: data.keywords }));
        setToast(
          data.keyword.opportunityScore === null
            ? `Added "${data.keyword.keyword}". It has no score until it has monthly searches.`
            : `Added "${data.keyword.keyword}" (${data.keyword.opportunityScore}/100)`,
        );
      }
    } catch {
      setToast("Could not reach the workspace. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRerunQa(articleId: string, bodyMarkdown?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/content/qa", {
        method: "POST",
        headers: {
          "x-workspace": workspaceId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ articleId, bodyMarkdown }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error ?? "QA check failed");
      } else {
        setState((prev) => ({ ...prev, articles: data.articles }));
        setToast(`Draft score: ${data.qa.weightedScore}/100`);
      }
    } catch {
      setToast("Could not reach the workspace. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const moduleProps = {
    state,
    busy,
    onPatch: handlePatch,
    onRunAudit: handleRunAudit,
    onAddKeyword: handleAddKeyword,
    onRerunQa: handleRerunQa,
  };

  const current = NAV_ITEMS.find((item) => item.id === activeTab)!;
  const descriptions: Record<NavId, string> = {
    answers:
      "Track brand mentions and cited pages across a fixed set of customer questions.",
    overview:
      "What to fix first, from your latest website check and the sources you’ve connected.",
    actions:
      "Every fix, ranked from your own data, with an owner and a date. Each shows its evidence, where it came from and how sure Seofonic is.",
    agent: "Ask about a finding or a topic in your workspace.",
    audit:
      "Check one page now, or see the pages the latest whole-site check read. The Action list updates after each check.",
    keywords:
      "Choose your target market and find phrases your customers search for.",
    competitors:
      "Compare your pages with the competitors you name, and see who ranks for your keywords.",
    content:
      "Plan articles from your own data, write and check them, approve them, and publish to any kind of site.",
    calendar: "Planned topics and articles by week, with their publishing dates.",
    analytics: "Clicks and positions from Google Search Console, and visits and key events from Google Analytics.",
    integrations:
      "Which data sources are on for this website, and how to switch on the rest.",
    settings: "What Seofonic may do on its own, your trial, your team and your account.",
  };
  const openActions = (state.analysis?.actions.length ?? 0) + (state.analysis?.worthALook.length ?? 0);
  return (
    <div className="desk">
      <aside>
        <Link className="deskBrand" href="/">
          <BrandLogo adaptive />
        </Link>
        <nav aria-label="Workspace">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <React.Fragment key={item.id}>
                {"group" in item && <p className="deskGroup">{item.group}</p>}
                <button
                  aria-current={item.id === activeTab ? "page" : undefined}
                  onClick={() => navigate(item.id)}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  {item.label}
                  {item.id === "actions" && openActions > 0 && (
                    <span className="navCount">{openActions}</span>
                  )}
                  {"later" in item && <span className="navLater">Later</span>}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <Link href="/products" className="backLink">
          All products
        </Link>
      </aside>
      <div className="work">
        <header>
          <span>
            {activeTab === "answers" ? "AI search" : state.organizationName}
            <span className="trialBadge">
              Free trial until{" "}
              {new Date(expires).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                timeZone: "UTC",
              })}
            </span>
          </span>
          <button className="headerLink" onClick={() => navigate("content")}>
            30-day plan
          </button>
        </header>
        <main>
          <div className="ownerTools">{controls}</div>
          <select
            aria-label="Workspace section"
            value={activeTab}
            onChange={(e) => navigate(e.target.value as NavId)}
          >
            {NAV_ITEMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="workTitle">
            <div>
              <h1>{current.label}</h1>
              <p>{descriptions[activeTab]}</p>
            </div>
            {activeTab === "overview" && (
              <button onClick={() => navigate("audit")}>Check a page</button>
            )}
          </div>
          {toast && (
            <div className="feedback" role="status">
              {toast}
            </div>
          )}
          {readOnly && (
            <p className="viewOnly" role="note">
              You can view this website. Only its owner and editors can make
              changes. You can still ask the SEO assistant.
            </p>
          )}
          {activeTab === "overview" && (
            <section className="sourceReview" aria-label="Website and search data">
              <h2>What your report covers</h2>
              <p>{ownershipVerified ? "Website verified." : "Public pages only. The owner can verify this website using the DNS instructions above."}{" "}
                {state.analysis?.search && state.analysis.window
                  ? <>Google Search Console · {state.analysis.window.from} to {state.analysis.window.to}</>
                  : state.analysis?.previousSearch ? "Import failed. The previous report is available in Performance."
                  : "No confirmed Google search figures yet."}
                {state.googleAnalytics?.report
                  ? <> · Google Analytics · {state.googleAnalytics.report.from} to {state.googleAnalytics.report.to}</>
                  : ""}
              </p>
              <p>{state.siteCheck?.pages.length ?? 1} pages checked · {state.siteCheck?.skipped.length ?? 0} skipped.{" "}
                {state.latestAudit.unknownChecksCount} checks were inconclusive on the latest audited page.</p>
              {state.crawl?.status === "failed" && <p role="alert">{state.crawl.message || "Full website check failed."}{" "}
                {canRun && <button className="wsBtn" disabled={!!running} onClick={() => void checkSiteAndAnalyse()}>Retry website check</button>}
              </p>}
              {!!state.analysis?.sources.some(s => s.status === "error") &&
                <p role="alert">Check failed for {state.analysis.sources.filter(s => s.status === "error").map(s => s.source.replaceAll("_"," ")).join(", ")}. Open Connections for details.</p>}
              <button className="wsBtn" onClick={() => navigate("integrations")}>Review connections</button>
            </section>
          )}
          {activeTab === "overview" && (
            <Dashboard
              state={state}
              open={navigate}
              running={running}
              canRun={canRun}
              onRun={() => void checkSiteAndAnalyse()}
              sources={sources}
            />
          )}
          {/* A disabled fieldset turns off every control inside it. */}
          <fieldset
            className="modules"
            disabled={readOnly && activeTab !== "agent" && activeTab !== "content" && activeTab !== "calendar"}
          >
            {activeTab === "answers" && (
              <>
              <p className="wsMuted">AI readiness measures what crawlers can read. Visibility comes from actual answers.{" "}
                {state.scans?.[0] ? <>Latest ChatGPT sample · {state.scans[0].date.slice(0,10)} · {state.scans[0].rows.length} answers · {state.scans[0].failed.length} unanswered</>
                  : "No ChatGPT sample yet. Visibility is unknown."}</p>
              <AnswerReview
                enabled={scansEnabled}
                workspaceId={workspaceId}
                state={state}
                onHistory={(scans) => setState((prev) => ({ ...prev, scans }))}
              />
              </>
            )}
            {activeTab === "overview" && <OverviewModule {...moduleProps} />}
            {activeTab === "actions" && (
              <ActionsModule
                state={state}
                workspaceId={workspaceId}
                readOnly={readOnly}
                running={running}
                onAnalysis={(analysis) => setState((prev) => ({ ...prev, analysis }))}
              />
            )}
            {activeTab === "agent" && (
              <AgentModule workspaceId={workspaceId} state={state} />
            )}
            {activeTab === "audit" && (
              <>
                <AuditModule
                  {...moduleProps}
                  hostname={hostname}
                  otherSite={otherSite}
                  onClearOtherSite={() => setOtherSite(null)}
                />
                <SitePages state={state} />
              </>
            )}
            {activeTab === "keywords" && (
              <>
              {canRun && <KeywordDiscovery workspaceId={workspaceId} state={state} disabled={busy}
                onChange={result => setState(prev => ({ ...prev, ...result }))} />}
              <KeywordGroups workspaceId={workspaceId} state={state} readOnly={!canRun}
                onKeywords={keywords => setState(prev => ({ ...prev, keywords }))} />
              <KeywordsModule
                {...moduleProps}
                googleAds={sources.find((s) => s.source === "google_ads" || s.source === "dataforseo")}
              />
              </>
            )}
            {activeTab === "competitors" && (
              <CompetitorsModule
                state={state}
                workspaceId={workspaceId}
                readOnly={!canRun}
                serpEnabled={serpEnabled}
                busy={busy}
                onState={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onAddKeyword={(topic) =>
                  void handleAddKeyword({
                    keyword: topic.slice(0, 160),
                    avgMonthlySearches: null,
                    organicDifficultyEstimate: null,
                    cluster: "Competitor topics",
                  })
                }
              />
            )}
            {activeTab === "content" && (
              <ContentModule
                state={state}
                workspaceId={workspaceId}
                readOnly={!canRun}
                aiProvider={aiProvider}
                onState={setState}
              />
            )}
            {activeTab === "calendar" && <CalendarModule state={state} open={navigate} />}
            {activeTab === "analytics" && (
              <>
                <PerformanceModule state={state} open={navigate} />
                <TrafficModule state={state} open={navigate} />
              </>
            )}
            {activeTab === "integrations" && (
              <ConnectionsModule
                state={state}
                sources={sources}
                workspaceId={workspaceId}
                searchOAuth={searchOAuth}
                onAnalyse={() => void runAnalysis()}
                serviceAccount={serviceAccount}
                ownershipVerified={ownershipVerified}
                hostname={hostname}
                readOnly={!canRun}
                onState={setState}
                onCheckSite={() => void checkSiteAndAnalyse()}
                running={running}
                extra={
                  <AnalyticsCard
                    state={state}
                    workspaceId={workspaceId}
                    oauth={analyticsOAuth}
                    isOwner={isOwner}
                    ownershipVerified={ownershipVerified}
                    hostname={hostname}
                    readOnly={!canRun}
                    onSaved={(googleAnalytics) => setState((prev) => ({ ...prev, googleAnalytics }))}
                  />
                }
              />
            )}
            {activeTab === "settings" && (
              <SettingsModule state={state} expires={expires} isOwner={isOwner} busy={busy} onPatch={handlePatch} />
            )}
          </fieldset>
        </main>
      </div>
    </div>
  );
}
