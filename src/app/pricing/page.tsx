import Link from "next/link";
import { SiteFrame, Intro } from "@/components/CustomerSite";
export const metadata = {
  title: "Pricing and free website check | Seofonic",
  description:
    "Try a website check for free and compare proposed prices for Starter and Growth.",
};
const plans = [
  [
    "Free",
    "0",
    "Check a public page and see suggested fixes.",
    "",
    "Basic website check",
  ],
  [
    "Starter",
    "19",
    "Plan a new article each week.",
    "4 articles a month",
    "Monthly report",
  ],
  [
    "Growth",
    "39",
    "Publish several times a week.",
    "12 articles a month",
    "Weekly report",
  ],
];
export default function Pricing() {
  return (
    <SiteFrame>
      <Intro tag="Pricing" title="Start with a free website check">
        No account or card needed. The paid plans below are proposals. Prices
        and allowances may change before launch.
      </Intro>
      <div className="wrap bottom">
        <div className="plans">
          {plans.map(([name, amount, desc, articles, report], i) => (
            <section key={name}>
              <small>{i ? "Proposed" : "Available now"}</small>
              <h2>{name}</h2>
              <p>
                <strong>${amount}</strong> USD / month
              </p>
              <p>{desc}</p>
              <ul>
                <li>{report}</li>
                {i > 0 && (
                  <>
                    <li>One website</li>
                    <li>{articles}</li>
                  </>
                )}
              </ul>
              {i === 0 ? (
                <Link className="action" href="/website-health">
                  Check my website
                </Link>
              ) : (
                <p>Coming later</p>
              )}
            </section>
          ))}
        </div>
        <div className="copy">
          <h2>Pricing questions</h2>
          <details open>
            <summary>What can I use today?</summary>
            <p>
              Run a check on a public page or{" "}
              <Link href="/products">explore the demo tools</Link>. You won’t be
              enrolled in a subscription.
            </p>
          </details>
          <details>
            <summary>Can I manage multiple clients?</summary>
            <p>
              Separate client workspaces and agency pricing are still in
              development. You can{" "}
              <Link href="/agencies">try a sample client review</Link> today.
            </p>
          </details>
          <details>
            <summary>Can I buy a plan now?</summary>
            <p>
              Paid subscriptions are closed while we test the plans. You can
              keep using the free website check.
            </p>
          </details>
        </div>
      </div>
    </SiteFrame>
  );
}
