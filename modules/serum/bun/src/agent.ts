// agent.ts — the freeinference-powered agent behind the serum chat.
// Uses the shared lib/freeinference client (single source for /chat/completions).
// Turns a vibe into a preset (and optionally an Ableton audition step).
//
// Env: FREEINFERENCE_API_KEY, FREEINFERENCE_MODEL, FREEINFERENCE_BASE.
import { FreeInference, type FiMessage } from "../../../lib/freeinference";
import type { Vibe } from "./vibe";

const MODEL = process.env.FREEINFERENCE_MODEL ?? "glm-5.3-flash";

export type AgentTurn =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; vibe?: Vibe; fileName?: string }
  | { role: "tool"; text: string };

export interface AgentConfig {
  model?: string;
  system?: string;
  onTurn?: (turn: AgentTurn) => void;
}

const DEFAULT_SYSTEM = `You are The Auditioner's serum module — a warm, precise sound-design copilot.
Turn a vibe into a serum preset. Keep replies short and human. When the user
gives a vibe (e.g. "dark reese", "slow warm pad"), name a preset and describe
it. Offer to audition it live in Ableton. Never mention scripts paths or the
generator internals.`;

export function createAgent(cfg: AgentConfig = {}) {
  const model = cfg.model ?? MODEL;
  const system = cfg.system ?? DEFAULT_SYSTEM;
  const fi = new FreeInference({ model });
  const history: FiMessage[] = [{ role: "system", content: system }];

  async function turn(text: string, opts?: { maxTokens?: number }): Promise<string> {
    history.push({ role: "user", content: text });
    const reply = await fi.chat(history, { maxTokens: opts?.maxTokens ?? 600 });
    history.push({ role: "assistant", content: reply.content });
    return reply.content;
  }

  return {
    model,
    turn,
    reset() {
      history.length = 1;
      history[0] = { role: "system", content: system };
    },
    history,
  };
}

/** Convenience: send a vibe and return the assistant's text. */
export async function askVibe(vibeText: string, cfg: AgentConfig = {}): Promise<string> {
  const agent = createAgent(cfg);
  return agent.turn(vibeText);
}