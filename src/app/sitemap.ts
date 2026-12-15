import type { MetadataRoute } from "next";
import { origin } from "@/lib/origin";
import { audiences, guides, products } from "@/components/library";

// Public marketing pages. The workspace (/app) and API routes are left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/pricing",
    "/products",
    "/about",
    "/blog",
    "/resources",
    "/contact",
    "/privacy",
    "/terms",
    ...products.map((p) => "/" + p.slug),
    ...audiences.map((a) => "/" + a.slug),
    ...guides.map((g) => "/" + g.slug),
  ];
  return [...new Set(paths)].map((path) => ({ url: origin() + path }));
}
