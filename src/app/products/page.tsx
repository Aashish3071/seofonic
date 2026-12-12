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
          Why did they choose <em>someone else?</em>
        </h1>
        <p className="lead">
          A customer searches for a service you offer. Another asks AI for a
          recommendation. Both end up with a competitor. Where did you lose
          them?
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
            The website check runs on public pages. The shared workspace uses
            sample data and may reset. Keep private client details out of the
            demo.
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
