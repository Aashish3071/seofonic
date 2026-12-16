export type LlmProviderName = "gemini" | "openai" | "anthropic" | "local-deterministic";

export interface LlmResponse {
  provider: LlmProviderName;
  text: string;
}

/**
 * The provider a call would try first, or null when no AI key is set. Used to
 * show AI features as off, with the key to add, instead of pretending.
 */
export function aiProvider(): Exclude<LlmProviderName, "local-deterministic"> | null {
  const preferred = process.env.AI_PROVIDER?.toLowerCase();
  const keys = {
    gemini: !!process.env.GEMINI_API_KEY?.trim(),
    openai: !!process.env.OPENAI_API_KEY?.trim(),
    anthropic: !!process.env.ANTHROPIC_API_KEY?.trim(),
  } as const;
  if (preferred && preferred in keys) return keys[preferred as keyof typeof keys] ? (preferred as keyof typeof keys) : null;
  return keys.gemini ? "gemini" : keys.openai ? "openai" : keys.anthropic ? "anthropic" : null;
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
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const preferred = process.env.AI_PROVIDER?.toLowerCase();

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
