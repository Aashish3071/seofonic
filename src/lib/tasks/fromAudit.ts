import type {
  AuditReport,
  IssueSeverity,
  SeoIssue,
  SeoTaskRecord,
} from "@/lib/types";

/**
 * Turns audit findings into workspace tasks, each with an owner and a date.
 *
 * Lifecycle used for audit tasks:
 * - "queued": to do
 * - "monitoring": marked done by the owner, waiting for the next check to confirm
 * - "executed_verified": a later check of the same page no longer finds the problem
 * - "cancelled": dismissed by the owner
 */

export const DEFAULT_OWNER = "You";

/** Days to fix, by how much the finding matters. */
const DAYS_TO_FIX: Record<IssueSeverity, number> = {
  critical: 2,
  high: 5,
  medium: 10,
  low: 21,
};

export function dueDateFor(severity: IssueSeverity, from: Date): string {
  const due = new Date(from.getTime() + DAYS_TO_FIX[severity] * 86_400_000);
  return due.toISOString().slice(0, 10);
}

const BENEFIT: Record<SeoIssue["category"], string> = {
  indexability: "Search engines can find and list the page",
  metadata: "A clearer listing in search results",
  structure: "A page that is easier to read and use",
  links: "Visitors and crawlers reach more of the site",
  security: "Visitors and search engines trust the page",
  ai: "AI search tools can read, name and cite the site",
};

function taskId(issue: SeoIssue, url: string) {
  // Stable per page and finding, so re-running a check never duplicates it.
  let hash = 0;
  for (const ch of url) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return `tsk-${issue.id.replace(/^iss-/, "")}-${(hash >>> 0).toString(36)}`;
}

const OPEN = new Set(["queued", "discovered", "analyzed", "awaiting_approval", "failed_retry", "rollback"]);

function sameUrl(a: string | null, b: string) {
  if (!a) return false;
  const clean = (u: string) => u.replace(/#.*$/, "").replace(/\/$/, "");
  return clean(a) === clean(b);
}

/**
 * Merges a new audit into the task list.
 * - Each finding gets a task, unless the page already has one for it.
 * - A task marked done whose finding is still there goes back to to-do.
 * - An open or done task whose finding is gone is confirmed fixed.
 * Tasks for other pages, and tasks not from the audit, are left as they are.
 */
export function syncAuditTasks(
  tasks: SeoTaskRecord[],
  report: AuditReport,
  now: Date = new Date(),
  owner: string = DEFAULT_OWNER,
): SeoTaskRecord[] {
  const stamp = now.toISOString();
  const found = new Map(report.issues.map((issue) => [issue.id, issue]));
  const handled = new Set<string>();

  const updated = tasks.map((task) => {
    if (!task.sourceIssueId || !sameUrl(task.targetUrl, report.url)) return task;
    const issue = found.get(task.sourceIssueId);
    if (issue) {
      handled.add(issue.id);
      if (task.lifecycle === "cancelled") return task;
      return {
        ...task,
        title: issue.title,
        evidence: issue.evidence,
        fix: issue.fix,
        severity: issue.severity,
        lifecycle: task.lifecycle === "executed_verified" || task.lifecycle === "monitoring" ? "queued" : task.lifecycle,
        checkedAt: stamp,
      } satisfies SeoTaskRecord;
    }
    // Missing evidence (for example CrUX with too little traffic) is not a fix.
    const checkId = task.sourceIssueId === "iss-indexability" ? "chk-indexable"
      : task.sourceIssueId === "iss-ai-sameas" ? "chk-ai-entity"
      : task.sourceIssueId.replace(/^iss-/, "chk-");
    if (!report.checks.some(c => c.id === checkId && c.status === "pass")) return task;
    if (OPEN.has(task.lifecycle) || task.lifecycle === "monitoring") {
      return { ...task, lifecycle: "executed_verified", checkedAt: stamp } satisfies SeoTaskRecord;
    }
    return task;
  });

  const created: SeoTaskRecord[] = report.issues
    .filter((issue) => !handled.has(issue.id))
    .map((issue) => ({
      id: taskId(issue, report.url),
      title: issue.title,
      category: issue.category === "metadata" ? "metadata" : "technical",
      lifecycle: "queued",
      evidence: issue.evidence,
      expectedBenefit: BENEFIT[issue.category],
      effort: issue.effort,
      riskLevel: issue.severity === "critical" ? "high" : "low",
      requiresApproval: false,
      targetUrl: report.url,
      createdAt: stamp,
      owner,
      dueDate: dueDateFor(issue.severity, now),
      sourceIssueId: issue.id,
      severity: issue.severity,
      fix: issue.fix,
      checkedAt: stamp,
    }));

  return [...created, ...updated];
}

/** True when a task still needs someone to act on it. */
export function isOpenTask(task: SeoTaskRecord) {
  return OPEN.has(task.lifecycle);
}
