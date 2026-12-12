import Link from "next/link";
import { SiteFrame, Intro, Reading } from "@/components/CustomerSite";
export const metadata = {
  title: "About Seofonic",
  description:
    "Why we’re building practical SEO tools for businesses and agencies.",
};
export default function About() {
  return (
    <SiteFrame>
      <Intro tag="About Seofonic" title="SEO for the people behind the website">
        Seofonic is an independent project for business owners, marketing teams
        and agencies who want to know which page to improve next.
      </Intro>
      <div className="copy">
        <h2>Why we started with a page</h2>
        <p>
          A long report can leave a small team with an awkward question. What
          should we change on Monday morning?
        </p>
        <p>
          Our first tool checks one public page and pairs each finding with a
          suggested fix. You decide what matters to your customers and what to
          publish.
        </p>
        <h2>What we’re building next</h2>
        <p>
          We’re connecting search research, writing and reporting so you can
          follow a question from the first customer enquiry to the finished
          page. The demo shows how that work fits together.
        </p>
        <Link className="line" href="/products">
          Explore our products
        </Link>
      </div>
      <Reading />
    </SiteFrame>
  );
}
