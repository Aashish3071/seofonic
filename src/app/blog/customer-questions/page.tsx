import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { ArticlePage } from "@/components/site/ArticlePage";
import { guides } from "@/components/library";

const item = guides.find((entry) => entry.slug === "blog/customer-questions")!;

export const metadata: Metadata = {
  title: item.name + " | Seofonic",
  description: item.description,
  alternates: { canonical: "/" + item.slug },
  openGraph: {
    ...ogBase,
    title: item.name,
    description: item.description,
    url: "/" + item.slug,
    type: "article",
    publishedTime: item.published,
    modifiedTime: item.updated,
  },
};

export default function Page() {
  return <ArticlePage item={item} />;
}
