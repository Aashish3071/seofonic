"use client";

import { AnswerReview } from "./AnswerReview";
import { Dashboard } from "./Dashboard";
import { ActionsModule } from "./ActionsModule";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MessagesSquare,
  BarChart3,
  Bot,
  Calendar,
  CheckSquare,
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
  AnalyticsModule,
  AuditModule,
  CalendarModule,
  CompetitorsModule,
  ContentModule,
  IntegrationsModule,
  KeywordsModule,
  OverviewModule,
  SettingsModule,
  TasksModule,
} from "@/components/workspace/WorkspaceModules";
import type { WorkspaceState } from "@/lib/types";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "actions", label: "Action list", icon: ListChecks },
  { id: "agent", label: "SEO assistant", icon: Bot },
  { id: "answers", label: "AI SEO", icon: MessagesSquare, group: "Research" },
  { id: "audit", label: "Website check", icon: Search },
  { id: "keywords", label: "Keywords", icon: Globe },
  { id: "competitors", label: "Competitors", icon: Users },
  { id: "content", label: "Content", icon: FileText, group: "Plan and fix" },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "analytics", label: "Performance", icon: BarChart3, group: "Measure" },
  { id: "integrations", label: "Connections", icon: Plug },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

type NavId = (typeof NAV_ITEMS)[number]["id"];

export function WorkspaceShell({
  initialState,
  workspaceId,
  controls,
  expires,
  scansEnabled,
  view,
  readOnly = false,
}: {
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
  const [activeTab, setActiveTab] = useState<NavId>(
    NAV_ITEMS.find((item) => item.id === view)?.id ?? "overview",
  );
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
      const tab = new URLSearchParams(location.search).get("view");
      setActiveTab(NAV_ITEMS.find((item) => item.id === tab)?.id ?? "overview");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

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
      } else {
        setState((prev) => ({
          ...prev,
          latestAudit: data.report,
          tasks: data.tasks ?? prev.tasks,
        }));
        setToast(`Check complete: ${data.report.healthScore}/100`);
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
          `Scored "${data.keyword.keyword}" (${data.keyword.opportunityScore}/100)`,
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
      "Choose a page to improve or review a change that needs your approval.",
    actions:
      "What to fix first, ranked from your own data. Each item shows its evidence, where it came from and how sure Seofonic is.",
    agent: "Ask about a finding or a topic in your workspace.",
    audit:
      "Save the latest check for a public page on your website. Your confirmed business details stay unchanged.",
    keywords:
      "Enter a phrase and optional search estimates. When data is missing, the score leaves it out and shows lower confidence.",
    competitors:
      "No competitors tracked yet. Live competitor discovery is coming later.",
    content: "No drafts yet. Article generation is not enabled.",
    calendar: "No articles scheduled.",
    tasks:
      "Every problem the website check finds, with an owner and a date. Checking the page again closes the ones that are fixed.",
    analytics: "No search data yet. Search Console syncing is not enabled.",
    integrations:
      "No connected accounts yet. Search Console and connecting your website are in development.",
    settings: "Preview how a team could review changes before publication.",
  };
  const openTasks = state.tasks.filter(
    (task) => task.lifecycle === "queued",
  ).length;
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
                  {item.id === "tasks" && openTasks > 0 && (
                    <span className="navCount">{openTasks}</span>
                  )}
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
          <Link href="/resources">30-day plan</Link>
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
            <Dashboard state={state} open={navigate} />
          )}
          {/* A disabled fieldset turns off every control inside it. */}
          <fieldset
            className="modules"
            disabled={readOnly && activeTab !== "agent"}
          >
            {activeTab === "answers" && (
              <AnswerReview
                enabled={scansEnabled}
                workspaceId={workspaceId}
                state={state}
                onHistory={(scans) => setState((prev) => ({ ...prev, scans }))}
              />
            )}
            {activeTab === "overview" && <OverviewModule {...moduleProps} />}
            {activeTab === "actions" && (
              <ActionsModule
                state={state}
                workspaceId={workspaceId}
                onAnalysis={(analysis) => setState((prev) => ({ ...prev, analysis }))}
              />
            )}
            {activeTab === "agent" && (
              <AgentModule workspaceId={workspaceId} state={state} />
            )}
            {activeTab === "audit" && <AuditModule {...moduleProps} />}
            {activeTab === "keywords" && <KeywordsModule {...moduleProps} />}
            {activeTab === "competitors" && <CompetitorsModule state={state} />}
            {activeTab === "content" && <ContentModule {...moduleProps} />}
            {activeTab === "calendar" && <CalendarModule state={state} />}
            {activeTab === "tasks" && <TasksModule {...moduleProps} />}
            {activeTab === "analytics" && <AnalyticsModule state={state} />}
            {activeTab === "integrations" && (
              <IntegrationsModule {...moduleProps} />
            )}
            {activeTab === "settings" && <SettingsModule {...moduleProps} />}
          </fieldset>
        </main>
      </div>
    </div>
  );
}
