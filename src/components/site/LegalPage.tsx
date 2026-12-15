import Link from "next/link";
import type { ReactNode } from "react";
import { SiteShell } from "./SiteShell";
import { PageHero } from "./PageHero";
import { routes } from "./routes";
import { CONTACT_EMAIL, effectiveDateLabel } from "./legal";
import { breadcrumbs, jsonLd } from "@/lib/seo";

export type LegalSection = { title: string; body: ReactNode };

/** The contact address as a link, or a visible placeholder until it is set. */
export function ContactEmail() {
  if (!CONTACT_EMAIL) return <strong>[contact email]</strong>;
  return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}

/** A policy page: hero with the effective date, then numbered sections. */
export function LegalPage({
  label,
  title,
  intro,
  path,
  sections,
  dated = true,
  aside,
}: {
  label: string;
  title: string;
  intro: ReactNode;
  path: string;
  sections: LegalSection[];
  dated?: boolean;
  /** One line under "Write to us" saying what to write about. */
  aside: ReactNode;
}) {
  return (
    <SiteShell>
      <PageHero label={label} title={title}>
        {intro}
      </PageHero>
      <section className="section">
        <div className="container article-layout">
          <article className="article legal">
            {dated && (
              <div className="article__meta">
                Effective {effectiveDateLabel}
              </div>
            )}
            {sections.map((s, i) => (
              <section key={s.title}>
                <span className="article__step" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2>{s.title}</h2>
                {s.body}
              </section>
            ))}
          </article>
          <aside className="article-aside" aria-label="Questions">
            <p className="label">Questions</p>
            <p className="article-aside__title">Write to us</p>
            <p>{aside}</p>
            <nav aria-label="Legal pages" className="legal__links">
              <Link className="text-link" href={routes.privacy}>
                Privacy policy
              </Link>
              <Link className="text-link" href={routes.terms}>
                Terms of service
              </Link>
              <Link className="text-link" href={routes.contact}>
                Contact
              </Link>
            </nav>
          </aside>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(breadcrumbs([{ name: title, path }])),
        }}
      />
    </SiteShell>
  );
}
