import { describe, expect, it } from "vitest";
import { canEdit, inviteEmail, pickSite, safeNext } from "../store/roles";

describe("website roles", () => {
  it("lets owners and editors change a website, not viewers", () => {
    expect(canEdit("owner")).toBe(true);
    expect(canEdit("editor")).toBe(true);
    expect(canEdit("viewer")).toBe(false);
  });

  const sites = [
    { id: "shared", role: "viewer" as const },
    { id: "mine", role: "owner" as const },
    { id: "team", role: "editor" as const },
  ];
  it("opens the website asked for when the user can see it", () => {
    expect(pickSite(sites, "team")?.id).toBe("team");
  });
  it("falls back to the first owned website for an unknown id", () => {
    expect(pickSite(sites, "someone-elses")?.id).toBe("mine");
    expect(pickSite(sites)?.id).toBe("mine");
  });
  it("falls back to a shared website when the user owns none", () => {
    expect(pickSite([sites[0]], null)?.id).toBe("shared");
    expect(pickSite([], "x")).toBeNull();
  });
});

describe("invitations", () => {
  it("normalises an email address", () => {
    expect(inviteEmail("  Sam@Example.COM ")).toBe("sam@example.com");
  });
  it("rejects anything that isn't an email address", () => {
    expect(inviteEmail("sam")).toBeNull();
    expect(inviteEmail("sam@example")).toBeNull();
    expect(inviteEmail("a b@example.com")).toBeNull();
    expect(inviteEmail(null)).toBeNull();
    expect(inviteEmail("a@" + "b".repeat(260) + ".com")).toBeNull();
  });
});

describe("after a sign-in link", () => {
  it("only returns to known pages", () => {
    expect(safeNext("/app/account")).toBe("/app/account");
    expect(safeNext("https://evil.example")).toBe("/app");
    expect(safeNext("//evil.example")).toBe("/app");
    expect(safeNext(undefined)).toBe("/app");
  });
});
