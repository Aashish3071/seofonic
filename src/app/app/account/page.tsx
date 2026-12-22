import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@/components/site/styles/tokens.css";
import "../account.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteShell } from "@/components/site/SiteShell";
import { account } from "@/lib/account";
import { session } from "@/lib/store/workspace";
import { ROLE_LABELS } from "@/lib/store/roles";
import { activeTrial } from "@/lib/trial";
import { isAdmin } from "@/lib/admin/access";
import { Submit } from "../Submit";
import { logout, saveProfile } from "../actions";
import { ProfileFields } from "../ProfileFields";
import {
  acceptInvite,
  cancelInvite,
  changeRole,
  declineInvite,
  deleteAccount,
  deleteSite,
  invite,
  leaveSite,
  removeMember,
  saveEmails,
  selectSite,
  setPassword,
  signOutEverywhere,
} from "./actions";

export const metadata = {
  title: "Account and team | Seofonic",
  robots: { index: false },
};

const errors: Record<string, string> = {
  password: "Use at least 10 characters for your new password.",
  "password-save":
    "Your password wasn’t changed. If you signed in a while ago, sign in again and retry.",
  invite: "Enter a valid email address and choose a role.",
  "invite-self": "You already own this website.",
  "team-full": "A website can have up to 20 team members and invitations.",
  accept: "That invitation has expired or was cancelled.",
  team: "That change didn’t save. Reload and try again.",
  limit:
    "Your account has reached its number of websites. Delete one to add another.",
  duplicate: "That website is already in your account.",
  "confirm-site": "Type the website’s address exactly to delete it.",
  "delete-site": "The website couldn’t be deleted. Reload and try again.",
  "confirm-account": "Type your email address exactly to delete your account.",
  about:
    "Answer the required questions: your name, company name, role and team size. A company website must be a public address like yourbusiness.com.",
  "about-save": "Your answers weren’t saved. Please try again.",
  emails: "Your email choices weren’t saved. Please try again.",
  "delete-account":
    "Your account couldn’t be deleted. Nothing was removed. Try again, or contact us.",
};
const done: Record<string, string> = {
  password: "Your new password is saved.",
  invited:
    "Invitation saved. Tell them to sign in at seofonic.com/app with that email address.",
  updated: "Saved.",
  about: "Your details are saved.",
  emails: "Your email choices are saved.",
  left: "You’ve left that website.",
  "site-deleted": "The website and everything saved for it have been deleted.",
};
const providers: Record<string, string> = {
  email: "Email and password or email link",
  google: "Google",
};
const date = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Not yet";

