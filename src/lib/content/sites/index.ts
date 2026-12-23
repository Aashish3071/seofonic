/**
 * Ready-made connections to site builders (PRD FR-012). Chosen for what
 * their public APIs allow a site owner to switch on with a key they make
 * and can revoke themselves, with no app review: WordPress, Webflow,
 * Shopify and Ghost. Wix, Squarespace and Framer don't offer that for blog
 * posts today, so they publish by webhook (through Zapier or Make) or by hand.
 */
import type { SiteBuilder } from "@/lib/types";
import { ghost } from "./ghost";
import { shopify } from "./shopify";
import type { SiteConnector } from "./types";
import { webflow } from "./webflow";
import { wordpress } from "./wordpress";

export const CONNECTORS: Record<SiteBuilder, SiteConnector> = { wordpress, webflow, shopify, ghost };

export { SiteError } from "./http";
export type { SiteArticle, SiteConnector } from "./types";
