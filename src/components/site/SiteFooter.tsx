import Link from "next/link";
import { Logo } from "./Logo";
import { routes } from "./routes";
import { LEGAL_NAME } from "./legal";

const columns: { heading: string; links: [string, string][] }[] = [
  {
    heading: "Platform",
    links: [
      ["Platform overview", routes.platform],
      ["Website audit", routes.websiteAudit],
      ["AI SEO", routes.aiSeo],
      ["Keyword research", routes.keywordResearch],
      ["Competitor research", routes.competitorResearch],
      ["Content review", routes.contentReview],
      ["SEO planning", routes.seoPlanning],
      ["Search performance", routes.searchPerformance],
    ],
  },
  {
    heading: "Solutions",
    links: [
      ["Small businesses", routes.smallBusinesses],
      ["Marketing teams", routes.marketingTeams],
      ["Agencies", routes.agencies],
      ["SEO specialists", routes.seoSpecialists],
    ],
  },
  {
    heading: "Resources",
    links: [
      ["Blog", routes.blog],
      ["30-day SEO guide", routes.guide],
      ["Free website audit", routes.audit],
    ],
  },
  {
    heading: "Company",
    links: [
      ["About", routes.about],
      ["Pricing", routes.pricing],
      ["Workspace", routes.workspace],
      ["Contact", routes.contact],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Logo className="logo logo--footer" />
            <p className="site-footer__line">Check. Choose. Write. Measure.</p>
          </div>
          <nav className="site-footer__cols" aria-label="Footer">
            {columns.map((column) => (
              <div className="site-footer__col" key={column.heading}>
                <p className="site-footer__heading">{column.heading}</p>
                <ul>
                  {column.links.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="site-footer__bottom">
          <p>
            © {new Date().getFullYear()} {LEGAL_NAME}. Prices and allowances on
            this site are proposed.
          </p>
          <nav aria-label="Legal" className="site-footer__legal">
            <Link href={routes.privacy}>Privacy</Link>
            <Link href={routes.terms}>Terms</Link>
          </nav>
          <p>Made for small businesses that want to be found.</p>
        </div>
      </div>
    </footer>
  );
}
