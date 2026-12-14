import "./workspace.css";
import { activeTrial } from "@/lib/trial";
import { cookies } from "next/headers";
import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SiteFrame, Intro } from "@/components/CustomerSite";
import { configured } from "@/lib/account";
import { session, verified } from "@/lib/store/workspace";
import {
  emailCode,
  password,
  confirmCode,
  google,
  logout,
  onboard,
  checkOwnership,
} from "./actions";
import { Submit } from "./Submit";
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
    "The sign-in link is invalid or expired. Request a fresh link in this browser.",
  google: "Google sign-in didn’t finish. Please try again or use email.",
  details: "Enter your website, business name, market and goal.",
  site: "We couldn’t read that homepage. Check the public address and use its final domain after any redirects.",
  save: "Your website couldn’t be saved. Please try again.",
  dns: "The record was not found yet. Check the name and value, then retry after DNS updates.",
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
  }>;
}) {
  const { view, error, code, sent, mode } = await searchParams;
  const message =
    error && Object.hasOwn(errors, error) ? (
      <p role="alert">{errors[error]}</p>
    ) : null;
  const ctx = await session(),
    row = ctx?.row;
  const signOut = (
    <form action={logout}>
      <button>Sign out</button>
    </form>
  );
  if (row && activeTrial(row.trial_end)) {
    const ownership = (await verified(row)) ? (
      <span>Domain verified</span>
    ) : (
      <details open={error === "dns"}>
        <summary>Verify website ownership</summary>
        <p>
          Your audit uses public pages. To prove you control {row.hostname}, add
          this TXT record at your DNS provider.
        </p>
        <p>
          Host <code>_seofonic.{row.hostname}</code>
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
        controls={
          <>
            {ownership}
            {signOut}
          </>
        }
        expires={Date.parse(row.trial_end)}
        scansEnabled={Boolean(
          process.env.OPENAI_API_KEY &&
          (process.env.SEO_SCAN_TOKEN?.length ?? 0) >= 24,
        )}
        view={view}
        initialState={row.state}
      />
    );
  }
  const checking = code === "1" && (await cookies()).has("sf-email");
  return (
    <SiteFrame>
      <Intro
        tag="Seofonic workspace"
        title={
          row
            ? "Your trial has ended"
            : ctx
              ? "Add your website"
              : checking
                ? "Check your inbox"
                : "Your private workspace"
        }
      >
        {row
          ? "Your seven days are complete. You haven’t been charged."
          : ctx
            ? "We’ll check your homepage and suggest a business profile for you to review."
            : checking
              ? "Open the sign-in link in this browser or enter the code if your message includes one."
              : "Sign in or create an account. Your 7-day trial starts when you add a website. No card required."}
      </Intro>
      <div className="accountPanel">
        {message}
        {sent && (
          <p role="status">
            Check your inbox to confirm your email, then sign in here.
          </p>
        )}
        {!configured() ? (
          <p>
            Account access is awaiting configuration. You can still check a
            public page below.
          </p>
        ) : row ? null : ctx ? (
          <form action={onboard}>
            <label>
              Business name
              <input
                name="name"
                placeholder="Your business name"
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
                required
              />
            </label>
            <label>
              Target market
              <input
                name="market"
                placeholder="English-speaking small businesses worldwide"
                required
                maxLength={100}
              />
            </label>
            <label>
              What should visitors do?
              <input
                name="goal"
                placeholder="Create their first website"
                required
                maxLength={200}
              />
            </label>
            <Submit busy="Checking your homepage…">Create workspace</Submit>
          </form>
        ) : checking ? (
          <form action={confirmCode}>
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
            <Link href="/app">Return to sign-in</Link>
          </form>
        ) : (
          <>
            {mode !== "link" ? (
              <form action={password}>
                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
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
                      mode === "register" ? "new-password" : "current-password"
                    }
                  />
                </label>
                {mode === "register" && (
                  <>
                    <input type="hidden" name="intent" value="register" />
                    <small>Use at least 10 characters.</small>
                  </>
                )}
                <Submit busy="Please wait…">
                  {mode === "register" ? "Create account" : "Sign in"}
                </Submit>
                <Link
                  href={mode === "register" ? "/app" : "/app?mode=register"}
                >
                  {mode === "register"
                    ? "Already registered? Sign in"
                    : "New to Seofonic? Create an account"}
                </Link>
                <Link href="/app?mode=link">Sign in without a password</Link>
              </form>
            ) : (
              <form action={emailCode}>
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
              <form action={google}>
                <button className="line">Continue with Google</button>
              </form>
            )}
          </>
        )}
        {ctx && (
          <div>
            {ctx.user.email} · {signOut}
          </div>
        )}
        <Link href="/website-health">Free website audit</Link>
      </div>
    </SiteFrame>
  );
}
