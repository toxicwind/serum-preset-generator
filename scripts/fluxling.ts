// scripts/fluxling.ts — drive the fluxling code-transformation engine through a
// bun-launched subprocess, with freeinference as the LLM backend (no .sh).
//
// fluxling is a Python package (cloned at modules/fluxling) that shells the
// OpenAI SDK. It reads GPTDIFF_* env vars for api-key/base-url/model; we point
// them at freeinference (OpenAI-compatible) and run gptpatch.
//
// Usage (bun):
//   bun scripts/fluxling.ts <goal> [repo_dir] [--max-tokens N] [--temperature T]
//
// Env: FREEINFERENCE_API_KEY (required), FREEINFERENCE_MODEL (default glm-5.3-flash)
import { $ } from "bun";
import { resolve } from "node:path";

const FREE_BASE = process.env.FREEINFERENCE_BASE ?? "https://freeinference.org/v1";
const FREE_KEY = process.env.FREEINFERENCE_API_KEY ?? process.env.FREEINFERENCE_KEY ?? "";
const FREE_MODEL = process.env.FREEINFERENCE_MODEL ?? "glm-5.3-flash";

const args = process.argv.slice(2);
const goal = args[0];
if (!goal) {
  console.error("usage: bun scripts/fluxling.ts <goal> [repo_dir]");
  process.exit(2);
}
if (!FREE_KEY) {
  console.error("fluxling: FREEINFERENCE_API_KEY not set (or FREEINFERENCE_KEY)");
  process.exit(2);
}

const repoDir = resolve(args[1] ?? ".");
const maxTokens = args[2] ? Number(args[2]) : 30000;
const temperature = args[3] ? Number(args[3]) : 1.0;

console.log(`[fluxling] backend=freeinference base=${FREE_BASE} model=${FREE_MODEL}`);
console.log(`[fluxling] goal: ${goal}`);
console.log(`[fluxling] repo: ${repoDir}`);

// Point fluxling at freeinference and run gptpatch's main().
const fluxlingDir = resolve(import.meta.dir, "../modules/fluxling");
const env: Record<string, string> = {
  GPTDIFF_LLM_API_KEY: FREE_KEY,
  GPTDIFF_LLM_BASE_URL: FREE_BASE,
  GPTDIFF_MODEL: FREE_MODEL,
  PIP_NO_INPUT: "1",
};

const proc = Bun.spawn(
  ["python", "-c", "import sys; sys.path.insert(0, r'.'); from fluxling.gptpatch import main; import os; sys.argv=['gptpatch','--goal',os.environ['FLUX_GOAL'],'--repo',os.environ['FLUX_REPO']]; main()"],
  {
    cwd: fluxlingDir,
    env: { ...process.env, ...env, FLUX_GOAL: goal, FLUX_REPO: repoDir },
    stdout: "inherit",
    stderr: "inherit",
  },
);
const exit = await proc.exited;
process.exit(exit ?? 1);