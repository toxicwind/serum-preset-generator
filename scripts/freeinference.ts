#!/usr/bin/env bun
// scripts/freeinference.ts — TS7 replacement for freeinference_hook.py.
// Runs the vibe->preset prompt chain through the shared lib/freeinference
// client. Same CLI contract as the old Python hook.
//
// Usage:
//   bun scripts/freeinference.ts --vibe "dark industrial, cold, metallic" [--out ./out] [--model glm-5.3-flash]
import { FreeInference } from "../lib/freeinference";
import { resolve, dirname } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

interface CliArgs {
  vibe?: string;
  out?: string;
  model?: string;
  maxTokens?: number;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--vibe") args.vibe = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--model") args.model = argv[++i];
    else if (a === "--max-tokens") args.maxTokens = Number(argv[++i]);
    else if (a === "--help" || a === "-h") {
      console.log(`usage: bun scripts/freeinference.ts --vibe "<prompt>" [--out <dir>] [--model <m>] [--max-tokens N]`);
      process.exit(0);
    }
  }
  return args;
}

const PROMPT_TEMPLATE = (vibe: string) => `You are a sound-design copilot. Turn the vibe below into:
- a serum preset name
- a one-sentence description
- a seed

Vibe: ${vibe}

Reply as JSON: {"name":"...","description":"...","seed":123}.

Keep it concise.`;

async function main() {
  const { vibe, out, model, maxTokens } = parseArgs(process.argv.slice(2));
  if (!vibe) {
    console.error("freeinference.ts: --vibe is required");
    process.exit(2);
  }
  const fi = new FreeInference({ model });
  const prompt = PROMPT_TEMPLATE(vibe);
  console.error(`[freeinference] model=${fi.model} vibe="${vibe}"`);

  const r = await fi.chat(prompt, { maxTokens: maxTokens ?? 500, temperature: 0.8 });
  console.log(r.content);

  if (out) {
    const dir = dirname(resolve(out));
    mkdirSync(dir, { recursive: true });
    const seed = createHash("sha256").update(vibe).digest("hex").slice(0, 8);
    const meta = { vibe, model: fi.model, seed, response: r.content };
    writeFileSync(resolve(out), JSON.stringify(meta, null, 2));
    console.error(`[freeinference] wrote ${out}`);
  }
}

main().catch((err) => {
  console.error(`freeinference.ts: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});