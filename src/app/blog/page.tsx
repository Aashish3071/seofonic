import { SiteFrame, Intro, IndexList } from "@/components/CustomerSite";
export const metadata = {
  title: "Seofonic blog | Writing and reviewing business websites",
  description:
    "Practical examples of improving a search listing, answering customer questions, checking service promises and tracing AI citations.",
};
const articles = [
  {
    slug: "blog/ai-citations",
    name: "Check an AI recommendation",
    summary:
      "A swimming school gets a mention while a directory gets the link. Find out which details a parent can verify.",
  },
  {
    slug: "blog/customer-questions",
    name: "Choose between an FAQ and a guide",
    summary:
      "Weekend delivery needs a short answer. Sending orders to twenty offices takes a different kind of explanation.",
  },
  {
    slug: "blog/page-titles",
    name: "Give each service a recognisable title",
    summary:
      "See how a curtain alterations business can make a page easier to pick out in a list of search results.",
  },
  {
    slug: "blog/service-page",
    name: "Test the journey from price to booking",
    summary:
      "Follow a customer trying to book a cleaner before moving day. Check the conditions that might stop them.",
  },
];
export default function Blog() {
  return (
    <SiteFrame>
      <Intro tag="Blog" title="What would a customer need to know?">
        Four practical editing exercises for anyone who writes a business
        website or reviews one for a client.
      </Intro>
      <div className="wrap bottom">
        <IndexList items={articles} />
      </div>
    </SiteFrame>
  );
}
