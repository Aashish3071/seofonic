"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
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
  { id: "audit", label: "Website health", icon: Search },
  { id: "keywords", label: "Search topics", icon: Globe },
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
  view,
}: {
  initialState: WorkspaceState;
  view?: string;
}) {
  const [state, setState] = useState<WorkspaceState>(initialState);
  const [activeTab, setActiveTab] = useState<NavId>(
    NAV_ITEMS.find((item) => item.id === view)?.id ?? "overview",
  );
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
        setState(data);
        setToast("Workspace updated");
      }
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
        body: JSON.stringify({ url, saveToWorkspace: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error ?? "Audit failed");
      } else {
        const refreshed = await fetch("/api/workspace").then((r) => r.json());
        setState(refreshed);
        setToast(`Audit complete: ${data.report.healthScore}/100`);
      }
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
        setToast(`QA evaluated: ${data.qa.weightedScore}/100`);
      }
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

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full border-b border-[#E4E4E7] bg-white lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-[#E4E4E7] px-5">
          <Link href="/">
            <BrandLogo size="sm" />
          </Link>
          <span className="rounded bg-[#F4F4F5] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[#52525B]">
            Shared demo
          </span>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-[#bb3921] text-white"
                    : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-[#E4E4E7] bg-white px-6">
          <div>
            <h1 className="text-base font-semibold text-[#09090B] capitalize">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="font-mono text-xs text-[#71717A]">
              {state.organizationName} • {state.websiteDomain}
            </p>
          </div>
          {toast && (
            <div className="rounded-lg border border-[#E4E4E7] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-white">
              {toast}
            </div>
          )}
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full">
          <p className="mb-5 text-sm text-stone-700">
            This shared demo may reset. Use sample data only.{" "}
            <Link href="/products" className="underline">
              Back to products
            </Link>
          </p>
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
        </main>
      </div>
    </div>
  );
}
