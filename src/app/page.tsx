import { SearchExample } from "@/components/SearchExample";
import Link from "next/link";
import { SiteFrame, IndexList } from "@/components/CustomerSite";
import { LandingAuditHero } from "@/components/LandingAuditHero";

export default function Home() {
  return (
    <SiteFrame>
      <section className="vista wrap">
        <div>
          <h1>
            Get found in
            <br /> search and
            <br />
            <em>AI answers.</em>
          </h1>
          <p className="lead">
            Seofonic checks your web pages, helps you choose which searches to
            target and shows whether an AI answer names your business or links
            to your site.
          </p>
          <div className="buttons">
            <Link className="action" href="/app">
              Try for 7 days
            </Link>
            <Link className="line" href="/website-health">
              Free website audit
            </Link>
          </div>
        </div>
        <SearchExample />
      </section>
      <section className="wrap space">
        <div className="row">
          <h2>Where are you losing customers?</h2>
          <Link className="line" href="/products">
            Explore all tools
          </Link>
        </div>
        <IndexList
          items={[
            {
              slug: "keyword-research",
              name: "The wrong visitors arrive",
              summary:
                "A search for instructions and a request for a quote can use almost the same words. Check which one your page serves.",
              status: "Keyword research",
            },
            {
              slug: "content-creation",
              name: "People leave before booking",
              summary:
                "Read the offer from a buyer’s perspective. Check the price, conditions and details that would make someone hesitate.",
              status: "Content review",
            },
            {
              slug: "ai-seo",
              name: "Another site gets the credit",
              summary:
                "Inspect an AI response to see which sources it uses, even when it names your business.",
              status: "AI SEO",
            },
          ]}
        />
      </section>
      <section className="wash">
        <div className="wrap split space">
          <div>
            <h2>Check a page you rely on</h2>
            <p className="lead">
              Paste a public URL to see which checks passed, what needs
              attention and how to investigate. The audit is free and separate
              from the trial.
            </p>
          </div>
          <LandingAuditHero />
        </div>
      </section>
      <section className="wrap space">
        <div className="row">
          <h2>Who manages your website?</h2>
          <Link className="line" href="/resources">
            30-day SEO guide
          </Link>
        </div>
        <IndexList
          items={[
            {
              slug: "small-business",
              name: "Business owners",
              summary:
                "Match your service description to the jobs you actually want to take.",
            },
            {
              slug: "marketing-teams",
              name: "Marketing teams",
              summary:
                "Turn a sales objection into a brief with a named reviewer and a clear next step.",
            },
            {
              slug: "agencies",
              name: "Agencies",
              summary:
                "Bring a proposed edit, its supporting evidence and a way to measure it to your next client meeting.",
            },
            {
              slug: "seo-professionals",
              name: "SEO specialists",
              summary:
                "Investigate searches that send customers to two different pages.",
            },
          ]}
        />
      </section>
    </SiteFrame>
  );
}
