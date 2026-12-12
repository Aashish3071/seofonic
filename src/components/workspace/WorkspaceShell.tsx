"use client";

import { AnswerReview } from "./AnswerReview";
import { Dashboard } from "./Dashboard";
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
  LayoutDashboard,
  Plug,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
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
  { id: "agent", label: "SEO assistant", icon: Bot },
  { id: "answers", label: "AI SEO", icon: MessagesSquare },
  { id: "audit", label: "Website check", icon: Search },
  { id: "keywords", label: "Keywords", icon: Globe },
  { id: "competitors", label: "Competitors", icon: Users },
  { id: "content", label: "Content", icon: FileText },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "analytics", label: "Performance", icon: BarChart3 },
  { id: "integrations", label: "Connections", icon: Plug },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

type NavId = (typeof NAV_ITEMS)[number]["id"];

export function WorkspaceShell({
  initialState,
  expires,
  scansEnabled,
  view,
}: {
  expires: number;
  scansEnabled: boolean;
  initialState: WorkspaceState;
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
        headers: { "Content-Type": "application/json" },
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: /^https?:\/\//i.test(url.trim())
            ? url.trim()
            : "https://" + url.trim(),
          saveToWorkspace: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error ?? "Audit failed");
      } else {
        setState((prev) => ({ ...prev, latestAudit: data.report }));
        setToast(`Audit complete: ${data.report.healthScore}/100`);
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
        headers: { "Content-Type": "application/json" },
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
        headers: { "Content-Type": "application/json" },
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
    agent: "Ask about a finding or a topic in the sample project.",
    audit:
      "Check one public page. Its report stays in this tab until you reload. The rest of the project uses sample data.",
    keywords:
      "Enter a phrase and optional search estimates. When data is missing, the score uses default values and shows lower confidence.",
    competitors:
      "These sample domains illustrate topic overlap. No live competitor search runs here.",
    content:
      "Edit a draft, review the feedback and try approving it. Nothing goes live.",
    calendar: "See which articles have a date and which still need one.",
    tasks:
      "Review the reason for a proposed edit. Approvals here only change the demo.",
    analytics:
      "These figures illustrate how to compare queries and landing pages. Your Search Console account is not connected.",
    integrations:
      "Explore sample connections. These switches do not link real accounts.",
    settings: "Preview how a team could review changes before publication.",
  };
  return (
    <div className="desk">
      <aside>
        <Link className="deskBrand" href="/">
          <BrandLogo />
        </Link>
        <nav aria-label="Workspace">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              aria-current={id === activeTab ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={18} strokeWidth={1.7} />
              {label}
            </button>
          ))}
        </nav>
        <Link href="/products" className="backLink">
          All products
        </Link>
      </aside>
      <div className="work">
        <header>
          <span>
            {activeTab === "answers" ? "AI search" : state.organizationName}
          </span>
          <Link href="/resources">30-day plan</Link>
        </header>
        <main>
          <div className="notice">
            Trial ends {new Date(expires).toISOString().slice(0, 10)} (UTC) ·
            Shared demo. Use sample data only.
          </div>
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
          {activeTab === "overview" && (
            <Dashboard state={state} open={navigate} />
          )}
          <div className="modules">
            {activeTab === "answers" && <AnswerReview enabled={scansEnabled} />}
            {activeTab === "overview" && <OverviewModule {...moduleProps} />}
            {activeTab === "agent" && <AgentModule state={state} />}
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
          </div>
        </main>
      </div>
    </div>
  );
}
