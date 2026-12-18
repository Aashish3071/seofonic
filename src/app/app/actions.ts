"use server";
import { reserve } from "@/lib/store/limits";

import { activeTrial } from "@/lib/trial";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { z } from "zod";
import { account, cookieOptions } from "@/lib/account";
import {
  session,
  verified,
  createWorkspace,
  storeProfile,
  SITE_COOKIE,
} from "@/lib/store/workspace";
import { readProfile, SIGNUP_KEY } from "@/lib/profile";
import { auditUrl } from "@/lib/crawler/audit";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";
import { siteUrl, siteHost } from "@/lib/site";
import { origin } from "@/lib/origin";
import { signInErrorKey, signUpErrorKey } from "@/lib/authErrors";
export async function emailCode(form: FormData) {
  const email = z.string().trim().email().max(254).safeParse(form.get("email"));
  if (!email.success) redirect("/app?error=email");
  const { error } = await (
    await account()
  ).auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: origin() + "/auth/callback" },
  });
  if (error) redirect("/app?error=email");
  (await cookies()).set("sf-email", email.data, {
    ...cookieOptions,
    maxAge: 900,
  });
  redirect("/app?code=1");
}
export async function confirmCode(form: FormData) {
  const jar = await cookies(),
    email = jar.get("sf-email")?.value,
    token = String(form.get("code")).trim();
  if (!email) redirect("/app?error=email");
  if (!/^\d{6,10}$/.test(token)) redirect("/app?code=1&error=code");
  const { error } = await (
    await account()
  ).auth.verifyOtp({ email, token, type: "email" });
  if (error) redirect("/app?code=1&error=code");
  jar.delete("sf-email");
  redirect("/app");
}
export async function google() {
  if (process.env.GOOGLE_SIGN_IN !== "true") redirect("/app?error=google");
  const { data, error } = await (
    await account()
  ).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: origin() + "/auth/callback" },
  });
  if (error) redirect("/app?error=google");
  redirect(data.url);
}
/**
 * Finish a sign-in from Google's own button: Supabase checks the token
 * Google signed for Seofonic, and the nonce proves it was made for this page.
 */