type Member = {
  workspace_id: string;
  user_id: string;
  email: string;
  role: "editor" | "viewer";
};
type Invite = {
  id: string;
  workspace_id: string;
  email: string;
  role: "editor" | "viewer";
  hostname: string;
  invited_by_email: string;
  expires_at: string;
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; done?: string }>;
}) {
  const ctx = await session();
  if (!ctx) redirect("/app");
  const { error, done: ok } = await searchParams;
  const client = await account();
  const [membersRes, invitesRes, emailsRes] = await Promise.all([
    client.from("seofonic_members").select("*").order("created_at"),
    client.from("seofonic_invites").select("*").order("created_at"),
    client
      .from("seofonic_email_settings")
      .select("weekly, monthly, alerts")
      .eq("user_id", ctx.user.id)
      .maybeSingle(),
  ]);
  // Undefined until the email migration is applied, so the section stays hidden.
  const emails = emailsRes.error
    ? undefined
    : ((emailsRes.data ?? { weekly: true, monthly: true, alerts: true }) as {
        weekly: boolean;
        monthly: boolean;
        alerts: boolean;
      });
  const members = (membersRes.data ?? []) as Member[];
  const invites = ((invitesRes.data ?? []) as Invite[]).filter(
    (i) => Date.parse(i.expires_at) > Date.now(),
  );
  const myEmail = ctx.user.email?.toLowerCase() ?? "";
  const forMe = invites.filter((i) => i.email === myEmail);
  const owned = ctx.sites.filter((s) => s.role === "owner");
  const methods = [
    ...new Set((ctx.user.identities ?? []).map((i) => i.provider)),
  ];
  const google = process.env.GOOGLE_SIGN_IN === "true";

  return (
    <SiteShell>
      <section className="account" aria-labelledby="account-title">
        <div className="container settings">
          <div className="settings__head">
            <p className="label">Seofonic workspace</p>
            <h1 id="account-title">Account and team</h1>
            <p className="account__lead">
              Your sign-in, your websites, who can see them, and your data.
            </p>
            <Link className="account__link" href="/app">
              Back to your workspace
            </Link>
            {isAdmin(ctx.user) && (
              <>
                {" · "}
                <Link className="account__link" href="/app/admin">
                  Admin panel
                </Link>
              </>
            )}
          </div>
          {error && Object.hasOwn(errors, error) && (
            <p role="alert" className="account__alert">
              {errors[error]}
            </p>
          )}
          {ok && Object.hasOwn(done, ok) && (
            <p role="status" className="account__status">
              {done[ok]}
            </p>
          )}

          {forMe.length > 0 && (
            <section className="settings__card" aria-labelledby="s-invites">
              <h2 id="s-invites">Invitations for you</h2>
              <ul className="settings__list">
                {forMe.map((i) => (
                  <li key={i.id}>
                    <span>
                      <strong>{i.hostname}</strong> as{" "}
                      {ROLE_LABELS[i.role].toLowerCase()}, from{" "}
                      {i.invited_by_email}. Expires {date(i.expires_at)}.
                    </span>
                    <span className="settings__actions">
                      <form action={acceptInvite}>
                        <input type="hidden" name="invite" value={i.id} />
                        <button className="btn btn--primary">Accept</button>
                      </form>
                      <form action={declineInvite}>
                        <input type="hidden" name="invite" value={i.id} />
                        <button className="settings__plain">Decline</button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="settings__card" aria-labelledby="s-you">
            <h2 id="s-you">You</h2>
            <dl className="settings__facts">
              <dt>Email</dt>
              <dd>{ctx.user.email}</dd>
              <dt>Sign-in methods</dt>
              <dd>
                {methods.map((m) => providers[m] ?? m).join(", ") || "Email"}
              </dd>
              <dt>Account created</dt>
              <dd>{date(ctx.user.created_at)}</dd>
              <dt>Last sign-in</dt>
              <dd>{date(ctx.user.last_sign_in_at)}</dd>
            </dl>
            {google && !methods.includes("google") && (
              <p className="settings__note">
                You can also use Continue with Google on the sign-in page with
                this same address. It opens this account.
              </p>
            )}
            <form action={setPassword} className="account__form settings__row">
              <label>
                {methods.includes("email") ? "New password" : "Add a password"}
                <input
                  name="password"
                  type="password"
                  minLength={10}
                  autoComplete="new-password"
                  required
                />
              </label>
              <small>Use at least 10 characters.</small>
              <Submit busy="Saving…">Save password</Submit>
            </form>
            <div className="settings__row settings__actions">
              <form action={logout}>
                <button className="settings__plain">Sign out here</button>
              </form>
              <form action={signOutEverywhere}>
                <button className="settings__plain">
                  Sign out on every device
                </button>
              </form>
            </div>
          </section>

          {ctx.profile !== undefined && (
            <section className="settings__card" aria-labelledby="s-about">
              <h2 id="s-about">About you and your company</h2>
              <p className="settings__note">
                What you told us when you signed up. Change it any time.
              </p>
              <form action={saveProfile} className="account__form">
                <input type="hidden" name="from" value="account" />
                <ProfileFields values={ctx.profile ?? {}} website />
                <Submit busy="Saving…">Save details</Submit>
              </form>
            </section>
          )}

          <section className="settings__card" aria-labelledby="s-sites">
            <h2 id="s-sites">Websites</h2>
            {ctx.sites.length === 0 ? (
              <p className="settings__note">You haven’t added a website yet.</p>
            ) : (
              <ul className="settings__list">
                {ctx.sites.map((s) => (
                  <li key={s.id}>
                    <span>
                      <strong>{s.hostname}</strong> · {ROLE_LABELS[s.role]}
                      {" · "}
                      {activeTrial(s.trial_end)
                        ? `Trial until ${date(s.trial_end)}`
                        : "Trial ended"}
                    </span>
                    <span className="settings__actions">
                      <form action={selectSite}>
                        <input type="hidden" name="site" value={s.id} />
                        <button className="settings__plain">Open</button>
                      </form>
                      {s.role !== "owner" && (
                        <form action={leaveSite}>
                          <input type="hidden" name="site" value={s.id} />
                          <button className="settings__plain">Leave</button>
                        </form>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {ctx.canAddSite ? (
              <Link className="btn btn--secondary" href="/app?new=1">
                Add a website
              </Link>
            ) : (
              <p className="settings__note">
                Your account can have {ctx.siteLimit}{" "}
                {ctx.siteLimit === 1 ? "website" : "websites"}. The trial covers
                one.
              </p>
            )}
          </section>

          {owned.map((s) => {
            const team = members.filter((m) => m.workspace_id === s.id);
            const pending = invites.filter(
              (i) => i.workspace_id === s.id && i.email !== myEmail,
            );
            return (
              <section
                key={s.id}
                className="settings__card"
                aria-labelledby={"s-team-" + s.id}
              >
                <h2 id={"s-team-" + s.id}>Team for {s.hostname}</h2>
                <p className="settings__note">
                  Editors can change the workspace. Viewers can only look. Only
                  you can invite people, verify the domain or delete the
                  website.
                </p>
                <ul className="settings__list">
                  <li>
                    <span>
                      <strong>{ctx.user.email}</strong> · Owner (you)
                    </span>
                  </li>
                  {team.map((m) => (
                    <li key={m.user_id}>
                      <span>
                        <strong>{m.email}</strong> · {ROLE_LABELS[m.role]}
                      </span>
                      <span className="settings__actions">
                        <form action={changeRole}>
                          <input type="hidden" name="site" value={s.id} />
                          <input type="hidden" name="user" value={m.user_id} />
                          <input
                            type="hidden"
                            name="role"
                            value={m.role === "editor" ? "viewer" : "editor"}
                          />
                          <button className="settings__plain">
                            Make {m.role === "editor" ? "viewer" : "editor"}
                          </button>
                        </form>
                        <form action={removeMember}>
                          <input type="hidden" name="site" value={s.id} />
                          <input type="hidden" name="user" value={m.user_id} />
                          <button className="settings__plain">Remove</button>
                        </form>
                      </span>
                    </li>
                  ))}
                  {pending.map((i) => (
                    <li key={i.id}>
                      <span>
                        <strong>{i.email}</strong> · {ROLE_LABELS[i.role]},
                        invited, until {date(i.expires_at)}
                      </span>
                      <form action={cancelInvite}>
                        <input type="hidden" name="invite" value={i.id} />
                        <button className="settings__plain">Cancel</button>
                      </form>
                    </li>
                  ))}
                </ul>
                <form action={invite} className="settings__invite">
                  <input type="hidden" name="site" value={s.id} />
                  <label>
                    Email address
                    <input
                      type="email"
                      name="email"
                      placeholder="teammate@company.com"
                      required
                    />
                  </label>
                  <label>
                    Role
                    <select name="role" defaultValue="editor">
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </label>
                  <Submit busy="Saving…">Invite</Submit>
                </form>
                <p className="settings__note">
                  Seofonic doesn’t email the invitation. Tell them to sign in at
                  seofonic.com/app with that address within 14 days; the
                  invitation waits on this page for them.
                </p>
                <details className="settings__danger">
                  <summary>Delete {s.hostname}</summary>
                  <p>
                    This deletes the website’s workspace for everyone: its
                    audits, business profile, keywords, tasks, content, AI
                    answer checks and team access. It can’t be undone. Your
                    trial clock doesn’t restart if you add it again.
                  </p>
                  <form action={deleteSite} className="account__form">
                    <input type="hidden" name="site" value={s.id} />
                    <label>
                      Type {s.hostname} to confirm
                      <input
                        name="confirm"
                        autoComplete="off"
                        autoCapitalize="none"
                        required
                      />
                    </label>
                    <Submit busy="Deleting…">Delete website</Submit>
                  </form>
                </details>
              </section>
            );
          })}

          {emails && (
            <section
              className="settings__card"
              id="emails"
              aria-labelledby="s-emails"
            >
              <h2 id="s-emails">Emails</h2>
              <p className="settings__note">
                Seofonic emails you about every website you can open. Each
                email uses only what Seofonic has checked on that website.
              </p>
              <form action={saveEmails} className="account__form">
                <label className="settings__check">
                  <input
                    type="checkbox"
                    name="weekly"
                    defaultChecked={emails.weekly}
                  />{" "}
                  Weekly report, on Mondays: what was fixed and published,
                  problems, approvals waiting and what’s coming up
                </label>
                <label className="settings__check">
                  <input
                    type="checkbox"
                    name="monthly"
                    defaultChecked={emails.monthly}
                  />{" "}
                  Monthly report, on the 1st: the same for the whole month
                </label>
                <label className="settings__check">
                  <input
                    type="checkbox"
                    name="alerts"
                    defaultChecked={emails.alerts}
                  />{" "}
                  Alerts: a check or publish that failed, a connection that
                  stopped working, a critical problem, or a used-up allowance
                </label>
                <Submit busy="Saving…">Save email choices</Submit>
              </form>
              {ctx.row && (
                <p className="settings__note">
                  See what you’d get today for {ctx.row.hostname}:{" "}
                  <a href="/api/reports/preview?kind=weekly" target="_blank">
                    weekly report
                  </a>
                  ,{" "}
                  <a href="/api/reports/preview?kind=monthly" target="_blank">
                    monthly report
                  </a>{" "}
                  or{" "}
                  <a href="/api/reports/preview?kind=alerts" target="_blank">
                    alerts
                  </a>
                  .
                </p>
              )}
            </section>
          )}

          <section className="settings__card" aria-labelledby="s-data">
            <h2 id="s-data">Your data</h2>
            <p className="settings__note">
              Download everything Seofonic holds for your account as a JSON
              file: your account details and sign-up answers, every website you
              own with its full workspace, their teams and invitations, and the
              websites shared with you.
            </p>
            <a
              className="btn btn--secondary"
              href="/api/account/export"
              download
            >
              Download my data
            </a>
            <details className="settings__danger">
              <summary>Delete my account</summary>
              <p>
                This permanently deletes your sign-in, every website you own and
                everything saved for them, their team access and invitations,
                your access to websites others shared with you, and invitations
                sent to your address. It can’t be undone.
              </p>
              <p>
                Download your data first if you want a copy. A DNS record you
                added at your domain provider stays there until you remove it.
              </p>
              <form action={deleteAccount} className="account__form">
                <label>
                  Type your email address to confirm
                  <input
                    name="confirm"
                    type="email"
                    autoComplete="off"
                    required
                  />
                </label>
                <Submit busy="Deleting…">Delete my account</Submit>
              </form>
            </details>
          </section>
        </div>
      </section>
    </SiteShell>
  );
}
