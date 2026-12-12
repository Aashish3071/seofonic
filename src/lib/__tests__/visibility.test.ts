import { it, expect } from "vitest";
import {
  pilot,
  projectSchema,
  discovery,
  readEvidence,
  summarize,
} from "../visibility";
const prompts = discovery(pilot.category, pilot.feature);
const project = projectSchema.parse({ ...pilot, prompts });
function run(answer: string, links: string[] = []) {
  const text = answer + " [StacksGPT]";
  return readEvidence(
    {
      id: "example",
      status: "completed",
      model: "fixture",
      output: [
        {
          type: "web_search_call",
          status: "completed",
          action: { sources: [{ url: "https://stacksgpt.com/" }] },
        },
        {
          type: "message",
          status: "completed",
          content: [
            {
              type: "output_text",
              text,
              annotations: links.map((url) => ({
                type: "url_citation",
                url,
                start_index: answer.length + 1,
                end_index: text.length,
              })),
            },
          ],
        },
      ],
    },
    project,
    prompts[0],
  );
}
it("counts one answer for repeated names and citations", () => {
  const first = run("stacksgpt, StacksGPT and Wix.", [
    "https://stacksgpt.com",
    "https://www.stacksgpt.com/pricing",
  ]);
  const second = run("A website builder", ["https://www.stacksgpt.com"]);
  const third = run("Try StacksGPT.", ["https://other.example"]);
  expect(first.others).toEqual(["Wix"]);
  expect(second.mentioned).toBe(false);
  expect(third.cited).toBe(false);
  expect(summarize([first, second, third])).toEqual({
    n: 3,
    visibility: 66.7,
    citation: 66.7,
  });
});
it("ignores URLs, similar names, source labels, hosted customers and merely consulted sources", () => {
  for (const url of [
    "https://shop.stacksgpt.com",
    "https://stacksgpt.com.example",
    "https://other.example/?site=stacksgpt.com",
  ]) {
    const r = run(
      "Use StacksGPTPro or stacksgpt.com or https://stacksgpt.com/",
      [url],
    );
    expect([r.cited, r.mentioned]).toEqual([false, false]);
  }
  expect(run("Wix only", []).cited).toBe(false);
});
it("rejects missing searches and incomplete answers without creating a zero score", () => {
  expect(() =>
    readEvidence(
      { id: "a", model: "x", status: "completed", output: [] },
      project,
      prompts[0],
    ),
  ).toThrow();
  expect(summarize([])).toEqual({ n: 0, visibility: null, citation: null });
});
it("rejects branded and duplicate prompts", () => {
  for (const questions of [
    ["What is Stacks GPT?"],
    ["Show me tools", "Show me tools?"],
  ])
    expect(
      projectSchema.safeParse({ ...pilot, prompts: questions }).success,
    ).toBe(false);
});
