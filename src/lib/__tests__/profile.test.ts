import { describe, expect, it } from "vitest";
import {
  readProfile,
  signupAnswers,
  suggestedName,
  SIGNUP_KEY,
} from "../profile";
import { redirectFor } from "../origin";

const answers = {
  full_name: "  Asha Rao ",
  company_name: "Ember Street Bakery",
  company_website: "emberstreet.example",
  job_role: "owner",
  team_size: "2-10",
  heard_from: "search",
};

describe("sign-up questions", () => {
  it("accepts the answers and tidies them", () => {
    expect(readProfile(answers)).toEqual({
      ...answers,
      full_name: "Asha Rao",
      company_website: "https://emberstreet.example",
    });
  });
  it("reads a submitted form", () => {
    const form = new FormData();
    for (const [k, v] of Object.entries(answers)) form.set(k, v);
    form.set("from", "account");
    expect(readProfile(form)?.company_name).toBe("Ember Street Bakery");
  });
  it("lets the website and where they heard be left blank", () => {
    const p = readProfile({ ...answers, company_website: "", heard_from: "" });
    expect(p?.company_website).toBe("");
    expect(p?.heard_from).toBe("");
  });
  it("refuses missing or unknown required answers", () => {
    expect(readProfile({ ...answers, company_name: "  " })).toBeNull();
    expect(readProfile({ ...answers, full_name: undefined })).toBeNull();
    expect(readProfile({ ...answers, job_role: "ceo" })).toBeNull();
    expect(readProfile({ ...answers, team_size: "" })).toBeNull();
    expect(readProfile({ ...answers, heard_from: "tv" })).toBeNull();
  });
  it("refuses a website that isn't a public address", () => {
    expect(
      readProfile({ ...answers, company_website: "localhost:3000" }),
    ).toBeNull();
    expect(
      readProfile({ ...answers, company_website: "not a site" }),
    ).toBeNull();
  });
  it("picks up answers saved with the user at registration", () => {
    expect(signupAnswers({ [SIGNUP_KEY]: answers })?.team_size).toBe("2-10");
    expect(signupAnswers({ full_name: "From Google" })).toBeNull();
    expect(signupAnswers(null)).toBeNull();
  });
  it("suggests the name Google gave", () => {
    expect(suggestedName({ full_name: "Asha Rao" })).toBe("Asha Rao");
    expect(suggestedName({ name: "Asha" })).toBe("Asha");
    expect(suggestedName({})).toBe("");
  });
});

describe("main address", () => {
  const main = "https://www.seofonic.com";
  const go = (href: string, production = true) =>
    redirectFor(new URL(href), { production, main });

  it("sends production visits on another address to the main one", () => {
    expect(go("https://seo-fonic-x.vercel.app/pricing?a=1")).toBe(
      "https://www.seofonic.com/pricing?a=1",
    );
  });
  it("finishes a sign-in code that landed on the home page", () => {
    expect(go("https://seo-fonic-x.vercel.app/?code=abc")).toBe(
      "https://www.seofonic.com/auth/callback?code=abc",
    );
    expect(go("https://www.seofonic.com/?code=abc")).toBe(
      "https://www.seofonic.com/auth/callback?code=abc",
    );
  });
  it("leaves the main address and previews alone", () => {
    expect(go("https://www.seofonic.com/app")).toBeNull();
    expect(go("https://www.seofonic.com/")).toBeNull();
    expect(go("https://preview-x.vercel.app/app", false)).toBeNull();
  });
});

describe("readProfile with a saved row", () => {
  it("keeps only the answers, so the first website can fill in the company website", () => {
    const answers = readProfile({
      full_name: "Asha",
      company_name: "StacksGPT",
      company_website: "https://stacksgpt.com",
      job_role: "owner",
      team_size: "1",
      heard_from: "",
      updated_at: "2026-12-15T18:00:00Z",
    });
    expect(answers).toEqual({
      full_name: "Asha",
      company_name: "StacksGPT",
      company_website: "https://stacksgpt.com",
      job_role: "owner",
      team_size: "1",
      heard_from: "",
    });
  });
});
