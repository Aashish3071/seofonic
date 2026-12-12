import { Product } from "@/components/Detail";
import { products } from "@/components/library";
const item = products.find((entry) => entry.slug === "competitor-research")!;
export const metadata = {
  title: item.name + " | Seofonic",
  description: item.summary,
};
export default function Page() {
  return <Product item={item} />;
}
