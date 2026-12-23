import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@/components/site/styles/tokens.css";
import "./workspace.css";
import "./account.css";
import { activeTrial } from "@/lib/trial";
import { cookies } from "next/headers";
import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SiteShell } from "@/components/site/SiteShell";
import { configured } from "@/lib/account";
import { session, storeProfile, verified } from "@/lib/store/workspace";
import { signupAnswers, suggestedName } from "@/lib/profile";
import { ProfileFields } from "./ProfileFields";
import { GoogleButton } from "./GoogleButton";
import {
  emailCode,
  password,
  confirmCode,
  google,
  logout,
  onboard,
  checkOwnership,
  resetPassword,
  saveProfile,
} from "./actions";
import { selectSite } from "./account/actions";
import { ROLE_LABELS } from "@/lib/store/roles";
import { Submit } from "./Submit";
import { sourceStatesFromEnv } from "@/lib/engine/sources/env";
import { serpConfigured } from "@/lib/competitors/serp";
import { aiProvider } from "@/lib/llm/gateway";
import { publicState } from "@/lib/content/publish";
import { consoleConfig, connection } from "@/lib/seo/console";
import { analyticsConfig, analyticsGrant } from "@/lib/seo/analytics";
import { serviceAccountEmail } from "@/lib/engine/sources/searchConsole";
import { pagesFor } from "@/lib/engine/collect";
import type { SourceState } from "@/lib/engine/model";
export const metadata = {
  title: "Your workspace | Seofonic",
  robots: { index: false },
};
const errors: Record<string, string> = {
  login: "Check your email and password, or use the sign-in link below.",
  register:
    "Use a valid email address and at least 10 characters for your password. If you already have an account, sign in.",
  email:
    "We couldn’t send a code. Check your email address and try again in a minute.",
  code: "That code is incorrect or expired. Try again or request a new one.",
  callback:
    "That sign-in didn’t finish. If you were confirming your email, it’s usually confirmed already, so sign in with your password. Otherwise request a fresh link in this browser, or try Google again.",
  send: "We couldn’t send your confirmation email just now. Please try again later, or continue with Google.",
  exists: "An account already uses that email address. Sign in, or reset your password.",
  unconfirmed:
    "Confirm your email first with the link we sent you. Can’t find it? Use “Sign in without a password” to get a new link.",
  google: "Google sign-in didn’t finish. Please try again or use email.",
  details: "Enter your website, business name, market and goal.",
  about:
    "Answer the required questions: your name, company name, role and team size.",
  "about-save": "Your answers couldn’t be saved. Please try again.",
  site: "We couldn’t read that homepage. Check the public address and use its final domain after any redirects.",
  save: "Your website couldn’t be saved. Please try again.",
  quota: "Daily website check limit reached. Try again after midnight UTC.",
  unavailable: "Website checks are temporarily unavailable. Try again shortly.",
  dns: "The record was not found yet. Check the name and value, then retry after DNS updates.",
};
const sentMessages: Record<string, string> = {
  yes: "Check your inbox to confirm your email, then sign in here.",
  reset:
    "If an account uses that address, we’ve emailed a link to set a new password. Open it in this browser.",
  signedout: "You’ve been signed out on every device.",
  deleted: "Your account and the data Seofonic held for it have been deleted.",
};
export default async function AppPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    error?: string;
    code?: string;
    sent?: string;
    mode?: string;
    new?: string;
  }>;
}) {
  const { view, error, code, sent, mode, new: adding } = await searchParams;
  const message =
    error && Object.hasOwn(errors, error) ? (
      <p role="alert" className="account__alert">
        {errors[error]}
      </p>
    ) : null;
  const ctx = await session();
  // Answers given at sign-up wait with the user until the email is
  // confirmed; save them on the first signed-in visit.
  let profile = ctx?.profile;
  if (ctx && profile === null) {
    const answers = signupAnswers(ctx.user.user_metadata);
    if (answers && (await storeProfile(ctx.user.id, answers, false)))
      profile = { ...answers, updated_at: new Date().toISOString() };
  }
  const asking = !!ctx && profile === null;
  const addingSite = adding === "1" && !!ctx?.canAddSite;
  const row = addingSite ? null : ctx?.row;
  const signOut = (
    <form action={logout}>
      <button>Sign out</button>
    </form>
  );
  if (ctx && !asking && row && activeTrial(row.trial_end)) {
    const owned = await verified(row);
    // Before the first analysis, show which sources the server has switched
    // on. Nothing here has been read yet, so "On" only means "switched on".
    const pages = pagesFor(row.state);
    const sources: SourceState[] = [
      pages.length
        ? { source: "crawl", status: "connected", fetchedAt: pages[0].crawledAt }
        : { source: "crawl", status: "not_enough_data", reason: "Run a website check first." },
      ...sourceStatesFromEnv().map((s): SourceState =>
        s.source === "search_console" && s.status === "connected" && !owned
          ? {
              source: "search_console",
              status: "not_connected",
              reason: "Verify that you own this website first.",
              howToConnect:
                "Add the DNS record shown at the top of the workspace. Seofonic reads Search Console only for websites their owner has verified.",
            }
          : s,
      ),
    ];
    const oauth = consoleConfig() && row.role === "owner"
      ? await connection(row.id,"",true).then(p => p ? "linked" as const : "ready" as const).catch(() => "error" as const)
      : undefined;
    const analyticsOAuth = analyticsConfig() && row.role === "owner"
      ? await analyticsGrant(row.id, true).then(g => g ? "linked" as const : "ready" as const).catch(() => "error" as const)
      : undefined;
    const ownership = owned ? (
      <span>Domain verified</span>
    ) : row.role !== "owner" ? null : (
      <details open={error === "dns"}>
        <summary>Verify website ownership</summary>
        <p>
          Your audit uses public pages. To prove you control {row.hostname}, add
          this TXT record at your DNS provider.
        </p>
        <p>
          Host <code>_seofonic.{row.hostname}</code>. If your provider automatically adds {row.hostname}, enter only <code>_seofonic</code>.
        </p>
        <p>
          Value <code>seofonic={row.challenge}</code>
        </p>
        {message}
        <form action={checkOwnership}>
          <Submit busy="Checking…">Check DNS record</Submit>
        </form>
      </details>
    );
    return (
      <WorkspaceShell
        key={row.id}
        workspaceId={row.id}
        readOnly={row.role === "viewer"}
        isOwner={row.role === "owner"}
        sources={sources}
        searchOAuth={oauth}
        analyticsOAuth={analyticsOAuth}
        serviceAccount={serviceAccountEmail(process.env.GOOGLE_SERVICE_ACCOUNT_JSON)}
        ownershipVerified={owned}
        hostname={row.hostname}
        controls={
          <>
            {ownership}
            <div className="siteTools">
              {ctx.sites.length > 1 ? (
                <form action={selectSite} className="siteSwitch">
                  <select
                    name="site"
                    aria-label="Website"
                    defaultValue={row.id}
                  >
                    {ctx.sites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.hostname}
                        {s.role === "owner"
                          ? ""
                          : ` (${ROLE_LABELS[s.role].toLowerCase()})`}
                      </option>
                    ))}
                  </select>
                  <button>Open</button>
                </form>
              ) : null}
              {ctx.canAddSite && (
                <Link href="/app?new=1">Add a website</Link>
              )}
              <Link href="/app/account">Account and team</Link>
              {signOut}
            </div>
          </>
        }
        expires={Date.parse(row.trial_end)}
        scansEnabled={Boolean(
          process.env.OPENAI_API_KEY &&
          (process.env.SEO_SCAN_TOKEN?.length ?? 0) >= 24,
        )}
        view={view}
        aiProvider={aiProvider()}
        serpEnabled={serpConfigured()}
        initialState={publicState(row.state)}
      />
    );
  }
  const checking = code === "1" && (await cookies()).has("sf-email");
  const title = asking
    ? "Tell us about you"
    : row
      ? "Your trial has ended"
      : ctx
        ? ctx.sites.length
          ? "Add another website"
          : "Add your website"
        : checking
          ? "Check your inbox"
          : mode === "register"
            ? "Create your workspace"
            : mode === "reset"
              ? "Set a new password"
              : "Sign in to your workspace";
  const lead = asking
    ? "A few quick questions so Seofonic fits your business. You only answer them once."
    : row
      ? "Your seven days are complete. You haven’t been charged."
      : ctx
        ? "We’ll check your homepage and suggest a business profile for you to review."
        : checking
          ? "Open the sign-in link in this browser, or enter the code if your message includes one."
          : mode === "reset"
            ? "We’ll email you a link. It signs you in so you can choose a new password."
            : "Your 7-day trial starts when you add a website. No card needed.";
  return (
    <SiteShell>
      <section className="account" aria-labelledby="account-title">
        <div className="container account__inner">
          <div className="account__intro">
            <p className="label">Seofonic workspace</p>
            <h1 id="account-title">{title}</h1>
            <p className="account__lead">{lead}</p>
            {!row && !asking && (
              <ul className="account__points">
                <li>
                  <strong>Website check.</strong> 14 checks, a score out of 100,
                  and each fix turned into a task with an owner and a date.
                </li>
                <li>
                  <strong>Keyword scoring.</strong> Rate a search by how much
                  it’s worth to your business.
                </li>
                <li>
                  <strong>Private to your team.</strong> Only you and the people
                  you invite can see your workspace.
                </li>
              </ul>
            )}
          </div>
          <div className="account__card">
            {message}
            {sent && Object.hasOwn(sentMessages, sent) && (
              <p role="status" className="account__status">
                {sentMessages[sent]}
              </p>
            )}
            {!configured() ? (
              <p>
                Account access is awaiting configuration. You can still check a
                public page with the free website audit.
              </p>
            ) : asking && ctx ? (
              <form action={saveProfile} className="account__form">
                <ProfileFields
                  values={{ full_name: suggestedName(ctx.user.user_metadata) }}
                />
                <Submit busy="Saving…">Continue</Submit>
              </form>
            ) : row ? (
              <div className="account__done">
                <p>
                  {row.role === "owner"
                    ? `Your workspace for ${row.hostname} is saved.`
                    : `The trial for ${row.hostname}, shared with you, has ended.`}{" "}
                  Paid plans aren’t open yet. The free website audit is still
                  yours to use.
                </p>
                <Link className="btn btn--primary" href="/website-health">
                  Run a free website audit
                </Link>
                <Link className="account__link" href="/app/account">
                  Your websites, team and data
                </Link>
              </div>
            ) : ctx ? (
              <form action={onboard} className="account__form">
                {/* The company name from sign-up fills the first website's
                    business name, but it stays editable: a website can be
                    added under any name. */}
                <label>
                  Business name
                  <input
                    name="name"
                    placeholder="Your business name"
                    defaultValue={
                      ctx.sites.length ? "" : (profile?.company_name ?? "")
                    }
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Website
                  <input
                    name="url"
                    placeholder="yourbusiness.com"
                    autoCapitalize="none"
                    defaultValue={
                      ctx.sites.length
                        ? ""
                        : (profile?.company_website ?? "").replace(
                            /^https:\/\//,
                            "",
                          )
                    }
                    required
                  />
                </label>
                <label>
                  Target market
                  <input
                    name="market"
                    placeholder="Who do you serve and where?"
                    required
                    maxLength={100}
                  />
                </label>
                <label>
                  What should visitors do?
                  <input
                    name="goal"
                    placeholder="What action should customers take?"
                    required
                    maxLength={200}
                  />
                </label>
                <Submit busy="Checking your homepage…">Create workspace</Submit>
                {addingSite && (
                  <Link className="account__link" href="/app">
                    Back to your workspace
                  </Link>
                )}
              </form>
            ) : checking ? (
              <form action={confirmCode} className="account__form">
                <label>
                  Email code
                  <input
                    name="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                  />
                </label>
                <Submit busy="Signing in…">Verify code</Submit>
                <Link className="account__link" href="/app">
                  Return to sign-in
                </Link>
              </form>
            ) : mode === "reset" ? (
              <form action={resetPassword} className="account__form">
                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    required
                  />
                </label>
                <Submit busy="Sending…">Email me a reset link</Submit>
                <Link className="account__link" href="/app">
                  Return to sign-in
                </Link>
              </form>
            ) : (
              <>
                {mode !== "link" ? (
                  <form action={password} className="account__form">
                    <label>
                      Email address
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder="you@company.com"
                        required
                      />
                    </label>
                    <label>
                      Password
                      <input
                        name="password"
                        type="password"
                        required
                        minLength={mode === "register" ? 10 : 1}
                        autoComplete={
                          mode === "register"
                            ? "new-password"
                            : "current-password"
                        }
                      />
                    </label>
                    {mode === "register" && (
                      <>
                        <input type="hidden" name="intent" value="register" />
                        <small>Use at least 10 characters.</small>
                        <ProfileFields />
                      </>
                    )}
                    <Submit busy="Please wait…">
                      {mode === "register" ? "Create account" : "Sign in"}
                    </Submit>
                  </form>
                ) : (
                  <form action={emailCode} className="account__form">
                    <label>
                      Email address
                      <input
                        name="email"
                        required
                        type="email"
                        autoComplete="email"
                        placeholder="you@company.com"
                      />
                    </label>
                    <Submit busy="Sending…">Email me a sign-in link</Submit>
                  </form>
                )}
                {process.env.GOOGLE_SIGN_IN === "true" && (
                  <>
                    <p className="account__or">
                      <span>or</span>
                    </p>
                    {process.env.GOOGLE_CLIENT_ID ? (
                      <GoogleButton
                        clientId={process.env.GOOGLE_CLIENT_ID}
                        register={mode === "register"}
                      />
                    ) : (
                      <form action={google}>
                        <button className="btn btn--secondary account__wide">
                          Continue with Google
                        </button>
                      </form>
                    )}
                  </>
                )}
                <div className="account__links">
                  {mode !== "register" && (
                    <Link href="/app?mode=reset">Forgot your password?</Link>
                  )}
                  {mode === "link" ? (
                    <Link href="/app">Sign in with a password</Link>
                  ) : (
                    <Link href="/app?mode=link">
                      Sign in without a password
                    </Link>
                  )}
                  <Link
                    href={mode === "register" ? "/app" : "/app?mode=register"}
                  >
                    {mode === "register"
                      ? "Already registered? Sign in"
                      : "New to Seofonic? Create an account"}
                  </Link>
                </div>
              </>
            )}
            {ctx && (
              <div className="account__signed">
                Signed in as {ctx.user.email}
                <span className="account__signedLinks">
                  <Link href="/app/account">Account</Link>
                  {signOut}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