export async function googleToken(token: string, nonce: string) {
  if (process.env.GOOGLE_SIGN_IN !== "true") redirect("/app?error=google");
  if (
    typeof token !== "string" ||
    typeof nonce !== "string" ||
    token.length > 8192 ||
    nonce.length < 32 ||
    nonce.length > 128
  )
    redirect("/app?error=google");
  const { error } = await (
    await account()
  ).auth.signInWithIdToken({ provider: "google", token, nonce });
  if (error) redirect("/app?error=google");
  redirect("/app");
}
export async function logout() {
  const { error } = await (await account()).auth.signOut({ scope: "local" });
  if (error) throw new Error("Unable to sign out. Retry.");
  (await cookies()).delete("sf-email");
  redirect("/app");
}
export async function onboard(form: FormData) {
  const ctx = await session();
  if (!ctx) redirect("/app");
  if (!ctx.canAddSite) redirect("/app/account?error=limit");
  const fields = z
    .object({
      name: z.string().trim().min(1).max(100),
      url: z.string().trim().max(512),
      goal: z.string().trim().min(1).max(200),
      market: z.string().trim().min(1).max(100),
    })
    .safeParse(Object.fromEntries(form));
  if (!fields.success) redirect("/app?new=1&error=details");
  const { name, url, goal, market } = fields.data;
  const limited = await reserve(ctx.user.id, "onboarding");
  if (limited) redirect("/app?new=1&error=" + (limited.status === 429 ? "quota" : "unavailable"));
  let audit, host;
  try {
    const target = siteUrl(url);
    const { page, ...result } = await auditUrl(target.href);
    host = siteHost(target.href);
    if (page.statusCode !== 200 || siteHost(page.finalUrl) !== host)
      throw Error();
    audit = result;
  } catch {
    redirect("/app?new=1&error=site");
  }
  const profile = audit.extractedProfile.map((field) => {
    const value = (
      { brand_name: name, conversion_goal: goal, geography: market } as Record<
        string,
        string
      >
    )[field.key];
    return value
      ? { ...field, value, status: "verified" as const, evidenceUrl: null }
      : { ...field, status: "assumed" as const };
  });
  if (ctx.sites.some((s) => s.role === "owner" && s.hostname === host))
    redirect("/app/account?error=duplicate");
  const id = await createWorkspace(host, {
    organizationName: name,
    websiteDomain: new URL(audit.report.url).origin,
    marketLocale: market,
    plan: "starter",
    agentMode: "supervised",
    monthlyArticlesUsed: 0,
    monthlyArticlesLimit: 4,
    businessProfile: profile,
    latestAudit: audit.report,
    keywords: [],
    competitors: [],
    articles: [],
    tasks: syncAuditTasks([], audit.report),
    gscMetrics: [],
    recommendations: [],
    integrations: [],
  });
  if (!id) redirect("/app?new=1&error=save");
  // Sign-up no longer asks for the company website, so the first website
  // added fills it in on the account page.
  if (ctx.profile && !ctx.profile.company_website) {
    const answers = readProfile({
      ...ctx.profile,
      company_website: new URL(audit.report.url).origin,
    });
    if (answers) await storeProfile(ctx.user.id, answers, true);
  }
  (await cookies()).set(SITE_COOKIE, id, {
    ...cookieOptions,
    maxAge: 31536000,
  });
  redirect("/app");
}
export async function checkOwnership() {
  const row = (await session())?.row;
  if (!row || row.role !== "owner" || !activeTrial(row.trial_end))
    redirect("/app");
  if (!(await verified(row))) redirect("/app?error=dns");
  redirect("/app");
}
export async function password(form: FormData) {
  const email = z.string().email().safeParse(form.get("email")),
    password = String(form.get("password") ?? "");
  if (!email.success || !password || password.length > 256)
    redirect("/app?error=login");
  const client = await account();
  if (form.get("intent") === "register") {
    if (password.length < 10) redirect("/app?mode=register&error=register");
    const answers = readProfile(form);
    if (!answers) redirect("/app?mode=register&error=about");
    // The answers wait with the new user until the email is confirmed, then
    // the first signed-in visit saves them to the account.
    const { error, data } = await client.auth.signUp({
      email: email.data,
      password,
      options: {
        emailRedirectTo: origin() + "/auth/callback",
        data: { [SIGNUP_KEY]: answers, full_name: answers.full_name },
      },
    });
    if (error)
      redirect("/app?mode=register&error=" + signUpErrorKey(error));
    if (!data.session) redirect("/app?sent=yes");
  } else {
    const { error } = await client.auth.signInWithPassword({
      email: email.data,
      password,
    });
    if (error) redirect("/app?error=" + signInErrorKey(error));
  }
  redirect("/app");
}
/**
 * Save the sign-up questions: on first sign-in for people who used Google or
 * an email link, and from the account page to change them later.
 */
export async function saveProfile(form: FormData) {
  const ctx = await session();
  if (!ctx) redirect("/app");
  const from = form.get("from") === "account" ? "account" : "app";
  const fail =
    from === "account" ? "/app/account?error=about" : "/app?error=about";
  const answers = readProfile(form);
  if (!answers) redirect(fail);
  if (!(await storeProfile(ctx.user.id, answers, !!ctx.profile)))
    redirect(
      from === "account"
        ? "/app/account?error=about-save"
        : "/app?error=about-save",
    );
  redirect(from === "account" ? "/app/account?done=about" : "/app");
}
export async function resetPassword(form: FormData) {
  const email = z.string().trim().email().max(254).safeParse(form.get("email"));
  if (!email.success) redirect("/app?mode=reset&error=email");
  const jar = await cookies();
  // The reset link signs the user in, then the callback sends them here.
  jar.set("sf-next", "/app/account", { ...cookieOptions, maxAge: 3600 });
  await (
    await account()
  ).auth.resetPasswordForEmail(email.data, {
    redirectTo: origin() + "/auth/callback",
  });
  // The same message whether or not the address has an account.
  redirect("/app?sent=reset");
}
