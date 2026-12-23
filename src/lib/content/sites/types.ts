import type { SiteBuilder, SiteBuilderSettings } from "@/lib/types";
import type { Fetcher } from "./http";

/** What a builder needs of an article. */
export interface SiteArticle {
  title: string;
  seoTitle: string;
  metaDescription: string;
  slug: string;
  /** The body as HTML, without a leading title heading. */
  html: string;
}

/** What the builder reported back. Only what it actually sent. */
export interface SitePublishResult {
  /** The builder's own id for the post, used to update or unpublish it later. */
  externalId: string;
  /** The address the post should be live at, still to be opened and checked. */
  url: string | null;
}

export type Secret = Record<string, string>;
export type Settings = Omit<SiteBuilderSettings, "connectedAt" | "connectedBy">;

export interface ConnectContext {
  /** The workspace's website, to pick the right site or check addresses. */
  websiteDomain: string;
  fetcher: Fetcher;
}

export interface SiteConnector {
  kind: SiteBuilder;
  name: string;
  /**
   * Checks the details with the builder and works out where articles go.
   * Throws SiteError with a plain message if anything is wrong.
   */
  connect(input: Record<string, string>, ctx: ConnectContext): Promise<{ settings: Settings; secret: Secret }>;
  /** Puts the article live. With an existing id, updates that post and puts it live again. */
  publish(settings: Settings, secret: Secret, article: SiteArticle, fetcher: Fetcher, existingId?: string | null): Promise<SitePublishResult>;
  /** Takes the post off the live site, keeping it as a draft there. Never deletes it. */
  unpublish(settings: Settings, secret: Secret, externalId: string, fetcher: Fetcher): Promise<void>;
  /** Checks the saved details still work. Returns what was checked, in a line. */
  test(settings: Settings, secret: Secret, fetcher: Fetcher): Promise<string>;
}
