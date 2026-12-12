import { it, expect } from "vitest";
import { trialState, duration } from "../trial";
import { reviewAnswer } from "../answers";
it("expires at exactly seven days", () => {
  expect(trialState(undefined, 1).status).toBe("new");
  expect(trialState("1", duration).status).toBe("active");
  expect(trialState("1", duration + 1).status).toBe("expired");
  expect(trialState("bad", 1).status).toBe("expired");
  expect(trialState("2", 1).status).toBe("expired");
});
it("distinguishes brand mentions from source links", () => {
  expect(
    reviewAnswer(
      "A+B and a+b. https://www.shop.example/path",
      "A+B",
      "shop.example",
    ),
  ).toEqual({ mentions: 2, linked: true, sources: ["shop.example"] });
  expect(
    reviewAnswer("Shopping https://shop.example.com", "shop", "shop.example"),
  ).toMatchObject({ mentions: 0, linked: false });
});
