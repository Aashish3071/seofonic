import { SiteFrame } from "@/components/CustomerSite";
import { Walkthrough } from "@/components/Walkthrough";
import { products } from "@/components/library";
import Link from "next/link";
export const metadata = {
  title: "SEO products for businesses and agencies | Seofonic",
  description:
    "Try six interactive examples, from checking one page to planning edits and measuring visits from search.",
};
export default function Products() {
  return (
    <SiteFrame>
      <section className="wrap tourHead">
        <h1>
          SEO tools for <em>everyday decisions.</em>
        </h1>
        <p className="lead">
          Follow a bike shop through six common SEO decisions. Switch between
          examples to see what changes and why.
        </p>
        <nav aria-label="Jump to a product">
          {products.map((p) => (
            <a key={p.tab} href={"#" + p.tab}>
              {p.name}
            </a>
          ))}
        </nav>
      </section>
      {products.map((item) => (
        <Walkthrough item={item} key={item.tab} />
      ))}
      <section className="wash">
        <div className="wrap space">
          <h2>Try the tools together</h2>
          <p className="lead">
            The website check runs on public pages. The shared workspace uses
            sample data and may reset. Keep private client details out of the
            demo.
          </p>
          <div className="walkLinks">
            <Link href="/app" className="action">
              Explore workspace
            </Link>
            <Link href="/pricing" className="line">
              View pricing
            </Link>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
