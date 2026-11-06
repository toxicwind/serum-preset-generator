// loop-core.test.ts — live-TDD coverage of the recursive skill-loop's pure core.
// Per the tdd skill: red-green-refactor toward 90% coverage.
import { expect, test } from "bun:test";
import {
  parsePlan,
  fallbackPlan,
  resolvePlan,
  addLearning,
  nextIteration,
  directiveFor,
  isSkillKnown,
} from "../src/loop-core";
import type { LoopState, PlanStep } from "../src/skill-loop";

const SKILLS = [
  { name: "serum", description: "vibe→preset" },
  { name: "tdd", description: "test first" },
];

function step(skill: string, action: string): PlanStep {
  return { skill, action, params: {} };
}

test("parsePlan parses valid JSON steps and caps at 3", () => {
  const raw = JSON.stringify({ steps: [step("a", "one"), step("b", "two"), step("c", "three"), step("d", "four")] });
  const steps = parsePlan(raw);
  expect(steps.length).toBe(3);
  expect(steps[0]?.skill).toBe("a");
});

test("parsePlan dedups skills", () => {
  const raw = JSON.stringify({ steps: [step("serum", "x"), step("serum", "y")] });
  expect(parsePlan(raw).length).toBe(1);
});

test("parsePlan returns [] on invalid JSON", () => {
  expect(parsePlan("not json")).toEqual([]);
});

test("fallbackPlan always produces a serum step for the goal", () => {
  const p = fallbackPlan("dark reese");
  expect(p.length).toBe(1);
  expect(p[0]?.skill).toBe("serum");
  expect(p[0]?.action ?? "").toContain("dark reese");
});

test("resolvePlan uses the parsed plan, falls back otherwise", () => {
  const good = resolvePlan(JSON.stringify({ steps: [{ skill: "tdd", action: "write test", params: {} }] }), "g");
  expect(good[0]?.skill).toBe("tdd");
  const bad = resolvePlan("garbage", "g");
  expect(bad[0]?.skill).toBe("serum");
});

test("addLearning appends and caps at 5", () => {
  let l: string[] = [];
  for (let i = 0; i < 7; i++) l = addLearning(l, `l${i}`);
  expect(l.length).toBe(5);
  expect(l[0]).toBe("l2");
  expect(l[4]).toBe("l6");
});

test("addLearning ignores blank", () => {
  expect(addLearning(["a"], "  ")).toEqual(["a"]);
});

test("nextIteration bumps and stores learnings", () => {
  const s = { goal: "g", iteration: 1, plan: [], learnings: [] } satisfies LoopState;
  nextIteration(s, ["x"]);
  expect(s.iteration).toBe(2);
  expect(s.learnings).toEqual(["x"]);
});

test("directiveFor picks the serum action, falls back to goal", () => {
  const state = { goal: "g", iteration: 1, plan: [{ skill: "serum", action: "do it", params: {} }], learnings: [] } satisfies LoopState;
  expect(directiveFor(state, "g")).toBe("do it");
  expect(directiveFor({ ...state, plan: [] }, "my goal")).toContain("my goal");
});

test("isSkillKnown matches an existing skill", () => {
  expect(isSkillKnown("serum", SKILLS)).toBe(true);
  expect(isSkillKnown("nope", SKILLS)).toBe(false);
});