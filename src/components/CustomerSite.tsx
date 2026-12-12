import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { Menu } from "lucide-react";
import { products, audiences } from "./library";

const links = [
  ["Products", "products"],
  ["AI SEO", "ai-seo"],
  ["Pricing", "pricing"],
  ["For agencies", "agencies"],
  ["Blog", "blog"],

  ["Workspace", "app"],
];
function Nav() {
  return (
    <nav aria-label="Main">
      {links.map(([name, path]) => (
        <Link key={path} href={"/" + path}>
          {name}
        </Link>
      ))}
    </nav>
  );
}
function Logo() {
  return (
    <Link className="brand" aria-label="Seofonic home" href="/">
      <BrandLogo />
    </Link>
  );
}

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="publicSite">
      <header className="wrap mast">
        <Logo />
        <Nav />
        <Link className="action black" href="/website-health">
          Free website audit
        </Link>
        <details>
          <summary aria-label="Navigation menu">
            <Menu />
          </summary>
          <Nav />
        </details>
      </header>
      <main>{children}</main>
      <footer>
        <div className="wrap foot">
          <div>
            <Logo />
            <p>SEO tools for businesses and agencies.</p>
          </div>
          <div>
            <Link href="/products">Products</Link>
            {products.map((p) => (
              <Link key={p.slug} href={"/" + p.slug}>
                {p.name}
              </Link>
            ))}
          </div>
          <div>
            <strong>Who it’s for</strong>
            {audiences.map((p) => (
              <Link key={p.slug} href={"/" + p.slug}>
                {p.name}
              </Link>
            ))}
          </div>
          <div>
            <strong>Seofonic</strong>
            {links
              .filter(([, path]) => ["pricing", "blog", "app"].includes(path))
              .map(([name, path]) => (
                <Link key={path} href={"/" + path}>
                  {name}
                </Link>
              ))}
            <Link href="/about">About us</Link>
            <Link href="/resources">30-day SEO guide</Link>
          </div>
        </div>
      </footer>
    </div>
  );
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
