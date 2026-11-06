// lib/freeinference.ts — the single typed client for freeinference (and any
// OpenAI-compatible host). TS7, bun-first. All /chat/completions calls go
// through here.
//
// Env: FREEINFERENCE_API_KEY (or FREEINFERENCE_KEY), FREEINFERENCE_MODEL,
//      FREEINFERENCE_BASE (default https://freeinference.org/v1)
//
// Usage:
//   import { FreeInference } from "lib/freeinference";
//   const fi = new FreeInference({ model: "glm-5.3-flash" });
//   const out = await fi.chat("dark reese please");
//   const out = await fi.chat([{ role: "user", content: "..." }], { maxTokens: 900 });

export interface FiMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
}

export interface FiChatOptions {
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  /** Optional additional model params (e.g. reasoning) passed to the body. */
  [key: string]: unknown;
}

export interface FiChatResult {
  content: string;
  model: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  raw: unknown;
}

export interface FreeInferenceConfig {
  /** e.g. "glm-5.3-flash", "deepseek-v4-flash" */
  model?: string;
  base?: string;
  key?: string;
  /** attach these headers to every request (useful for proxies) */
  headers?: Record<string, string>;
}

/** Thin, typed wrapper over the OpenAI-compatible /chat/completions endpoint. */
export class FreeInference {
  readonly base;
  readonly model;
  private readonly key;
  private readonly headers;

  constructor(cfg: FreeInferenceConfig = {}) {
    this.base = (cfg.base ?? process.env.FREEINFERENCE_BASE ?? "https://freeinference.org/v1").replace(/\/$/, "");
    this.model = cfg.model ?? process.env.FREEINFERENCE_MODEL ?? "glm-5.3-flash";
    this.key = cfg.key ?? process.env.FREEINFERENCE_API_KEY ?? process.env.FREEINFERENCE_KEY ?? "";
    this.headers = cfg.headers ?? {};
    if (!this.key) throw new Error("freeinference: FREEINFERENCE_API_KEY not set — pass key to the constructor or set env");
  }

  /** Send a chat completion. Accepts a string (single user msg) or a full message list. */
  async chat(
    input: string | FiMessage[],
    opts: FiChatOptions = {},
  ): Promise<FiChatResult> {
    const messages: FiMessage[] =
      typeof input === "string" ? [{ role: "user", content: input }] : input;

    const { maxTokens, temperature, topP, ...extra } = opts;
    const body: Record<string, unknown> = {
      model: this.model,
      messages,
      stream: false,
    };
    if (maxTokens !== undefined) body.max_tokens = maxTokens;
    if (temperature !== undefined) body.temperature = temperature;
    if (topP !== undefined) body.top_p = topP;
    Object.assign(body, extra);

    const res = await fetch(`${this.base}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.key}`,
        "content-type": "application/json",
        ...this.headers,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`freeinference chat ${res.status}: ${text.slice(0, 300)}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: FiChatResult["usage"];
    };
    const content = data.choices?.[0]?.message?.content?.trim() ?? "";
    return { content, model: this.model, ...(data.usage ? { usage: data.usage } : {}), raw: data };
  }

  /** Stream a completion, calling onDelta per content chunk. */
  async chatStream(
    input: string | FiMessage[],
    opts: FiChatOptions & { onDelta: (delta: string) => void },
  ): Promise<FiChatResult> {
    const messages: FiMessage[] =
      typeof input === "string" ? [{ role: "user", content: input }] : input;
    const { maxTokens, temperature, topP, onDelta, ...extra } = opts;
    const body: Record<string, unknown> = {
      model: this.model,
      messages,
      stream: true,
      ...extra,
    };
    if (maxTokens !== undefined) body.max_tokens = maxTokens;
    if (temperature !== undefined) body.temperature = temperature;
    if (topP !== undefined) body.top_p = topP;

    const res = await fetch(`${this.base}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.key}`,
        "content-type": "application/json",
        ...this.headers,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok || !res.body) {
      const text = await res.text();
      throw new Error(`freeinference stream ${res.status}: ${text.slice(0, 300)}`);
    }
    let content = "";
    for await (const chunk of res.body) {
      const text = new TextDecoder().decode(
        chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk),
      );
      const lines = text.split("\n").filter((l) => l.startsWith("data:"));
      for (const line of lines) {
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const j = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
          const delta = j.choices?.[0]?.delta?.content ?? "";
          if (delta) {
            content += delta;
            onDelta(delta);
          }
        } catch {
          /* ignore partial/non-JSON lines */
        }
      }
    }
    return { content, model: this.model, raw: content };
  }

  /** List models from the host (and/or 400 on missing). */
  async models(): Promise<{ id: string }[]> {
    const res = await fetch(`${this.base}/models`, {
      headers: { authorization: `Bearer ${this.key}` },
    });
    if (!res.ok) throw new Error(`freeinference models ${res.status}`);
    const data = (await res.json()) as { data?: { id: string }[] };
    return data.data ?? [];
  }
}

/** Convenience default instance (uses env). */
export const freeInference = new FreeInference();

/** One-shot helper: prompt string → text. */
export async function fiCompletions(
  prompt: string,
  opts: FiChatOptions & Partial<FreeInferenceConfig> = {},
): Promise<string> {
  const { key, base, model, ...chatOpts } = opts;
  const fi = new FreeInference({
    ...(key ? { key } : {}),
    ...(base ? { base } : {}),
    ...(model ? { model } : {}),
  });
  const r = await fi.chat(prompt, chatOpts);
  return r.content;
}