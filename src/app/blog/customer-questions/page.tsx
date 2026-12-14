import type { Metadata } from "next";
import { ArticlePage } from "@/components/site/ArticlePage";
import { guides } from "@/components/library";

const item = guides.find((entry) => entry.slug === "blog/customer-questions")!;

export const metadata: Metadata = {
  title: item.name + " | Seofonic",
  description: item.summary,
  alternates: { canonical: "/" + item.slug },
  openGraph: {
    title: item.name,
    description: item.summary,
    url: "/" + item.slug,
    type: "article",
  },
};

export default function Page() {
  return <ArticlePage item={item} />;
}
