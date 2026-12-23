/**
 * What a publishing destination can do, in one place, so the agent modes,
 * the schedule and the pages agree. Safe to import in the browser: it reads
 * the destination, never the sign-in details.
 */
import type { PublishingDestination, SiteBuilder } from "@/lib/types";

export const SITE_BUILDERS: SiteBuilder[] = ["wordpress", "webflow", "shopify", "ghost"];

export const BUILDER_NAMES: Record<SiteBuilder, string> = {
  wordpress: "WordPress",
  webflow: "Webflow",
  shopify: "Shopify",
  ghost: "Ghost",
};

export function isSiteBuilder(kind: unknown): kind is SiteBuilder {
  return typeof kind === "string" && (SITE_BUILDERS as string[]).includes(kind);
}

/** A ready-made connection that is set up: where the blog is, and how to sign in. */
export function builderConnected(d: PublishingDestination | undefined): boolean {
  return !!d && isSiteBuilder(d.kind) && !!d.builder && !!d.credential;
}

/** A connected site builder as the browser sees it: the sign-in details are stripped there. */
export function builderShown(d: PublishingDestination | undefined): boolean {
  return !!d && isSiteBuilder(d.kind) && !!d.builder;
}

/**
 * Whether Seofonic can send approved articles to the site itself: by webhook
 * or a connected site builder. Otherwise a person posts them by hand.
 * Works on the server state and on the state a page sees.
 */
export function sendsToSite(d: PublishingDestination | undefined): boolean {
  if (!d) return false;
  if (d.kind === "webhook") return !!d.webhookUrl;
  return builderShown(d);
}

/** How the destination is named in messages: "your webhook", "WordPress". */
export function destinationName(d: PublishingDestination | undefined): string {
  if (d && isSiteBuilder(d.kind)) return BUILDER_NAMES[d.kind];
  return d?.kind === "webhook" ? "your webhook" : "your site";
}

/** One box on a site builder's connect form. */
export interface ConnectField {
  name: string;
  label: string;
  /** Sign-in details: a password box, never shown again. */
  secret?: boolean;
  optional?: boolean;
  placeholder?: string;
}

/** What each builder asks for, and where the person finds it. */
export const CONNECT_FORMS: Record<SiteBuilder, { fields: ConnectField[]; help: string }> = {
  wordpress: {
    fields: [
      { name: "siteUrl", label: "Site address", placeholder: "https://example.com" },
      { name: "username", label: "WordPress username" },
      { name: "appPassword", label: "Application password", secret: true },
    ],
    help: "In WordPress, open Users → Profile → Application Passwords, add one named Seofonic and paste it here. Your normal password won’t work. The user must be able to publish posts (Author, Editor or Administrator).",
  },
  webflow: {
    fields: [
      { name: "token", label: "Site API token", secret: true },
      { name: "collection", label: "Blog collection name", optional: true, placeholder: "Leave empty to find it" },
    ],
    help: "In Webflow, open Site settings → Apps & integrations → API access and generate a token with CMS read and write, and Sites read. The site must have been published once. Articles go live as items in your blog collection.",
  },
  shopify: {
    fields: [
      { name: "store", label: "Store address", placeholder: "example.myshopify.com" },
      { name: "clientId", label: "App client ID", optional: true },
      { name: "clientSecret", label: "App client secret", secret: true, optional: true },
      { name: "accessToken", label: "Or an Admin API access token (shpat_…)", secret: true, optional: true },
      { name: "blog", label: "Blog name", optional: true, placeholder: "Leave empty if the store has one blog" },
    ],
    help: "In Shopify’s Dev Dashboard, create an app with the write_content scope, release it and install it on your store, then copy the client ID and secret from its Settings. A store with an older custom app can paste its Admin API access token instead.",
  },
  ghost: {
    fields: [
      { name: "adminUrl", label: "API URL", placeholder: "https://example.ghost.io" },
      { name: "adminKey", label: "Admin API key", secret: true },
    ],
    help: "In Ghost Admin, open Settings → Integrations → Add custom integration, name it Seofonic, and copy its API URL and Admin API key.",
  },
};
