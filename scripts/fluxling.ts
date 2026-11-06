// scripts/fluxling.ts — drive the fluxling-rig Bun/TS harness (estate flux pen).
//
// Replaces the old Python gptpatch wrapper (modules/fluxling, empty). Uses the
// estate's fluxling-rig product: Bun-forward, tsgo-checked, kryptos SSOT,
// routed through rhodochrosite (:25193). No local Python, no direct
// freeinference.org.
//
// Usage (bun):
//   bun scripts/fluxling.ts <goal> [repo_dir]
import { $ } from "bun";
import { resolve } from "node:path";

const RIG_BIN = resolve(import.meta.dir, "../../pens/flux/products/fluxling-rig/bin/fluxling-rig.ts");

const args = process.argv.slice(2);
const goal = args[0];
if (!goal) {
  console.error("usage: bun scripts/fluxling.ts <goal> [repo_dir]");
  process.exit(2);
}

// The rig reads its task list from rig.yml (kryptos key, router :25193).
// We pass the goal + repo as a one-shot via env so no rig.yml edit is needed.
const repoDir = resolve(args[1] ?? ".");
console.log(`[fluxling] backend=fluxling-rig (router :25193, kryptos SSOT)`);
console.log(`[fluxling] goal: ${goal}`);
console.log(`[fluxling] repo: ${repoDir}`);

const proc = Bun.spawn(["bun", RIG_BIN, "--once"], {
  env: { ...process.env, FLUXLING_GOAL: goal, FLUXLING_REPO: repoDir },
  stdout: "inherit",
  stderr: "inherit",
});
const exit = await proc.exited;
process.exit(exit ?? 1);