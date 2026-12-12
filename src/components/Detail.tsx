import { Tour, type ToolKey } from "./Tour";
import { Walkthrough } from "./Walkthrough";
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
      {item.tab === "audit" && (
        <div className="wrap" id="check">
          <LandingAuditHero />
        </div>
      )}
      <Walkthrough item={item} detail />
      <div className="copy bottom">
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
const paths: Record<string, [ToolKey, string, string][]> = {
  agencies: [
    [
      "audit",
      "Document the issue",
      "Save the page address and the wording customers see today.",
    ],
    [
      "tasks",
      "Agree on a change",
      "Share the proposed edit with the client and agree who will approve it.",
    ],
    [
      "analytics",
      "Report on the result",
      "Compare equivalent periods and check whether more visits led to bookings.",
    ],
  ],
  "small-business": [
    [
      "keywords",
      "Listen to buyers",
      "List phrases from real enquiries and group them by service.",
    ],
    [
      "audit",
      "Check the page",
      "Look for missing details that make it harder to identify your services.",
    ],
    [
      "content",
      "Make booking easy",
      "Confirm opening hours and prices, then follow the booking link on a phone.",
    ],
  ],
  "marketing-teams": [
    [
      "competitors",
      "Find a useful angle",
      "Look for a question that competing articles leave open.",
    ],
    [
      "content",
      "Review the brief",
      "Check the draft against a specific buyer question.",
    ],
    [
      "tasks",
      "Assign a reviewer",
      "Agree who can verify the facts and approve the final text.",
    ],
  ],
  "seo-professionals": [
    [
      "analytics",
      "Identify the page",
      "Look at queries with high visibility and few clicks.",
    ],
    [
      "keywords",
      "Check search intent",
      "Decide what someone expects to see when they arrive.",
    ],
    [
      "audit",
      "Verify your changes",
      "Run a fresh check on the published page and save your findings.",
    ],
  ],
};
export function Audience({ item }: { item: (typeof audiences)[number] }) {
  return (
    <SiteFrame>
      <Intro tag={item.name} title={item.title}>
        {item.summary}
      </Intro>
      <section className="wrap walk">
        <div>
          <h2>In practice</h2>
          <p>{item.example}</p>
          <p className="mt-5">{item.tip}</p>
          <div className="walkLinks">
            <Tool index={item.tool} />
            <Link href="/app" className="line">
              Explore workspace
            </Link>
          </div>
        </div>
        <Tour
          tool={
            item.slug === "agencies"
              ? "tasks"
              : (products[item.tool].tab as ToolKey)
          }
        />
      </section>
      <section className="wrap space">
        <h2>A three-step plan</h2>
        <div className="indexList">
          {paths[item.slug].map(([tool, title, body]) => {
            const entry = products.find((p) => p.tab === tool)!;
            return (
              <Link href={"/" + entry.slug} key={tool}>
                <h3>{title}</h3>
                <p>{body}</p>
                <small>{entry.name}</small>
              </Link>
            );
          })}
        </div>
      </section>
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
