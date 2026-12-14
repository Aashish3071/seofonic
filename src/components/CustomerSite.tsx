import Link from "next/link";
import { LegacyShell } from "./site/SiteShell";

/** Header and footer for pages that still use customer.css. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return <LegacyShell>{children}</LegacyShell>;
}

export function Intro({
  title,
  tag,
  children,
}: {
  title: string;
  tag: string;
  children: React.ReactNode;
}) {
  return (
    <section className="wrap intro">
      <span className="label">{tag}</span>
      <h1>{title}</h1>
      <p className="lead">{children}</p>
    </section>
  );
}
export function IndexList({
  items,
}: {
  items: { slug: string; name: string; summary: string; status?: string }[];
}) {
  return (
    <div className="indexList">
      {items.map((item) => (
        <Link href={"/" + item.slug} key={item.slug}>
          <h3>{item.name}</h3>
          <p>{item.summary}</p>
          {item.status && <small>{item.status}</small>}
        </Link>
      ))}
    </div>
  );
}
