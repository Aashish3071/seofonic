import { z } from "zod";
import { siteUrl } from "./site";

/**
 * The questions every new account answers: at sign-up with email and
 * password, or on first sign-in with Google or an email link. Keys match the
 * checks in supabase/migrations/202612150002_profiles.sql.
 */
export const JOB_ROLES = {
  owner: "Business owner or founder",
  marketing: "Marketing",
  seo: "SEO specialist",
  agency: "Agency",
  developer: "Developer",
  other: "Something else",
} as const;
export const TEAM_SIZES = {
  "1": "Just me",
  "2-10": "2 to 10 people",
  "11-50": "11 to 50 people",
  "51-200": "51 to 200 people",
  "201+": "More than 200 people",
} as const;
export const HEARD_FROM = {
  search: "Google or another search engine",
  ai: "ChatGPT or another AI assistant",
  social: "Social media",
  referral: "A friend or colleague",
  blog: "Seofonic's blog",
  other: "Somewhere else",
} as const;

const keyOf = <T extends Record<string, string>>(options: T) =>
  z.enum(Object.keys(options) as [keyof T & string, ...(keyof T & string)[]]);

/** Optional website: blank, or a public domain saved as its origin. */
const website = z
  .string()
  .trim()
  .max(200)
  .transform((value, ctx) => {
    if (!value) return "";
    try {
      return siteUrl(value).origin;
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "website" });
      return z.NEVER;
    }
  });

export const profileSchema = z.object({
  full_name: z.string().trim().min(1).max(100),
  company_name: z.string().trim().min(1).max(100),
  company_website: website.default(""),
  job_role: keyOf(JOB_ROLES),
  team_size: keyOf(TEAM_SIZES),
  heard_from: z.union([keyOf(HEARD_FROM), z.literal("")]).default(""),
});
export type Profile = z.infer<typeof profileSchema>;

/** Answers from a form, or null when a required one is missing or wrong. */
export function readProfile(input: unknown): Profile | null {
  const source =
    input instanceof FormData
      ? Object.fromEntries(
          [...input.entries()].filter(([, v]) => typeof v === "string"),
        )
      : input;
  const parsed = profileSchema.safeParse(source);
  return parsed.success ? parsed.data : null;
}

/** Where sign-up answers wait in the user's metadata until email is confirmed. */
export const SIGNUP_KEY = "seofonic_signup";

/** Sign-up answers saved with the user at registration, if any. */
export function signupAnswers(metadata: unknown): Profile | null {
  if (!metadata || typeof metadata !== "object") return null;
  return readProfile((metadata as Record<string, unknown>)[SIGNUP_KEY]);
}

/** A name to suggest, from what Google or the sign-up gave. */
export function suggestedName(metadata: unknown): string {
  if (!metadata || typeof metadata !== "object") return "";
  const m = metadata as Record<string, unknown>;
  const name = m.full_name ?? m.name;
  return typeof name === "string" ? name.trim().slice(0, 100) : "";
}
