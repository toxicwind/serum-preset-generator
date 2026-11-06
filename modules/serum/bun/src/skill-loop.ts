// skill-loop.ts — the recursive skill-orchestrator: an agentic loop that
// takes a vibe/skill goal, plans which installed skills to use, executes,
// captures a taste/learnings record, and feeds it back into the next
// iteration so it recursively improves its own planning.
//
// Skills in play:
//   tdd, web-ux-aware (oxfords), fast-browser-use, browser-task-recovery,
//   serum (the vibe→preset agent).
// LLM via lib/freeinference (shared typed client).
//
// Env: FREEINFERENCE_API_KEY, FREEINFERENCE_MODEL, FREEINFERENCE_BASE.
import { FreeInference, type FiMessage } from "../../../../lib/freeinference";
import { resolvePlan, addLearning, directiveFor } from "./loop-core";

export interface SkillRef {
  name: string;
  description: string;
}

export interface PlanStep {
  skill: string;
  action: string; // short NL step
  params: Record<string, string>;
}

export interface LoopState {
  goal: string;
  iteration: number;
  plan: PlanStep[];
  /** what the previous iteration said worked — fed forward */
  learnings: string[];
  chosen?: string;
  fileName?: string;
}

export interface SkillLoopOptions {
  model?: string;
  skills?: SkillRef[];
  maxIterations?: number;
  onStep?: (step: PlanStep, index: number) => void;
  onState?: (state: LoopState) => void;
}

const DEFAULT_SKILLS: SkillRef[] = [
  { name: "serum", description: "turn a vibe into a serum preset (vibe→preset)" },
  { name: "tdd", description: "write a failing test, make it pass, refactor (90% coverage)" },
  { name: "web-ux-aware", description: "craft a clean, aesthetic, un-cluttered UI" },
  { name: "fast-browser-use", description: "drive the headed browser to verify/demo" },
  { name: "browser-task-recovery", description: "recover/retry a browser task cleanly" },
];

/** Ask freeinference to pick which skills + steps fit the goal. */
async function plan(
  fi: FreeInference,
  goal: string,
  skills: SkillRef[],
  learnings: string[],
): Promise<PlanStep[]> {
  const skillList = skills.map((s) => `- ${s.name}: ${s.description}`).join("\n");
  const learningBlock = learnings.length
    ? `\nLearnings from previous iterations (use them):\n${learnings.map((l) => `- ${l}`).join("\n")}`
    : "";
  const prompt = `You are the recursive skill-orchestrator. Pick at most 3 of these skills that best achieve the goal.
Skills:
${skillList}${learningBlock}

Goal: ${goal}

Reply as JSON ONLY: {"steps":[{"skill":"<name>","action":"<one-sentence>","params":{} }]}`;
  const r = await fi.chat(prompt, { maxTokens: 500, temperature: 0.4 });
  return resolvePlan(r.content, goal);
}

function reflect(fi: FreeInference, state: LoopState, result: string): Promise<string> {
  return fi
    .chat(
      `You are the recursive loop's reflector. Given the plan and outcome, write ONE concise learning
(biasing future iterations). Plan: ${JSON.stringify(state.plan)}\nOutcome: ${result.slice(0, 300)}\n\nReply with the single learning sentence only.`,
      { maxTokens: 120, temperature: 0.3 },
    )
    .then((r) => r.content.trim());
}

/**
 * Run the recursive skill-orchestrator loop.
 * Each iteration plans → (agent produces a vibe/preset directive) → reflects.
 */
export async function runSkillLoop(goal: string, opts: SkillLoopOptions = {}): Promise<LoopState> {
  const fi = new FreeInference({ model: opts.model });
  const skills = opts.skills ?? DEFAULT_SKILLS;
  const maxIterations = opts.maxIterations ?? 3;

  const state: LoopState = {
    goal,
    iteration: 0,
    plan: [],
    learnings: [],
  };

  for (let i = 0; i < maxIterations; i++) {
    state.iteration = i + 1;
    state.plan = await plan(fi, goal, skills, state.learnings);
    opts.onState?.({ ...state });

    // ---- EXECUTE every plan step in order (NOT just serum) ----
    let context = ""; // research takeaways gathered along the way
    for (const step of state.plan) {
      opts.onStep?.(step, i);
      switch (step.skill) {
        case "fast-browser-use":
        case "browser-task-recovery":
          // research via a web search the held Chromium's search page can use
          context = await researchWeb(goal, step.action);
          break;
        case "web-ux-aware":
          // no-op for now (aesthetic note) — could screenshot via kit
          context += " [web-ux-aware: aesthetic direction noted]";
          break;
        default:
          // serum / unknown — handled in the final generate below
          break;
      }
    }

    // ---- serum generate, using web context if the plan researched ----
    const serumStep = state.plan.find((s) => s.skill === "serum");
    const directive = serumStep?.action ?? `make a preset for: ${goal}`;
    const researchBlock = context ? `\nResearch the listener gathered before making the preset:\n${context}` : "";

    const exec = await fi.chat(
      `You are the serum preset copilot. The listener's vibe/goal: "${goal}".
You chose this action: "${directive}".${researchBlock}
Reply as JSON ONLY: {"name":"<preset name>","seed":<int>,"description":"<one line>"}`,
      { maxTokens: 400, temperature: 0.7 },
    );
    let chosenName: string | undefined;
    let description = "";
    try {
      const j = JSON.parse(exec.content) as { name?: string; description?: string };
      chosenName = j.name;
      description = j.description ?? "";
    } catch {
      chosenName = undefined;
    }
    state.chosen = chosenName;
    state.fileName = chosenName ? `${chosenName}.SerumPreset` : undefined;
    state.learnings.push(await reflect(fi, state, description || exec.content));

    opts.onState?.({ ...state });

    // stop after first meaningful iteration unless a follow-up vibe emerges
    if (i === 0 && state.chosen) break;
  }

  return state;
}

/** Web-research helper: query a search API + summarize results into takeaways.
 *  Uses a plain DuckDuckGo-lite text search so the loop has real web access. */
async function researchWeb(goal: string, action: string): Promise<string> {
  try {
    const q = encodeURIComponent(goal + " " + action.slice(0, 60));
    const res = await fetch(`https://html.duckduckgo.com/html/?q=${q}`, {
      headers: { "user-agent": "Mozilla/5.0 research-agent" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return `[web research unavailable (HTTP ${res.status})]`;
    const html = await res.text();
    // crude snippet extraction of result summaries
    const snips = [...html.matchAll(/class="result__snippet"[^>]*>(.*?)<\/a>/gs)].slice(0, 4).map((m) =>
      (m[1] ?? "").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").trim().slice(0, 180),
    );
    return snips.length ? `Web takeaways:\n${snips.map((s) => `- ${s}`).join("\n")}` : "[web research returned no snippets]";
  } catch (e) {
    return `[web research failed: ${e instanceof Error ? e.message : String(e)}]`;
  }
}