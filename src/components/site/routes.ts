// Every internal link on the marketing site goes through this map, so a page
// can move without hunting for hard-coded paths.
export const routes = {
  home: "/",
  websiteAudit: "/website-health",
  aiSeo: "/ai-seo",
  keywordResearch: "/keyword-research",
  competitorResearch: "/competitor-research",
  contentReview: "/content-creation",
  seoPlanning: "/seo-assistant",
  searchPerformance: "/search-performance",
  smallBusinesses: "/small-business",
  marketingTeams: "/marketing-teams",
  agencies: "/agencies",
  seoSpecialists: "/seo-professionals",
  blog: "/blog",
  guide: "/resources",
  audit: "/website-health",
  workspace: "/app",
  about: "/about",
  pricing: "/pricing",
  platform: "/products",
  privacy: "/privacy",
  terms: "/terms",
  contact: "/contact",
} as const;

export type RouteName = keyof typeof routes;
