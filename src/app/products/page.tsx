import { SiteFrame, Intro, IndexList } from "@/components/CustomerSite";
import { products, audiences } from "@/components/library";
export const metadata = {
  title: "SEO products for businesses and agencies | Seofonic",
  description:
    "Check a live web page for free and explore keyword research, content reviews and search reports in the demo.",
};
export default function Products() {
  return (
    <SiteFrame>
      <Intro tag="Products" title="SEO tools for your website">
        Check a page on your own site for free. Explore the other tools in a
        shared demo with example data.
      </Intro>
      <section className="wrap bottom">
        <IndexList items={products} />
      </section>
      <section className="wash">
        <div className="wrap space">
          <h2>How different teams use Seofonic</h2>
          <IndexList items={audiences} />
        </div>
      </section>
    </SiteFrame>
  );
}
