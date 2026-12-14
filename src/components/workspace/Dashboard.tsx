import { useState } from "react";
import type { WorkspaceState } from "@/lib/types";
import { isOpenTask } from "@/lib/tasks/fromAudit";
export function Dashboard({
  state,
  open,
}: {
  state: WorkspaceState;
  open: (
    view: "audit" | "keywords" | "tasks" | "analytics" | "content",
  ) => void;
}) {
  const [metric, setMetric] = useState<"clicks" | "impressions">("clicks");
  const issues = state.latestAudit.issues.filter((i) => i.status === "open");
  const openTasks = state.tasks
    .filter(isOpenTask)
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
  const next = openTasks[0];
  const rows = [...state.gscMetrics].sort((a, b) => b[metric] - a[metric]);
  const clicks = rows.reduce((sum, row) => sum + row.clicks, 0);
  const stats = [
    [
      "Page health",
      state.latestAudit.healthScore + "/100",
      issues.length + (issues.length === 1 ? " issue" : " issues"),
      "audit",
    ],
    [
      "Search clicks",
      rows.length ? clicks.toLocaleString("en-US") : "—",
      "Search Console",
      "analytics",
    ],
    ["Keywords", state.keywords.length, "Review topics", "keywords"],
    [
      "Open tasks",
      openTasks.length,
      next?.dueDate ? "Next due " + next.dueDate : "Review tasks",
      "tasks",
    ],
  ] as const;
  return (
    <div className="dashboard">
      <div className="measures">
        {stats.map(([label, value, hint, target]) => (
          <button key={label} onClick={() => open(target)}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <div className="focusGrid">
        <section>
          <h2>Where to start</h2>
          {issues.length > 0 && !next && (
            <button onClick={() => open("audit")}>
              <small>Website check</small>
              {issues[0].title}
            </button>
          )}
          {next && (
            <button onClick={() => open("tasks")}>
              <small>
                Task for {next.owner ?? "you"}
                {next.dueDate && <>, due {next.dueDate}</>}
              </small>
              {next.title}
            </button>
          )}
          <button onClick={() => open("keywords")}>
            <small>Keyword research</small>Score a customer search
          </button>
          {state.articles.length > 0 && (
            <button onClick={() => open("content")}>
              <small>Content review</small>
              {
                state.articles.filter((a) => a.state !== "published").length
              }{" "}
              articles in progress
            </button>
          )}
        </section>
        <section>
          <h2>Top searches</h2>
          {!rows.length ? (
            <p>
              Search Console isn’t connected. Your page audit is ready to
              review.
            </p>
          ) : (
            <>
              <div className="chartSwitch">
                {(["clicks", "impressions"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMetric(m)}
                    aria-pressed={metric === m}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                {rows.slice(0, 4).map((row) => (
                  <div className="queryBar" key={row.query + row.page}>
                    <p>
                      {row.query}
                      <b>{row[metric].toLocaleString("en-US")}</b>
                    </p>
                    <div>
                      <i
                        style={{
                          width:
                            (100 * row[metric]) / Math.max(1, rows[0][metric]) +
                            "%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button className="reportLink" onClick={() => open("analytics")}>
                See full report
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
