import { describe, expect, test } from "bun:test";
import { vibe, hashText } from "../src/vibe";

describe("vibe brain", () => {
  test("dark reese maps to Bass with a proper name", () => {
    const v = vibe("make me a dark detuned reese");
    expect(v.type).toBe("Bass");
    expect(v.name).toBe("Dark Detuned Reese");
    expect(v.line).toContain("low-end bass");
    expect(v.seed).toBe(hashText("make me a dark detuned reese"));
  });

  test("slow pad maps to Pad", () => {
    expect(vibe("a slow, ambient pad for atmosphere").type).toBe("Pad");
  });

  test("bright lead maps to Lead", () => {
    expect(vibe("i want a bright soaring lead").type).toBe("Lead");
  });

  test("choir request maps to Choir", () => {
    expect(vibe("angelic choir ahh voices").type).toBe("Choir");
  });

  test("fallback is Synth for noise", () => {
    const v = vibe("zzz qqq");
    expect(v.type).toBe("Synth");
    expect(v.name.length).toBeGreaterThan(0);
  });

  test("seed is deterministic", () => {
    expect(vibe("plucky arp").seed).toBe(vibe("plucky arp").seed);
  });
});