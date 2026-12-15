import type { Metadata } from "next";
import Link from "next/link";
import { ogBase } from "@/lib/seo";
import { routes } from "@/components/site/routes";
import { COURTS_CITY, LEGAL_NAME } from "@/components/site/legal";
import { ContactEmail, LegalPage, type LegalSection } from "@/components/site/LegalPage";

const title = "Terms of service | Seofonic";
const description =
  "The rules for using the Seofonic website, free audit, trial and workspace, including what AI suggestions can and cannot promise.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.terms },
  openGraph: { ...ogBase, title, description, url: routes.terms },
};

const sections: LegalSection[] = [
  {
    title: "Agreeing to these terms",
    body: (
      <p>
        These terms cover seofonic.com and the Seofonic workspace (the
        &ldquo;Service&rdquo;), run by {LEGAL_NAME} (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;). Using the Service means you accept them. If you use
        it for a business or a client, you confirm you can accept them for
        that business or client.
      </p>
    ),
  },
  {
    title: "The Service",
    body: (
      <p>
        Seofonic checks web pages, scores searches worth targeting, reviews
        drafts and looks at whether AI answers mention a business. Some
        features described on the site are planned and not yet available. We
        may add, change or remove features.
      </p>
    ),
  },
  {
    title: "Free audit",
    body: (
      <p>
        The free audit checks one publicly available page at a time. Only check
        pages you are allowed to, and do not send automated or excessive
        requests. It reports what the page returned when we fetched it and
        cannot confirm how a search engine indexes or ranks that page.
      </p>
    ),
  },
  {
    title: "Trial, plans and payment",
    body: (
      <p>
        The 7-day trial is free, needs no card and ends on its own without any
        charge. Prices on the <Link href={routes.pricing}>pricing page</Link>{" "}
        are proposed and plans are not on sale yet. Payment, renewal,
        cancellation and refund terms will be added here before paid plans
        start, and we will not charge you without your clear agreement.
      </p>
    ),
  },
  {
    title: "Your account",
    body: (
      <p>
        Keep access to your sign-in email secure: anyone who can read it can
        sign in as you. You are responsible for activity in your workspace.
        Please give accurate details and only add websites you own or are
        allowed to manage.
      </p>
    ),
  },
  {
    title: "Acceptable use",
    body: (
      <ul>
        <li>Do not break the law or anyone&rsquo;s rights through the Service.</li>
        <li>
          Do not use it to make spam, misleading content or pages built to
          manipulate search results.
        </li>
        <li>
          Do not try to reach data or accounts that are not yours, or disrupt
          the Service.
        </li>
        <li>
          Do not copy, resell or reverse engineer the Service, except where the
          law allows it.
        </li>
      </ul>
    ),
  },
  {
    title: "Your content",
    body: (
      <p>
        You keep ownership of the content, data and business details you add or
        connect (&ldquo;Your Content&rdquo;). You let us store, process and
        display it only to provide the Service to you, and you confirm you have
        the rights to share it with us.
      </p>
    ),
  },
  {
    title: "AI suggestions",
    body: (
      <p>
        Keywords, edits and drafts suggested by AI can contain errors, dated
        facts or wording that does not suit your business. Review everything
        before you publish it, and have a qualified expert check medical, legal
        or financial content.
      </p>
    ),
  },
  {
    title: "No guaranteed results",
    body: (
      <p>
        Search engines and AI services decide rankings and answers themselves.
        We do not promise any ranking, traffic, enquiry, sale or mention in an
        AI answer.
      </p>
    ),
  },
  {
    title: "Other services",
    body: (
      <p>
        If you connect Google Search Console, your website or another service,
        that service&rsquo;s own terms also apply. We are not responsible for
        changes to other services or for their outages.
      </p>
    ),
  },
  {
    title: "Our property",
    body: (
      <p>
        The Service, its software, design and branding belong to {LEGAL_NAME}.
        These terms do not let you use our name or logo without permission.
      </p>
    ),
  },
  {
    title: "Disclaimers and liability",
    body: (
      <>
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as
          available&rdquo;. As far as the law allows, we disclaim all
          warranties, including fitness for a particular purpose and
          uninterrupted or error-free operation.
        </p>
        <p>
          As far as the law allows, we are not liable for indirect or
          consequential losses such as lost profit, revenue, data or
          opportunities. Our total liability for any claim is capped at what
          you paid us in the 12 months before it, or USD 100 if you paid
          nothing.
        </p>
      </>
    ),
  },
  {
    title: "Ending access",
    body: (
      <p>
        You can stop using the Service whenever you like. We may suspend or end
        access if these terms are broken or to protect the Service and its
        users, and where we reasonably can, we will warn you first.
      </p>
    ),
  },
  {
    title: "Governing law",
    body: (
      <p>
        Indian law governs these terms. The courts of {COURTS_CITY} have
        exclusive jurisdiction over disputes, unless the law where you live
        lets you bring a claim locally.
      </p>
    ),
  },
  {
    title: "Changes and contact",
    body: (
      <p>
        New versions of these terms are posted here with a new effective date,
        and account holders hear about significant changes before they apply.
        Using the Service after that means you accept them. Questions go
        to <ContactEmail />, and the{" "}
        <Link href={routes.privacy}>privacy policy</Link> covers your
        information.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      label="Legal"
      title="Terms of service"
      intro="The rules for using the website, the free audit, the trial and the workspace."
      path={routes.terms}
      sections={sections}
      aside={<>Unsure what a term means for you? Ask at <ContactEmail />.</>}
    />
  );
}
