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
            Get found by
            <br /> the people
            <br />
            <em>looking for you.</em>
          </h1>
          <p className="lead">
            Seofonic helps businesses and agencies spot website issues and write
            pages that answer real customer questions.
          </p>
          <div className="buttons">
            <Link className="action" href="/products">
              Explore products
            </Link>
            <Link className="line" href="/pricing">
              View pricing
            </Link>
          </div>
        </div>
        <SearchExample />
      </section>
      <section className="wrap space">
        <div className="row">
          <h2>What would you like to improve?</h2>
          <Link className="line" href="/products">
            All products
          </Link>
        </div>
        <IndexList items={products.slice(0, 3)} />
      </section>
      <section className="wash">
        <div className="wrap split space">
          <div>
            <h2>Try a free website check</h2>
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
