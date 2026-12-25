import type { Metadata } from "next";
import Link from "next/link";
import { ogBase } from "@/lib/seo";
import { routes } from "@/components/site/routes";
import { LEGAL_NAME } from "@/components/site/legal";
import { ContactEmail, LegalPage, type LegalSection } from "@/components/site/LegalPage";

const title = "Privacy policy | Seofonic";
const description =
  "What information Seofonic collects when you check a page or use the workspace, which services process it, and how to ask for a copy or deletion.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.privacy },
  openGraph: { ...ogBase, title, description, url: routes.privacy },
};

const sections: LegalSection[] = [
  {
    title: "Who we are",
    body: (
      <p>
        Seofonic is an SEO and AI search tool for businesses and agencies,
        run by {LEGAL_NAME} in India (&ldquo;we&rdquo;, &ldquo;us&rdquo;). This
        policy covers seofonic.com and the Seofonic workspace. Questions about
        it go to <ContactEmail />.
      </p>
    ),
  },
  {
    title: "What we collect",
    body: (
      <ul>
        <li>
          <strong>Pages you check.</strong> The free audit takes the address you
          enter and fetches that public page. If you are signed in, the result
          is saved to your workspace; otherwise it is shown to you and not kept.
        </li>
        <li>
          <strong>Your account.</strong> Your email address, and your name if
          you sign in with Google. We send a one-time code to that address to
          sign you in, and record when your 7-day trial started and ends.
        </li>
        <li>
          <strong>About you and your company.</strong> When you sign up we ask
          your name, your company&rsquo;s name and, if you choose to give it,
          its website, plus your role, your team&rsquo;s size and, if you
          choose to say, how you heard about Seofonic. We use these to set up
          your workspace and to understand who uses Seofonic. You can change
          them on your account page, and they are deleted with your account.
        </li>
        <li>
          <strong>Your workspace.</strong> The websites you add, the record you
          publish in your domain&rsquo;s settings to prove you own a site,
          keywords, audit results, tasks, drafts, notes and, if you set one up,
          the webhook address your articles are sent to.
        </li>
        <li>
          <strong>Website builder connection.</strong> Only if you connect
          WordPress, Webflow, Shopify or Ghost: the key or password you make
          there for Seofonic, and where your blog is. We keep the key
          encrypted, never show it again, and use it only to publish, update or
          take down articles you approved. It is removed from your workspace
          when you disconnect, and you can revoke it in that builder at any
          time.
        </li>
        <li>
          <strong>Search Console data.</strong> Only if you give Seofonic
          access to your Search Console property: clicks, impressions, average
          position and the searches and pages they relate to.
        </li>
        <li>
          <strong>Google Analytics data.</strong> Only if you connect Google
          Analytics for your website: visits, engaged visits, key events
          (conversions) and revenue by landing page and by channel, for your
          website&rsquo;s own domain.
        </li>
        <li>
          <strong>Messages.</strong> What you write when you email us, with
          your address.
        </li>
        <li>
          <strong>Technical details.</strong> Our hosting provider and Google
          Tag Manager record things like your IP address, browser, device,
          pages viewed and visit times.
        </li>
      </ul>
    ),
  },
  {
    title: "How we use it",
    body: (
      <>
        <p>
          We use this information to run the audit, the trial and the workspace
          features you choose, to answer you, to keep the service secure and
          working, to see which pages of the site are useful, and to meet legal
          obligations.
        </p>
        <p>
          We do not sell personal information, and we do not use data from
          your connected accounts for advertising.
        </p>
      </>
    ),
  },
  {
    title: "AI processing",
    body: (
      <p>
        Some features send page text, keywords, business details or drafts to
        an AI model provider (OpenAI or Google Gemini) to produce analysis and
        suggested wording. We send only what that feature needs. AI output can
        be wrong, so suggestions are shown to you to review. Seofonic sends an
        article to your website only if you connect your site or set up a
        webhook address for it,
        and only after someone in your workspace approves the article or the
        owner turns on automatic publishing.
      </p>
    ),
  },
  {
    title: "Google user data",
    body: (
      <p>
        Seofonic&rsquo;s use and transfer of information received from Google
        APIs to any other app will adhere to the Google API Services User Data
        Policy, including the Limited Use requirements. Search Console and
        Google Analytics data are used only to show you reports and
        recommendations inside Seofonic. People
        at Seofonic do not read it unless you ask for help, security requires
        it or the law does. You can disconnect in Seofonic, or remove access in
        your Search Console settings or your Google Account, at any time.
      </p>
    ),
  },
  {
    title: "Services that process your information",
    body: (
      <ul>
        <li>
          <strong>Vercel</strong> hosts the website and the workspace.
        </li>
        <li>
          <strong>Supabase</strong> stores accounts and workspaces and sends
          sign-in codes.
        </li>
        <li>
          <strong>Google</strong> provides sign-in with Google (its button
          loads from Google on our sign-in page), Tag Manager, PageSpeed
          Insights,
          Chrome UX Report data, Search Console, Google Analytics, Keyword
          Planner and, when
          used, Gemini. Page addresses and keywords you check may be sent to
          these services.
        </li>
        <li>
          <strong>OpenAI</strong>, when used, for AI analysis and drafts.
        </li>
        <li>
          <strong>Resend</strong>, when switched on, sends the weekly and
          monthly reports and alerts you choose on your account page, to the
          email address of each person with access to a website.
        </li>
        <li>
          <strong>Your website builder</strong> (WordPress, Webflow, Shopify
          or Ghost), if you connect one, receives the articles you approve and
          the key you made there each time Seofonic publishes, updates or takes
          down an article.
        </li>
      </ul>
    ),
  },
  {
    title: "When else we share it",
    body: (
      <p>
        We may disclose information when the law requires it, to protect the
        rights and safety of users and others, or to a buyer or successor if
        the business is sold or reorganised. In the last case we will tell you
        before a different policy applies to your information.
      </p>
    ),
  },
  {
    title: "Cookies",
    body: (
      <>
        <p>
          Essential cookies keep you signed in and remember which email
          address is waiting for a sign-in code. The workspace does not work
          without them.
        </p>
        <p>
          Google Tag Manager can set analytics cookies that count visits. You
          can block or delete cookies in your browser settings; signing out or
          deleting them ends your session in that browser.
        </p>
      </>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <p>
        Account and workspace data stays until you ask us to delete it. Emails
        you send stay as long as we need them to help you. When you ask for
        deletion, we remove your information within 30 days, except records the
        law requires us to keep.
      </p>
    ),
  },
  {
    title: "Your rights",
    body: (
      <p>
        Under India&rsquo;s Digital Personal Data Protection Act, 2023 and, for
        visitors in the European Union and United Kingdom, the GDPR, you can
        ask for a summary or copy of the personal information we hold about
        you, ask us to correct or delete it, withdraw consent you gave earlier,
        and name someone to act for you. Send requests to <ContactEmail />. We
        reply within 30 days. In the EU or UK you can also complain to your
        local data protection authority.
      </p>
    ),
  },
  {
    title: "Complaints",
    body: (
      <p>
        Complaints about how we handle personal information go to the{" "}
        {LEGAL_NAME} grievance contact at <ContactEmail />. We acknowledge them
        within 48 hours and aim to resolve them within 30 days.
      </p>
    ),
  },
  {
    title: "Security and transfers",
    body: (
      <p>
        We use encrypted connections, access controls and separate private
        workspaces for each account. No online service is completely secure,
        so please tell us if you think something is wrong. The services listed
        above may store or process information outside India, including in the
        United States.
      </p>
    ),
  },
  {
    title: "Children",
    body: (
      <p>
        Seofonic is made for businesses and is not meant for anyone under 18.
        We do not knowingly collect information from children.
      </p>
    ),
  },
  {
    title: "Changes",
    body: (
      <p>
        When this policy changes, we post the new version here with a new
        effective date. Account holders are told by email before a significant
        change applies. The <Link href={routes.terms}>terms of service</Link>{" "}
        explain how the service itself works.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      label="Legal"
      title="Privacy policy"
      intro="What we collect when you check a page or use the workspace, who processes it and how to ask for a copy or deletion."
      path={routes.privacy}
      sections={sections}
      aside={<>To see, correct or delete your information, email <ContactEmail />.</>}
    />
  );
}
