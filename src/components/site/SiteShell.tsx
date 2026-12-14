import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/mock.css";
import "./styles/pages.css";
import "./styles/content.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { routes } from "./routes";

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Seofonic",
  url: "https://www.seofonic.com/",
};

function Announcement() {
  return (
    <div className="announce">
      <div className="container announce__inner">
        <p className="announce__text">
          <span className="announce__tag">New</span> Try the full Seofonic
          workspace free for 7 days. No card needed.
        </p>
        <Link className="announce__link" href={routes.workspace}>
          Start the trial <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

function Top() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Announcement />
      <SiteHeader />
    </>
  );
}

/** Marketing site frame: announcement bar, header, main content and footer. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="sf">
      <Top />
      <main id="main">{children}</main>
      <SiteFooter />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
      />
    </div>
  );
}

/**
 * The same header and footer around pages that still use the earlier
 * stylesheet (customer.css). Those pages stay light-only until they move over.
 */
export function LegacyShell({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="sf sf--light sf--frame">
        <Top />
      </div>
      <div className="publicSite">
        <main id="main">{children}</main>
      </div>
      <div className="sf sf--light sf--frame">
        <SiteFooter />
      </div>
    </>
  );
}
