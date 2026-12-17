export type LlmProviderName = "freemodel" | "gemini" | "openai" | "anthropic" | "local-deterministic";

export interface LlmResponse {
  provider: LlmProviderName;
  text: string;
  /** The model that answered, when the provider lets you pick one (FreeModel). */
  model?: string;
}

type Env = Record<string, string | undefined>;

/** FreeModel's OpenAI-style endpoint (https://freemodel.in/docs/chat-completions). */
export const FREEMODEL_BASE_URL = "https://freemodel.in/v1";

/**
 * Models tried in order when FREEMODEL_MODEL isn't set. Gemini 4 Hydrogen is
 * the cheaper of the two Google models; GPT-6.2 Astra is on FreeModel's free
 * plan, so drafts still work when Hydrogen isn't on the key's plan or is down.
 */
export const FREEMODEL_DEFAULT_MODELS = ["gemini-4-hydrogen", "gpt-6.2-astra"];

/** The models to try, from FREEMODEL_MODEL (comma-separated) or the default list. */
export function freemodelModels(env: Env = process.env): string[] {
  const list = (env.FREEMODEL_MODEL ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return list.length ? [...new Set(list)] : FREEMODEL_DEFAULT_MODELS;
}

const PROVIDERS = ["freemodel", "gemini", "openai", "anthropic"] as const;
type KeyedProvider = (typeof PROVIDERS)[number];
const KEY_VAR: Record<KeyedProvider, string> = {
  freemodel: "FREEMODEL_API_KEY",
  gemini: "GEMINI_API_KEY",
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

/**
 * The provider a call would try first, or null when no AI key is set. Used to
 * show AI features as off, with the key to add, instead of pretending.
 * FreeModel comes first when its key is set, unless AI_PROVIDER names another.
 */
export function aiProvider(env: Env = process.env): KeyedProvider | null {
  const preferred = env.AI_PROVIDER?.trim().toLowerCase();
  const has = (p: KeyedProvider) => !!env[KEY_VAR[p]]?.trim();
  if (preferred && (PROVIDERS as readonly string[]).includes(preferred))
    return has(preferred as KeyedProvider) ? (preferred as KeyedProvider) : null;
  return PROVIDERS.find(has) ?? null;
}

/** Drops any thinking a model wrote inline, before its answer. */
export function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

/**
 * One call through FreeModel, trying each model in turn until one answers.
 * A model that isn't on the key's plan (404), a spent allowance (402), an
 * error, a timeout or an answer with only reasoning in it moves on to the
 * next model. All the models share one time limit.
 */
export async function generateWithFreeModel(params: {
  apiKey: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  timeoutMs?: number;
  env?: Env;
  fetchImpl?: typeof fetch;
}): Promise<LlmResponse | null> {
  const env = params.env ?? process.env;
  const doFetch = params.fetchImpl ?? fetch;
  const base = (env.FREEMODEL_BASE_URL?.trim() || FREEMODEL_BASE_URL).replace(/\/+$/, "");
  const deadline = params.timeoutMs ? Date.now() + params.timeoutMs : null;
  // Reasoning models spend output tokens on thinking first (FreeModel counts it
  // in max_tokens), so leave room for that on top of the answer itself.
  const maxTokens = params.maxTokens ? Math.max(8192, params.maxTokens + 4096) : undefined;

  for (const model of freemodelModels(env)) {
    const left = deadline ? deadline - Date.now() : null;
    if (left !== null && left < 3000) break;
    const call = async (withTemperature: boolean) => {
      try {
        return await doFetch(`${base}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${params.apiKey}` },
          signal: left !== null ? AbortSignal.timeout(left) : undefined,
          body: JSON.stringify({
            model,
            ...(withTemperature ? { temperature: 0.3 } : {}),
            ...(maxTokens ? { max_tokens: maxTokens } : {}),
            messages: [
              { role: "system", content: params.systemPrompt },
              { role: "user", content: params.userPrompt },
            ],
          }),
        });
      } catch {
        return null;
      }
    };
    let res = await call(true);
    // Some reasoning models refuse a temperature; ask once more without it.
    if (res?.status === 400) res = await call(false);
    if (!res?.ok) continue;
    const data = (await res.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    } | null;
    const text = stripThinking(data?.choices?.[0]?.message?.content ?? "");
    if (text) return { provider: "freemodel", text, model };
  }
  return null;
}

export async function generateWithGateway(params: {
  systemPrompt: string;
  userPrompt: string;
  /** Longest answer to allow, in tokens. Long drafts need more than the default. */
  maxTokens?: number;
  /** Give up on a provider after this long, in milliseconds. */
  timeoutMs?: number;
}): Promise<LlmResponse | null> {
  const signal = () => (params.timeoutMs ? AbortSignal.timeout(params.timeoutMs) : undefined);
  const safe = async (run: () => Promise<Response>) => {
    try {
      return await run();
    } catch {
      return null;
    }
  };
  const freemodelKey = process.env.FREEMODEL_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const preferred = process.env.AI_PROVIDER?.trim().toLowerCase();

  if ((preferred === "freemodel" || !preferred) && freemodelKey) {
    const res = await generateWithFreeModel({
      apiKey: freemodelKey,
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
      maxTokens: params.maxTokens,
      timeoutMs: params.timeoutMs,
    });
    if (res) return res;
  }

  if ((preferred === "gemini" || !preferred) && geminiKey) {
    const res = await safe(() =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: signal(),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: params.systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
            generationConfig: params.maxTokens
              ? { temperature: 0.3, maxOutputTokens: params.maxTokens, thinkingConfig: { thinkingBudget: 0 } }
              : { temperature: 0.3 },
          }),
        },
      ),
    );
    if (res?.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      if (text) return { provider: "gemini", text };
    }
  }

  if ((preferred === "openai" || !preferred) && openaiKey) {
    const res = await safe(() =>
      fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: signal(),
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.3,
          ...(params.maxTokens ? { max_tokens: params.maxTokens } : {}),
          messages: [
            { role: "system", content: params.systemPrompt },
            { role: "user", content: params.userPrompt },
          ],
        }),
      }),
    );
    if (res?.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return { provider: "openai", text };
    }
  }

  if ((preferred === "anthropic" || !preferred) && anthropicKey) {
    const res = await safe(() =>
      fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
        },
        signal: signal(),
        body: JSON.stringify({
          model: "claude-3-5-sonnet-latest",
          max_tokens: params.maxTokens ?? 1024,
          system: params.systemPrompt,
          messages: [{ role: "user", content: params.userPrompt }],
        }),
      }),
    );
    if (res?.ok) {
      const data = (await res.json()) as {
        content?: Array<{ text?: string }>;
      };
      const text = data.content?.[0]?.text?.trim();
      if (text) return { provider: "anthropic", text };
    }
  }

  return null;
}
