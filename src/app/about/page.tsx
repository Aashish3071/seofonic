import Link from "next/link";
import { SiteFrame, Intro } from "@/components/CustomerSite";
export const metadata = {
  title: "About Seofonic | How we evaluate SEO work",
  description:
    "Learn what Seofonic checks on a public page, how it handles uncertain information and which decisions stay with your team.",
};
export default function About() {
  return (
    <SiteFrame>
      <Intro tag="About Seofonic" title="Why we start with a customer question">
        A business owner wants to know why a service page gets visits but few
        enquiries. A writer wants to know which details are missing. Both need a
        reason to change the page before they spend time rewriting it.
      </Intro>
      <article className="copy bottom">
        <h2>What we look for</h2>
        <p>
          Seofonic helps small businesses and the teams that work with them
          connect a search to a decision. If a visitor needs a delivery date, a
          paragraph about great customer care won’t help. The useful change
          might be a single sentence about order deadlines.
        </p>
        <h2>Where the evidence comes from</h2>
        <p>
          The public audit checks what a page returns when we request it. A
          missing title is observable. A claim that the title cost you a sale is
          a hypothesis. We keep those two kinds of information separate and show
          which checks we couldn’t complete.
        </p>
        <h2>Who approves a change?</h2>
        <p>
          The person responsible for the business should confirm its services,
          prices and claims. You can correct details extracted from your
          homepage in your private workspace. It has no permission to publish to
          your website. Authorised WordPress publishing and private Search
          Console reporting are planned.
        </p>
        <h2>What counts as a result</h2>
        <p>
          A shop might measure orders for a specific service. An agency might
          report enquiries that meet the client’s brief. Search clicks and AI
          mentions help explain where customers find you, but neither guarantees
          business or a particular ranking.
        </p>
        <Link className="line" href="/resources">
          Plan your first month
        </Link>
      </article>
    </SiteFrame>
  );
}
