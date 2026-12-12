import { Article } from "@/components/Detail";
import { guides } from "@/components/library";
const item = guides.find((entry) => entry.slug === "blog/customer-questions")!;
export const metadata = {
  title: item.name + " | Seofonic",
  description: item.summary,
};
export default function Page() {
  return <Article item={item} />;
}
