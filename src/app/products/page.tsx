import { Solutions } from "@/components/Solutions";
import { SiteFrame } from "@/components/CustomerSite";
import { Walkthrough } from "@/components/Walkthrough";
import { products } from "@/components/library";
import Link from "next/link";
export const metadata = {
  title: "SEO products for businesses and agencies | Seofonic",
  description:
    "Explore SEO and AI search tools through seven interactive examples for businesses and agencies.",
};
export default function Products() {
  return (
    <SiteFrame>
      <section className="wrap tourHead">
        <h1>
          Which page needs <em>your attention?</em>
        </h1>
        <p className="lead">
          Choose a problem below, then follow Reed Cycles, a fictional repair
          shop, through seven examples. Switch between the options to see how
          each decision changes.
        </p>
      </section>
      <Solutions />
      <section className="wrap productIndex">
        <h2>Explore the products</h2>
        <nav aria-label="Jump to a product">
          {products.map((p) => (
            <a key={p.tab} href={"#" + p.tab}>
              {p.name}
            </a>
          ))}
        </nav>
      </section>
      {[...products]
        .sort(
          (a, b) => Number(b.tab === "answers") - Number(a.tab === "answers"),
        )
        .map((item) => (
          <Walkthrough item={item} key={item.tab} />
        ))}
      <section className="wash">
        <div className="wrap space">
          <h2>Try the tools together</h2>
          <p className="lead">
            In the sample project, pick a search topic, review the draft that
            targets it and inspect the approval queue. Leave private customer
            details out of this shared workspace.
          </p>
          <div className="walkLinks">
            <Link href="/app" className="action">
              Start a 7-day trial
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
