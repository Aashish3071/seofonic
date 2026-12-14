import Link from "next/link";
import type { ReactNode } from "react";

type Action = { label: string; href: string };

/** A one-column hero for guides, articles and company pages. */
export function PageHero({
  label,
  title,
  children,
  actions,
  meta,
}: {
  label: string;
  title: string;
  children?: ReactNode;
  actions?: Action[];
  meta?: ReactNode;
}) {
  return (
    <section className="hero hero--page" aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div>
          <p className="label">{label}</p>
          <h1 id="hero-title">{title}</h1>
          {children && <p className="hero__sub">{children}</p>}
          {actions && (
            <div className="btn-row" style={{ marginTop: "var(--space-8)" }}>
              {actions.map((a, i) => (
                <Link
                  className={`btn ${i === 0 ? "btn--primary" : "btn--ghost-light"}`}
                  href={a.href}
                  key={a.href}
                >
                  {a.label}
                </Link>
              ))}
            </div>
          )}
          {meta && <div className="hero__meta">{meta}</div>}
        </div>
      </div>
    </section>
  );
}

/** Closing band with two actions and a short note on the right. */
export function CtaBand({
  title,
  lead,
  actions,
  note,
}: {
  title: string;
  lead: string;
  actions: Action[];
  note: { title: string; body: ReactNode };
}) {
  return (
    <section className="cta-band" aria-labelledby="cta-title">
      <div className="container cta-band__inner">
        <div>
          <h2 id="cta-title">{title}</h2>
          <p className="lead">{lead}</p>
          <div className="btn-row cta-band__actions">
            {actions.map((a, i) => (
              <Link
                className={`btn ${i === 0 ? "btn--primary" : "btn--ghost-light"}`}
                href={a.href}
                key={a.href}
              >
                {a.label}
              </Link>
            ))}
          </div>
        </div>
        <aside className="note-card" aria-label={note.title}>
          <p className="note-card__title">{note.title}</p>
          <p>{note.body}</p>
        </aside>
      </div>
    </section>
  );
}
