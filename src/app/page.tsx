import { Solutions } from "@/components/Solutions";
import { SearchExample } from "@/components/SearchExample";
import Link from "next/link";
import { SiteFrame, IndexList, Reading } from "@/components/CustomerSite";
import { products } from "@/components/library";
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
            Customers search Google and ask AI for recommendations. See where
            your business gets overlooked and which pages to improve first.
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
      <Solutions />
      <section className="wrap space">
        <div className="row">
          <h2>Tools for your next edit</h2>
          <Link className="line" href="/products">
            All products
          </Link>
        </div>
        <IndexList
          items={products.filter((p) =>
            ["answers", "audit", "content"].includes(p.tab),
          )}
        />
      </section>
      <section className="wash">
        <div className="wrap split space">
          <div>
            <h2>Run a free website audit</h2>
            <p className="lead">
              Paste a public page link to see what’s missing and how to fix it.
            </p>
          </div>
          <LandingAuditHero />
        </div>
      </section>
      <Reading />
    </SiteFrame>
  );
}
