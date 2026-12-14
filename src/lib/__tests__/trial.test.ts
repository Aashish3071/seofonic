import { it, expect } from "vitest";
import { activeTrial } from "../trial";
import { reviewAnswer } from "../answers";
import { siteHost, siteUrl } from "../site";
it("expires at the database deadline and rejects invalid dates", () => {
  const date = "2026-12-19T09:00:00Z";
  expect(activeTrial(date, Date.parse(date) - 1)).toBe(true);
  expect(activeTrial(date, Date.parse(date))).toBe(false);
  expect(activeTrial("bad")).toBe(false);
});
it("normalizes a domain without treating customer subdomains as the main site", () => {
  expect(siteUrl("www.Brightfold.com/pricing?q=1").href).toBe(
    "https://www.brightfold.com/",
  );
  expect(siteHost("https://www.brightfold.com/")).toBe("brightfold.com");
  expect(siteHost("https://customer.brightfold.com")).toBe(
    "customer.brightfold.com",
  );
});
it.each([
  "localhost",
  "ftp://example.com",
  "http://user:pass@site.com",
  "127.0.0.1",
  "https://example.com:8080",
  "https://[::1]",
])("rejects invalid onboarding target %s", (v) =>
  expect(() => siteUrl(v)).toThrow(),
);
it("distinguishes brand mentions from source links", () => {
  expect(
    reviewAnswer(
      "A+B and a+b. https://www.shop.example/path",
      "A+B",
      "shop.example",
    ),
  ).toEqual({ mentions: 2, linked: true, sources: ["shop.example"] });
  expect(
    reviewAnswer("Shopping https://shop.example.com", "shop", "shop.example"),
  ).toMatchObject({ mentions: 0, linked: false });
});
