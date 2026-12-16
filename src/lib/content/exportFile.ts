/** Article files for posting by hand. Safe to import in the browser. */
import type { ArticleRecord } from "@/lib/types";
import { markdownToHtml } from "./markdown";

/** The article as a file the user can post anywhere. */
export function exportArticle(article: ArticleRecord, format: "md" | "html"): { filename: string; type: string; body: string } {
  if (format === "html") {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    return {
      filename: `${article.slug || "article"}.html`,
      type: "text/html; charset=utf-8",
      body: [
        "<!doctype html>",
        '<html lang="en"><head><meta charset="utf-8">',
        `<title>${esc(article.seoTitle || article.title)}</title>`,
        `<meta name="description" content="${esc(article.metaDescription)}">`,
        "</head><body><article>",
        `<h1>${esc(article.title)}</h1>`,
        markdownToHtml(article.bodyMarkdown),
        "</article></body></html>",
      ].join("\n"),
    };
  }
  const front = [
    "---",
    `title: ${JSON.stringify(article.title)}`,
    `seo_title: ${JSON.stringify(article.seoTitle)}`,
    `description: ${JSON.stringify(article.metaDescription)}`,
    `slug: ${JSON.stringify(article.slug)}`,
    article.scheduledDate ? `date: ${article.scheduledDate}` : null,
    "---",
  ].filter(Boolean);
  return {
    filename: `${article.slug || "article"}.md`,
    type: "text/markdown; charset=utf-8",
    body: `${front.join("\n")}\n\n# ${article.title}\n\n${article.bodyMarkdown}\n`,
  };
}
