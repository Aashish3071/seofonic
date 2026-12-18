import { describe, it, vi, expect } from "vitest";
import { reserve } from "@/lib/store/limits";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/store/admin", () => ({ adminClient: () => ({ rpc }) }));

describe("shared usage reservations", () => {
  it("distinguishes successful reservations, exhausted limits and unavailable storage", async () => {
    rpc.mockResolvedValueOnce({data:true}).mockResolvedValueOnce({data:false}).mockRejectedValueOnce(Error());
    expect(await reserve("workspace-a","crawl")).toBeNull();
    expect(rpc).toHaveBeenCalledWith("seofonic_reserve",expect.objectContaining({p_scope:"workspace-a",p_operation:"crawl"}));
    const blocked = await reserve("workspace-a","crawl");
    expect(blocked?.status).toBe(429);
    expect(Number(blocked?.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await reserve("workspace-b","crawl"))?.status).toBe(503);
  });
});
