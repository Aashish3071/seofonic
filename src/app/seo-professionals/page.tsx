import { Audience } from "@/components/Detail";
import { audiences } from "@/components/library";
const item = audiences.find((entry) => entry.slug === "seo-professionals")!;
export const metadata = {
  title: item.name + " | Seofonic",
  description: item.summary,
};
export default function Page() {
  return <Audience item={item} />;
}
