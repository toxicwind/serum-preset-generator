// loop-core.ts — the pure, unit-testable core of the recursive skill
// orchestrator. No LLM, no I/O: plan parsing, iteration bookkeeping, learning
// accumulation. This is what live TDD targets (90% coverage).
import type { PlanStep, LoopState, SkillRef } from "./skill-loop";

/** Parse a freeinference plan response into PlanStep[] (≤3, dedup'd skills). */
export function parsePlan(raw: string): PlanStep[] {
  try {
    const j = JSON.parse(raw) as { steps?: PlanStep[] };
    const steps = (j.steps ?? []).slice(0, 3);
    const seen = new Set<string>();
    return steps.filter((s) => {
      const key = s.skill;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch {
    return [];
  }
}

/** Build the deterministic fallback plan when the LLM reply isn't JSON. */
export function fallbackPlan(goal: string): PlanStep[] {
  return [{ skill: "serum", action: `generate preset for: ${goal}`, params: { vibe: goal } }];
}

/** Map a raw plan string to steps, falling back when it fails to parse. */
export function resolvePlan(raw: string, goal: string): PlanStep[] {
  const steps = parsePlan(raw);
  return steps.length > 0 ? steps : fallbackPlan(goal);
}

/** Append a learning, keeping at most `cap` (oldest kept, newest last). */
export function addLearning(learnings: string[], learning: string, cap = 5): string[] {
  const next = learning.trim() ? [...learnings, learning.trim()] : learnings;
  return next.length > cap ? next.slice(next.length - cap) : next;
}

/** Advance a LoopState to the next iteration (mutates + returns it). */
export function nextIteration(state: LoopState, learnings: string[]): LoopState {
  state.iteration += 1;
  state.learnings = learnings;
  return state;
}

/** Pick the serum step's action as the execution directive; fall back to goal. */
export function directiveFor(state: LoopState, goal: string): string {
  const serum = state.plan.find((s) => s.skill === "serum");
  return serum?.action ?? `make a preset for: ${goal}`;
}

/** Validate a skill ref list used by the planner. */
export function isSkillKnown(skill: string, skills: SkillRef[]): boolean {
  return skills.some((s) => s.name === skill);
}