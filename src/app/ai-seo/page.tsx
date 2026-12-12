import { Product } from "@/components/Detail";
import { products } from "@/components/library";
const item = products.find((p) => p.slug === "ai-seo")!;
export const metadata = {
  title: "AI SEO | Check brand mentions and sources | Seofonic",
  description: item.summary,
};
export default function Page() {
  return <Product item={item} />;
}
