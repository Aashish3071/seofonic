import { it, expect, vi } from "vitest";
import { access } from "@/lib/store/workspace";

vi.mock("next/headers", () => ({ cookies: async () => ({get: () => ({value:"mine"})}) }));
vi.mock("@/lib/store/tidy", () => ({tidyState: () => ({})}));
vi.mock("@/lib/account", () => ({
  configured: () => true,
  account: async () => ({
    auth: { getUser: async () => ({ data: { user: {id:"me", email_confirmed_at:"confirmed"} } }) },
    from: (name: string) => ({
      select: () => ({
        order: () => ({data: [
          {id:"mine",owner_id:"me",trial_end:"2099-01-01"},
          {id:"shared",owner_id:"other",trial_end:"2099-01-01"},
        ]}),
        eq: () => name === "seofonic_members"
          ? {data:[{workspace_id:"shared",role:"viewer"}]}
          : {maybeSingle: () => ({data:null})},
      }),
    }),
  }),
}));

it("rejects an unknown workspace even when another site is remembered",async () => {
  const read = (id:string, method="GET") => access(new Request("https://example.test/api/analysis",{
    method, headers:{"x-workspace":id,"content-type":"application/json"},
  }));
  expect(await read("unknown")).toMatchObject({status:403});
  expect(await read("shared")).toMatchObject({id:"shared"});
  expect(await read("shared","POST")).toMatchObject({status:403});
  expect(await read("mine","POST")).toMatchObject({id:"mine"});
});
