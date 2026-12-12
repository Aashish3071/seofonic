import Link from "next/link";
import { Intro, SiteFrame } from "./CustomerSite";
import { LandingAuditHero } from "./LandingAuditHero";
import { products, audiences, guides } from "./library";

export function Product({ item }: { item: (typeof products)[number] }) {
  return (
    <SiteFrame>
      <Intro tag={item.name} title={item.title}>
        {item.summary}
      </Intro>
      <div className="copy bottom">
        {item.tab === "audit" ? (
          <LandingAuditHero />
        ) : (
          <>
            <Link className="action" href={"/app?view=" + item.tab}>
              Explore the demo
            </Link>
            <p className="note">
              The demo uses a shared workspace. Use sample information only.
            </p>
          </>
        )}
        <h2>For example</h2>
        <p>{item.example}</p>
        <h2>Where to start</h2>
        <p>{item.tip}</p>
        <Link className="line" href="/products">
          See all products
        </Link>
      </div>
    </SiteFrame>
  );
}
export function Audience({ item }: { item: (typeof audiences)[number] }) {
  return (
    <SiteFrame>
      <Intro tag={item.name} title={item.title}>
        {item.summary}
      </Intro>
      <div className="copy bottom">
        <p>{item.example}</p>
        <h2>Try it with your team</h2>
        <p>{item.tip}</p>
        <Tool index={item.tool} />
      </div>
    </SiteFrame>
  );
}
function Tool({ index }: { index: number }) {
  return (
    <Link className="line" href={"/" + products[index].slug}>
      {products[index].name}
    </Link>
  );
}
export function Article({ item }: { item: (typeof guides)[number] }) {
  return (
    <SiteFrame>
      <Intro tag="Seofonic blog" title={item.name}>
        {item.summary}
      </Intro>
      <article className="copy bottom">
        {item.sections.map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        <Tool index={item.tool} />{" "}
        <Link href="/blog" className="line">
          More articles
        </Link>
      </article>
    </SiteFrame>
  );
}
