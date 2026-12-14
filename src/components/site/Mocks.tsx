import type { CSSProperties, ReactNode } from "react";

/* Small product illustrations for the hero of each page. All figures are
   sample data and every mock carries a caption saying so. */

type Row = {
  main: string;
  meta?: string;
  dot?: "high" | "med" | "ok" | "none";
  status?: "done" | "review" | "todo";
};

export function MockPanel({
  title,
  meta,
  summary,
  rows,
  footer,
  actions,
  caption = "Sample project with example data.",
}: {
  title?: string;
  meta?: string;
  summary?: { score?: number; heading: string; detail: string };
  rows: Row[];
  footer?: ReactNode;
  actions?: string[];
  caption?: string;
}) {
  return (
    <>
      <div className="ui ui--lift">
        {title && (
          <div className="ui__panel-head">
            {title} {meta && <span>{meta}</span>}
          </div>
        )}
        {summary && (
          <div className="ui__summary">
            {summary.score !== undefined && (
              <span
                className="ring ring--lg"
                style={{ "--v": summary.score } as CSSProperties}
              >
                <span>{summary.score}</span>
              </span>
            )}
            <div>
              <strong>{summary.heading}</strong>
              <p>{summary.detail}</p>
            </div>
          </div>
        )}
        {rows.length > 0 && (
          <ul className="ui__rows">
            {rows.map((row) => (
              <li className="ui__row" key={row.main}>
                {row.dot && (
                  <span
                    className={`dot${row.dot === "none" ? "" : ` dot--${row.dot}`}`}
                    aria-hidden="true"
                  />
                )}
                <span className="ui__row-main">{row.main}</span>
                {row.status ? (
                  <span
                    className={`status${row.status === "todo" ? "" : ` status--${row.status}`}`}
                  >
                    {row.meta}
                  </span>
                ) : (
                  row.meta && <span className="ui__row-meta">{row.meta}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {footer && <div className="audit-fix">{footer}</div>}
        {actions && (
          <div className="ui__actions">
            {actions.map((label, i) => (
              <span
                className={`ui__btn${i === 0 ? " ui__btn--go" : ""}`}
                key={label}
              >
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
      <p className="ui__caption">{caption}</p>
    </>
  );
}
