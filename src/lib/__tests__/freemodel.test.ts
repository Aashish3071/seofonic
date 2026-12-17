import { describe, expect, it } from "vitest";
import { gatewayWriter } from "@/lib/engine/collect";
import { providerLabel } from "@/lib/content/ai";
import {
  aiProvider,
  FREEMODEL_DEFAULT_MODELS,
  freemodelModels,
  generateWithFreeModel,
  stripThinking,
} from "@/lib/llm/gateway";

type Call = { url: string; body: Record<string, unknown>; auth: string | null };

/** A fake fetch that answers each model from a table and records every call. */
function fakeFetch(answers: Record<string, { status: number; content?: string | null } | ((body: Record<string, unknown>) => { status: number; content?: string | null })>) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    calls.push({ url, body, auth: new Headers(init.headers).get("authorization") });
    const spec = answers[String(body.model)];
    const a = typeof spec === "function" ? spec(body) : (spec ?? { status: 404 });
    return new Response(
      JSON.stringify(a.status === 200 ? { choices: [{ message: { content: a.content ?? null } }] } : { error: "x" }),
      { status: a.status, headers: { "Content-Type": "application/json" } },
    );
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const base = { apiKey: "fm_test", systemPrompt: "sys", userPrompt: "user" };

describe("FreeModel provider", () => {
  it("comes first when its key is set, unless AI_PROVIDER names another", () => {
    expect(aiProvider({})).toBeNull();
    expect(aiProvider({ FREEMODEL_API_KEY: "k", GEMINI_API_KEY: "g" })).toBe("freemodel");
    expect(aiProvider({ FREEMODEL_API_KEY: "k", GEMINI_API_KEY: "g", AI_PROVIDER: "gemini" })).toBe("gemini");
    expect(aiProvider({ FREEMODEL_API_KEY: "k", AI_PROVIDER: "FreeModel " })).toBe("freemodel");
    // A preferred provider without its key stays off rather than guessing.
    expect(aiProvider({ FREEMODEL_API_KEY: "k", AI_PROVIDER: "gemini" })).toBeNull();
    expect(aiProvider({ GEMINI_API_KEY: "g" })).toBe("gemini");
  });

  it("switches the analysis writer on with only a FreeModel key", () => {
    expect(gatewayWriter({})).toBeNull();
    expect(gatewayWriter({ FREEMODEL_API_KEY: "k" })).not.toBeNull();
  });

  it("reads the model list from FREEMODEL_MODEL, or uses the default", () => {
    expect(freemodelModels({})).toEqual(FREEMODEL_DEFAULT_MODELS);
    expect(freemodelModels({ FREEMODEL_MODEL: " gemini-4-carbon , gpt-6-luna,gemini-4-carbon" })).toEqual([
      "gemini-4-carbon",
      "gpt-6-luna",
    ]);
  });

  it("sends an OpenAI-style request with the key and room for thinking", async () => {
    const { impl, calls } = fakeFetch({ "gemini-4-hydrogen": { status: 200, content: "Hello" } });
    const res = await generateWithFreeModel({ ...base, maxTokens: 3000, env: {}, fetchImpl: impl });
    expect(res).toEqual({ provider: "freemodel", text: "Hello", model: "gemini-4-hydrogen" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://freemodel.in/v1/chat/completions");
    expect(calls[0].auth).toBe("Bearer fm_test");
    expect(calls[0].body.max_tokens).toBe(8192);
    expect(calls[0].body.messages).toEqual([
      { role: "system", content: "sys" },
      { role: "user", content: "user" },
    ]);
  });

  it("uses FREEMODEL_BASE_URL without a trailing slash", async () => {
    const { impl, calls } = fakeFetch({ "gpt-6-luna": { status: 200, content: "ok" } });
    await generateWithFreeModel({
      ...base,
      env: { FREEMODEL_BASE_URL: "https://example.test/v1/", FREEMODEL_MODEL: "gpt-6-luna" },
      fetchImpl: impl,
    });
    expect(calls[0].url).toBe("https://example.test/v1/chat/completions");
  });

  it("moves to the next model when one isn't on the plan or answers only with thinking", async () => {
    const { impl, calls } = fakeFetch({
      "gemini-4-carbon": { status: 404 },
      "gpt-6.2-astra": { status: 200, content: "" },
      "gpt-6-luna": { status: 200, content: "<think>plan</think>\nThe answer" },
    });
    const res = await generateWithFreeModel({
      ...base,
      env: { FREEMODEL_MODEL: "gemini-4-carbon,gpt-6.2-astra,gpt-6-luna" },
      fetchImpl: impl,
    });
    expect(res).toEqual({ provider: "freemodel", text: "The answer", model: "gpt-6-luna" });
    expect(calls.map((c) => c.body.model)).toEqual(["gemini-4-carbon", "gpt-6.2-astra", "gpt-6-luna"]);
  });

  it("asks once more without a temperature when a model refuses the request", async () => {
    const { impl, calls } = fakeFetch({
      "gpt-6-luna": (body) => (body.temperature === undefined ? { status: 200, content: "ok" } : { status: 400 }),
    });
    const res = await generateWithFreeModel({ ...base, env: { FREEMODEL_MODEL: "gpt-6-luna" }, fetchImpl: impl });
    expect(res?.text).toBe("ok");
    expect(calls).toHaveLength(2);
  });

  it("gives up with null when every model fails, including a spent allowance", async () => {
    const { impl } = fakeFetch({ "gemini-4-hydrogen": { status: 402 }, "gpt-6.2-astra": { status: 500 } });
    expect(await generateWithFreeModel({ ...base, env: {}, fetchImpl: impl })).toBeNull();
    const throwing = (async () => {
      throw new Error("network");
    }) as unknown as typeof fetch;
    expect(await generateWithFreeModel({ ...base, env: {}, fetchImpl: throwing })).toBeNull();
  });

  it("names the provider and model beside AI work", () => {
    expect(providerLabel("freemodel", "gemini-4-hydrogen")).toBe("FreeModel (gemini-4-hydrogen)");
    expect(providerLabel("gemini")).toBe("Gemini");
    expect(stripThinking("<THINK>a</THINK> b")).toBe("b");
  });
});
