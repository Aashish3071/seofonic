import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@/components/site/styles/tokens.css";
import "../account.css";
import "./admin.css";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { requireAdmin } from "@/lib/admin/guard";
import { loadOverview, recordVisit } from "@/lib/admin/load";
import {
  OPERATION_LABELS,
  crawlHealth,
  scopeLabel,
  setupChecks,
  summarizeUsage,
} from "@/lib/admin/overview";
import { activeTrial } from "@/lib/trial";
import { visibleCrawl } from "@/lib/crawler/lifecycle";
import type { CrawlRun } from "@/lib/types";

export const metadata = {
  title: "Admin | Seofonic",
  robots: { index: false, follow: false },
};

const date = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Never";
const time = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
const plural = (n: number, one: string, many = one + "s") =>
  `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

const ROLES: Record<string, string> = {
  owner: "Business owner",
  marketing: "Marketing",
  seo: "SEO",
  agency: "Agency",
  developer: "Developer",
  other: "Other",
};
const CRAWL: Record<string, string> = {
  queued: "Waiting to start",
  running: "Running",
  done: "Finished",
  failed: "Failed",
};

function crawlLabel(crawl: CrawlRun | null, now: number) {
  const c = visibleCrawl(crawl ?? undefined, now);
  return c ? (CRAWL[c.status] ?? c.status) : "Never";
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <section className="account" aria-labelledby="admin-title">
        <div className="container settings admin">
          <div className="settings__head">
            <p className="label">Seofonic admin</p>
            <h1 id="admin-title">Admin</h1>
            <p className="account__lead">
              Who uses Seofonic, their websites, daily usage and background
              checks. Website content isn’t shown here. Every visit to this page
              is recorded.
            </p>
            <Link className="account__link" href="/app">
              Back to your workspace
            </Link>
          </div>
          {children}
        </div>
      </section>
    </SiteShell>
  );
}

function Stop({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Shell>
      <section className="settings__card" aria-labelledby="admin-stop">
        <h2 id="admin-stop">{title}</h2>
        {children}
      </section>
    </Shell>
  );
}

export default async function AdminPage() {
  const { user, db } = await requireAdmin();
  if (!db)
    return (
      <Stop title="The server’s Supabase secret key isn’t set">
        <p className="settings__note">
          Add SUPABASE_SECRET_KEY in Vercel and redeploy. The admin panel reads
          every account, which only that key can do.
        </p>
      </Stop>
    );
  if (!(await recordVisit(db, user, "view_overview")))
    return (
      <Stop title="This visit couldn’t be recorded, so nothing is shown">
        <p className="settings__note">
          Run the migration supabase/migrations/20261222150000_admin_log.sql in
          the Supabase SQL editor, then reload. The panel shows nothing until
          each visit can be recorded.
        </p>
      </Stop>
    );

  let data: Awaited<ReturnType<typeof loadOverview>>;
  try {
    data = await loadOverview(db);
  } catch {
    return (
      <Stop title="The admin figures couldn’t be read">
        <p className="settings__note">
          Supabase didn’t answer as expected. Reload in a minute. If it keeps
          happening, check that SUPABASE_SECRET_KEY in Vercel is this
          project’s secret key.
        </p>
      </Stop>
    );
  }

  const now = Date.now();
  const week = now - 7 * 86_400_000;
  const { users, accounts, sites, members, invites, usage, log } = data;
  const emails = new Map(users.map((u) => [u.id, u.email ?? "No email"]));
  const hostnames = new Map(sites.map((s) => [s.id, s.hostname]));
  const accountOf = new Map(accounts.map((a) => [a.owner_id, a]));
  const profileOf = new Map((data.profiles ?? []).map((p) => [p.user_id, p]));
  const sitesOf = new Map<string, number>();
  for (const s of sites) sitesOf.set(s.owner_id, (sitesOf.get(s.owner_id) ?? 0) + 1);
  const teamOf = new Map<string, number>();
  for (const m of members) teamOf.set(m.workspace_id, (teamOf.get(m.workspace_id) ?? 0) + 1);
  const pending = invites.filter((i) => Date.parse(i.expires_at) > now).length;

  const confirmed = users.filter((u) => u.email_confirmed_at).length;
  const recent = users.filter(
    (u) => u.last_sign_in_at && Date.parse(u.last_sign_in_at) > week,
  ).length;
  const newUsers = users.filter((u) => Date.parse(u.created_at) > week).length;
  const trialsOn = accounts.filter((a) => activeTrial(a.trial_end)).length;
  const { operations, atLimit } = summarizeUsage(usage);
  const crawls = crawlHealth(sites, now);
  const setup = setupChecks();
  const newest = [...users].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  return (
    <Shell>
      <section className="settings__card" aria-labelledby="a-totals">
        <h2 id="a-totals">At a glance</h2>
        <dl className="admin__stats">
          <div>
            <dt>People signed up</dt>
            <dd>{users.length.toLocaleString("en-GB")}</dd>
            <small>
              {plural(confirmed, "confirmed email")}, {newUsers} new this week
            </small>
          </div>
          <div>
            <dt>Signed in this week</dt>
            <dd>{recent.toLocaleString("en-GB")}</dd>
          </div>
          <div>
            <dt>Accounts on an active trial</dt>
            <dd>{trialsOn.toLocaleString("en-GB")}</dd>
            <small>of {plural(accounts.length, "account")}</small>
          </div>
          <div>
            <dt>Websites</dt>
            <dd>{sites.length.toLocaleString("en-GB")}</dd>
            <small>
              {plural(members.length, "team member")}, {pending} pending{" "}
              {pending === 1 ? "invitation" : "invitations"}
            </small>
          </div>
          <div>
            <dt>Search Console connected</dt>
            <dd>{data.connections ? data.connections.size : "–"}</dd>
            {!data.connections && <small>Its migration isn’t run yet</small>}
          </div>
        </dl>
        <p className="settings__note">
          Billing isn’t built yet, so there are no subscriptions or payments to
          show. Every account is on the free trial. Costs aren’t measured yet:
          Seofonic doesn’t record what each AI or Google call costs, so the usage
          below counts attempts, not money.
        </p>
      </section>

      <section className="settings__card" aria-labelledby="a-usage">
        <h2 id="a-usage">Usage and daily limits</h2>
        <p className="settings__note">
          Each count is an attempt reserved before the work starts, including
          ones that later failed. Days run midnight to midnight UTC.
        </p>
        <div className="admin__scroll">
          <table className="admin__table">
            <thead>
              <tr>
                <th scope="col">What</th>
                <th scope="col">Today, everyone</th>
                <th scope="col">Last 7 days</th>
                <th scope="col">Limit per website or person</th>
              </tr>
            </thead>
            <tbody>
              {operations.map((o) => (
                <tr key={o.operation}>
                  <th scope="row">{o.label}</th>
                  <td className={o.today >= o.capAll ? "admin__warn" : undefined}>
                    {o.today} of {o.capAll}
                  </td>
                  <td>{o.week}</td>
                  <td>{o.capEach} a day</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Reached their own limit today</h3>
        {atLimit.length === 0 ? (
          <p className="settings__note">Nobody has reached a daily limit today.</p>
        ) : (
          <ul className="settings__list">
            {atLimit.map((a) => (
              <li key={a.scope + a.operation}>
                <span>
                  <strong>{scopeLabel(a.scope, hostnames, emails)}</strong> ·{" "}
                  {OPERATION_LABELS[a.operation]}, {a.used} today
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="settings__card" aria-labelledby="a-crawls">
        <h2 id="a-crawls">Background crawls</h2>
        <dl className="settings__facts">
          <dt>Running or waiting</dt>
          <dd>{crawls.counts.running}</dd>
          <dt>Last run finished</dt>
          <dd>{crawls.counts.done}</dd>
          <dt>Last run failed</dt>
          <dd>{crawls.counts.failed}</dd>
          <dt>Never crawled</dt>
          <dd>{crawls.counts.never}</dd>
        </dl>
        {crawls.failures.length > 0 && (
          <>
            <h3>Most recent failures</h3>
            <ul className="settings__list">
              {crawls.failures.map((f) => (
                <li key={f.hostname + f.at}>
                  <span>
                    <strong>{f.hostname}</strong> · {time(f.at)} · {f.message}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="settings__card" aria-labelledby="a-setup">
        <h2 id="a-setup">Server settings</h2>
        <p className="settings__note">
          Whether each setting is filled in on this deployment. Values are never
          shown.
        </p>
        <ul className="settings__list">
          {setup.map((s) => (
            <li key={s.label}>
              <span>
                <strong>{s.label}</strong> ·{" "}
                <span className={s.set ? "admin__ok" : "admin__warn"}>
                  {s.set ? "Set" : "Not set"}
                </span>
                {!s.set && (
                  <>
                    {" "}
                    · Add {s.any && s.missing.length > 1 ? "one of " : ""}
                    {s.missing.join(", ")}.{" "}
                    {s.needed}
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="settings__card" aria-labelledby="a-users">
        <h2 id="a-users">People</h2>
        {data.profiles === null && (
          <p className="settings__note">
            Sign-up answers can’t be read: the profiles migration isn’t run yet.
          </p>
        )}
        <div className="admin__scroll">
          <table className="admin__table">
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Company and role</th>
                <th scope="col">Signed up</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">Websites</th>
                <th scope="col">Trial</th>
              </tr>
            </thead>
            <tbody>
              {newest.slice(0, 300).map((u) => {
                const p = profileOf.get(u.id);
                const a = accountOf.get(u.id);
                return (
                  <tr key={u.id}>
                    <th scope="row">
                      {u.email ?? "No email"}
                      {!u.email_confirmed_at && (
                        <small className="admin__warn"> not confirmed</small>
                      )}
                    </th>
                    <td>
                      {p
                        ? `${p.company_name} · ${ROLES[p.job_role] ?? p.job_role} · team ${p.team_size}`
                        : "No answers yet"}
                    </td>
                    <td>{date(u.created_at)}</td>
                    <td>{date(u.last_sign_in_at)}</td>
                    <td>
                      {sitesOf.get(u.id) ?? 0}
                      {a ? ` of ${a.site_limit}` : ""}
                    </td>
                    <td>
                      {!a
                        ? "No website yet"
                        : activeTrial(a.trial_end)
                          ? `Until ${date(a.trial_end)}`
                          : `Ended ${date(a.trial_end)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {users.length > 300 && (
          <p className="settings__note">Showing the newest 300 of {users.length}.</p>
        )}
      </section>

      <section className="settings__card" aria-labelledby="a-sites">
        <h2 id="a-sites">Websites</h2>
        {sites.length === 0 ? (
          <p className="settings__note">No websites have been added yet.</p>
        ) : (
          <div className="admin__scroll">
            <table className="admin__table">
              <thead>
                <tr>
                  <th scope="col">Website</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Added</th>
                  <th scope="col">Team</th>
                  <th scope="col">Last whole-site check</th>
                  <th scope="col">Background crawl</th>
                  <th scope="col">Search Console</th>
                </tr>
              </thead>
              <tbody>
                {sites.slice(0, 300).map((s) => (
                  <tr key={s.id}>
                    <th scope="row">{s.hostname}</th>
                    <td>{emails.get(s.owner_id) ?? "Deleted account"}</td>
                    <td>{date(s.created_at)}</td>
                    <td>{teamOf.get(s.id) ?? 0}</td>
                    <td>{date(s.checked_at)}</td>
                    <td>{crawlLabel(s.crawl, now)}</td>
                    <td>
                      {data.connections
                        ? data.connections.has(s.id)
                          ? "Connected"
                          : "No"
                        : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {sites.length > 300 && (
          <p className="settings__note">Showing the newest 300 of {sites.length}.</p>
        )}
      </section>

      <section className="settings__card" aria-labelledby="a-log">
        <h2 id="a-log">Recent admin visits</h2>
        <ul className="settings__list">
          {log.map((l) => (
            <li key={l.at + l.admin_email}>
              <span>
                <strong>{l.admin_email}</strong> · {time(l.at)} · opened the
                admin panel
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
