import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import { compareSites } from "@/lib/competitors/compare";
import { CompetitorsModule } from "@/components/workspace/CompetitorsModule";
import type { WorkspaceState } from "@/lib/types";

const report = (url: string, h1: string) =>
  analyzeHtmlForAudit({ url, statusCode: 200, loadTimeMs: 1, html: `<html><head><title>${h1}</title></head><body><h1>${h1}</h1><p>${"word ".repeat(90)}</p></body></html>` }).report;

function view(state: Partial<WorkspaceState>, serpEnabled = false) {
  return renderToStaticMarkup(
    createElement(CompetitorsModule, {
      state: { keywords: [], competitors: [], organizationName: "Leeds Plumbing", websiteDomain: "https://plumbing.test", ...state } as WorkspaceState,
      workspaceId: "w1",
      readOnly: false,
      serpEnabled,
      busy: false,
      onState: () => {},
      onAddKeyword: () => {},
    }),
  );
}

describe("Competitors tab", () => {
  it("asks for a competitor and says search results need DataForSEO, with no figures", () => {
    const html = view({});
    expect(html).toContain("Add competitor");
    expect(html).toContain("DATAFORSEO_LOGIN");
    expect(html).not.toMatch(/\d+%/);
  });

  it("shows a comparison with its gaps and unknowns", () => {
    const own = [report("https://plumbing.test/", "Emergency plumbers in Leeds")];
    const theirs = [report("https://rival.test/", "Emergency plumbers in Leeds"), report("https://rival.test/bathrooms", "Bathroom fitting")];
    const comparison = compareSites({ name: "Rival", domain: "rival.test" }, theirs, own, {
      checkedAt: "2026-12-22T10:00:00Z", startUrl: "https://rival.test/", pagesFound: 2, pagesSkipped: 0,
    });
    const html = view({
      competitors: [{ id: "c1", domain: "rival.test", name: "Rival", type: "business", source: "user", addedAt: "2026-12-22T09:00:00Z", comparison }],
    });
    expect(html).toContain("Bathroom fitting");
    expect(html).toContain("Save as keyword");
    expect(html).toContain("No AI answers sampled yet");
    expect(html).toContain("50%");
  });
});
