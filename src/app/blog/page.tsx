import { SiteFrame, Intro, IndexList } from "@/components/CustomerSite";
import { guides } from "@/components/library";
export const metadata = {
  title: "SEO blog | Seofonic",
  description: "Practical articles on improving the pages your customers use.",
};
export default function Blog() {
  return (
    <SiteFrame>
      <Intro tag="Blog" title="Better pages, one edit at a time">
        Short reads for the person who writes, reviews or looks after a business
        website.
      </Intro>
      <div className="wrap bottom">
        <IndexList items={guides} />
      </div>
    </SiteFrame>
  );
}
