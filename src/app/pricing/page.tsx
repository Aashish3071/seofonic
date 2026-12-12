import Link from "next/link";
import { SiteFrame } from "@/components/CustomerSite";
export const metadata = {
  title: "Plans and 7-day trial | Seofonic",
  description:
    "Compare Starter, Growth and Agency. Try Seofonic for seven days or run a free website audit without starting a trial.",
};
const plans = [
  [
    "Starter",
    19,
    "For a business publishing about once a week.",
    "4 articles per month",
    "Monthly performance report",
  ],
  [
    "Growth",
    39,
    "For a team publishing several times a week.",
    "12 articles per month",
    "Weekly performance report",
  ],
  [
    "Agency",
    99,
    "For agencies managing SEO across client sites.",
    "30 articles per month across clients",
    "Multi-client reports and team roles",
  ],
] as const;
export default function Pricing() {
  return (
    <SiteFrame>
      <section className="wrap priceHeading">
        <span className="label">Pricing</span>
        <h1>
          Try Seofonic for <em>7 days.</em>
        </h1>
        <p className="lead">
          Explore SEO and AI search tools with one workspace trial. No card
          required. Your trial ends automatically.
        </p>
      </section>
      <div className="wrap bottom">
        <div className="plans">
          {plans.map(([name, amount, desc, articles, report]) => (
            <section key={name}>
              <small>Planned monthly subscription</small>
              <h2>{name}</h2>
              <p>{desc}</p>
              <p>
                <strong>${amount}</strong> USD / month
              </p>
              <ul>
                <li>
                  {name === "Agency" ? "5 client websites" : "One website"}
                </li>
                <li>SEO and AI answer reviews</li>
                <li>{articles}</li>
                <li>{report}</li>
              </ul>
              <Link
                className="action"
                aria-label={"Start 7-day trial for " + name}
                href={"/app?plan=" + name}
              >
                Start 7-day trial
              </Link>
            </section>
          ))}
        </div>
        <div className="auditBand">
          <div>
            <h2>Just need a website audit?</h2>
            <p>Check a public page for free. It won’t start your trial.</p>
          </div>
          <Link className="action black" href="/website-health">
            Free website audit
          </Link>
        </div>
        <div className="copy">
          <h2>Before you start</h2>
          <details open>
            <summary>What happens after seven days?</summary>
            <p>
              Workspace access ends and you won’t be charged. The prices and
              allowances above are planned. Paid checkout hasn’t opened yet.
            </p>
          </details>
          <details>
            <summary>What’s included in the trial?</summary>
            <p>
              All three plans open the same shared sample workspace for seven
              days in this browser. You can review keywords, try an AI answer
              check and edit sample drafts. Keep private client information out
              of the demo.
            </p>
          </details>
          <details>
            <summary>Can I use Seofonic for several clients?</summary>
            <p>
              Starter and Growth cover one website each. Agency is planned for
              five client websites. Separate client workspaces are still in
              development.{" "}
              <Link href="/agencies">Explore an agency workflow</Link>.
            </p>
          </details>
        </div>
      </div>
    </SiteFrame>
  );
}
