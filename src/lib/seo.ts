// Shared search and sharing metadata for the marketing site.
//
// Next.js replaces (rather than merges) a page's `openGraph` object, so every
// page spreads `ogBase` to keep the site name, type, locale and image on its
// card. The image is the one drawn by src/app/opengraph-image.tsx.
export const SITE_NAME = "Seofonic";
export const SITE_URL = "https://www.seofonic.com";

export const shareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Seofonic: AI SEO for small businesses",
};

export const ogBase = {
  type: "website" as const,
  siteName: SITE_NAME,
  locale: "en_US",
  images: [shareImage],
};

/** Organization facts used in structured data. Keep every line verifiable. */
export const organization = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/seofonic-logo.jpg`,
    width: 1024,
    height: 1024,
  },
  slogan: "Check. Choose. Write. Measure.",
  description:
    "Seofonic is an AI SEO workspace for small businesses, marketing teams and agencies. It audits public pages, scores searches worth targeting, reviews drafts and checks whether AI answers mention a business.",
};

export const website = {
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: "en",
  publisher: { "@id": `${SITE_URL}/#organization` },
};

/** Serialise structured data safely for a <script type="application/ld+json">. */
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Breadcrumb trail from the home page to `path`, as BreadcrumbList data. */
export function breadcrumbs(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: SITE_URL + c.path,
    })),
  };
}
