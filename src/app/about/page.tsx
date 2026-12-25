import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero, CtaBand } from "@/components/site/PageHero";
import { routes } from "@/components/site/routes";

const title = "About Seofonic | How we evaluate SEO work";
const description =
  "What Seofonic checks on a public page, how it handles uncertain information and which decisions stay with your team.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.about },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.about,
  },
};

const principles: [string, string, string][] = [
  [
    "What we look for",
    "A search connected to a decision.",
    "If a visitor needs a delivery date, a paragraph about great customer care won’t help. The useful change might be one sentence about order deadlines.",
  ],
  [
    "Where the evidence comes from",
    "What we saw, kept apart from what we think.",
    "A missing title is something we can observe. A claim that the title cost you a sale is a guess. We keep the two separate and show which checks we couldn’t complete.",
  ],
  [
    "Who approves a change",
    "The person responsible for the business.",
    "You confirm services, prices and claims. You can correct the details we read from your homepage, and articles wait for your approval unless you turn on automatic publishing.",
  ],
  [
    "What counts as a result",
    "Business, not just clicks.",
    "A shop might count orders for one service. An agency might count enquiries that meet the client’s brief. Clicks and AI mentions help explain how people find you, but neither guarantees business.",
  ],
];

export default function AboutPage() {
  return (
    <SiteShell>
      <PageHero
        label="About Seofonic"
        title="Why we start with a customer question."
      >
        A business owner wants to know why a service page gets visits but few
        enquiries. A writer wants to know which details are missing. Both need a
        reason to change the page before they spend time rewriting it.
      </PageHero>
      <section className="section" aria-labelledby="principles-title">
        <div className="container">
          <div className="section-head">
            <p className="label">How we work</p>
            <h2 id="principles-title">Four things we hold to.</h2>
          </div>
          <div className="principles principles--4">
            {principles.map(([label, heading, body]) => (
              <div className="principle" key={label}>
                <p className="principle__label">{label}</p>
                <h3>{heading}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section
        className="section section--alt"
        aria-labelledby="building-title"
      >
        <div className="container split" style={{ alignItems: "start" }}>
          <div>
            <p className="label">Where we are</p>
            <h2 id="building-title">Built with our first users.</h2>
          </div>
          <div className="prose">
            <p>
              Seofonic is new. The website audit is free for any public page,
              and the workspace is open for a 7-day trial while plans are
              finalised.
            </p>
            <p>
              Seofonic can publish the articles you approve. It connects to
              WordPress, Webflow, Shopify and Ghost, other sites can receive
              articles by webhook, and if you post one yourself it checks the
              page once it’s up. Some connections
              are still on the way, including Google Search Console and Google
              Keyword Planner. We mark those as coming soon wherever they
              appear, and we don’t describe them as working until they do.
            </p>
          </div>
        </div>
      </section>
      <CtaBand
        title="Plan your first month."
        lead="Follow the 30-day guide on one service page, or start with a free check."
        actions={[
          { label: "Read the 30-day guide", href: routes.guide },
          { label: "Check my website", href: routes.audit },
        ]}
        note={{
          title: "Nothing publishes without you",
          body: "Seofonic suggests and drafts. Your team approves what goes out, and automatic publishing is off until you choose it.",
        }}
      />
    </SiteShell>
  );
}
