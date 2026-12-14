import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { routes } from "@/components/site/routes";

export const metadata: Metadata = {
  title: "Page not found | Seofonic",
  description: "We couldn’t find that page.",
};

export default function NotFound() {
  return (
    <SiteShell>
      <section className="container utility" aria-labelledby="nf-title">
        <p className="utility__code" aria-hidden="true">
          404
        </p>
        <h1 id="nf-title">We couldn’t find that page.</h1>
        <p>
          It may have moved, or the address may have a typo. While you’re here,
          you can check one of your own pages for free.
        </p>
        <div className="btn-row">
          <Link className="btn btn--primary" href={routes.audit}>
            Check my website
          </Link>
          <Link className="btn btn--secondary" href={routes.home}>
            Go to the home page
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
