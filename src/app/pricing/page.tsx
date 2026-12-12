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
    "For an owner reviewing one article a week.",
    "4 articles per month",
    "Monthly performance report",
  ],
  [
    "Growth",
    39,
    "For a team updating older pages alongside new articles.",
    "12 articles per month",
    "Weekly performance report",
  ],
  [
    "Agency",
    99,
    "For an account team responsible for several clients.",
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
          Use the shared workspace without a card. The plans below show proposed
          monthly prices and allowances. Subscriptions are not yet on sale.
        </p>
      </section>
      <div className="wrap bottom">
        <div className="plans">
          {plans.map(([name, amount, desc, articles, report]) => (
            <section key={name}>
              <h2>{name}</h2>
              <p>{desc}</p>
              <p>
                <strong>${amount}</strong> USD / month
              </p>
              <ul>
                <li>
                  {name === "Agency" ? "5 client websites" : "One website"}
                </li>
                <li>
                  {name === "Starter"
                    ? "Search Console reports and approval before publishing"
                    : name === "Growth"
                      ? "Competitor comparisons and content refreshes"
                      : "Client approval queues"}
                </li>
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
              The trial ends automatically with no charge. Download any AI scan
              evidence you want to keep before the trial expires.
            </p>
          </details>
          <details>
            <summary>What’s included in the trial?</summary>
            <p>
              You can score a keyword, edit a sample article, review a pasted AI
              answer and practise approvals. Live AI searches require an
              operator code. The trial does not connect to a client’s site or
              publish changes.
            </p>
          </details>
          <details>
            <summary>Can I use Seofonic for several clients?</summary>
            <p>
              Private client accounts are in development. For now, review public
              pages with the free audit and keep client information out of the
              shared demo.{" "}
              <Link href="/agencies">Explore an agency workflow</Link>.
            </p>
          </details>
        </div>
      </div>
    </SiteFrame>
  );
}
