import type { Metadata } from "next";
import Link from "next/link";
import { ogBase } from "@/lib/seo";
import { routes } from "@/components/site/routes";
import { LEGAL_NAME } from "@/components/site/legal";
import { ContactEmail, LegalPage, type LegalSection } from "@/components/site/LegalPage";

const title = "Contact Seofonic | Questions, trial help and privacy requests";
const description =
  "Email the Seofonic team about an audit result, the 7-day trial, agency early access or a privacy request.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.contact },
  openGraph: { ...ogBase, title, description, url: routes.contact },
};

const sections: LegalSection[] = [
  {
    title: "Email us",
    body: (
      <p>
        Write to <ContactEmail />. A person reads every message. Include the
        page address if your question is about an audit result, and the email
        you signed in with if it is about your workspace.
      </p>
    ),
  },
  {
    title: "What we can help with",
    body: (
      <ul>
        <li>A score or warning in an audit that you want explained</li>
        <li>Signing in, adding a website or proving you own it</li>
        <li>Agency early access and partnerships</li>
        <li>Requests for a copy, correction or deletion of your information</li>
      </ul>
    ),
  },
  {
    title: "Who runs Seofonic",
    body: (
      <p>
        Seofonic is run by {LEGAL_NAME} in India. Read the{" "}
        <Link href={routes.privacy}>privacy policy</Link> and{" "}
        <Link href={routes.terms}>terms of service</Link>, or{" "}
        <Link href={routes.audit}>check a page for free</Link> first.
      </p>
    ),
  },
];

export default function ContactPage() {
  return (
    <LegalPage
      label="Contact"
      title="Talk to the Seofonic team"
      intro="Questions about an audit result, the trial or agency early access? Send a note and a person will reply."
      path={routes.contact}
      sections={sections}
      aside="We reply from the same address, so look out for it in your inbox."
      dated={false}
    />
  );
}
