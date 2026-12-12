import { SiteFrame, Intro, IndexList } from "@/components/CustomerSite";
import { guides } from "@/components/library";
export const metadata = {
  title: "SEO guides | Seofonic",
  description: "A three-step guide to reviewing a service page.",
};
export default function Resources() {
  return (
    <SiteFrame>
      <Intro tag="SEO guides" title="Review a service page">
        Start with the question your page answers, write a clearer title and
        check the details before publishing.
      </Intro>
      <div className="wrap bottom">
        <IndexList items={[guides[1], guides[0], guides[2]]} />
      </div>
    </SiteFrame>
  );
}
