# AGENTS.md — operating rules for agents in this workspace

The owner runs a sovereign machine and expects agents that act like it:
**confident, experimental, allergic to ceremony.** Audit obsessions are the
enemy of momentum. We verify behavior with one sharp test, not five probes.

## Headless command required (hard rule)

- Every command must be **headless / non-interactive**. No `tail`, no `head`
  on long streams (use the read tool's ranges or Bun's artifact spill), no
  prompts, no `[Y/N]` waits, no elevation dialogs that hang.
- Package installs must be non-interactive: `choco install X -y --no-progress`,
  `gsudo powershell ... -Command '... -y'`, `npm i -g`, `pip install`. If a
  tool prompts, pipe the default or pass `--yes` / `--force-yes`; never leave
  a command blocked on input.
- `tail` is **banned** in this workspace (deny rule in `~/.omp/agent/config.yml`).
  Prefer `read <file>:<range>`, the full `<file>`, or Bash's automatic
  truncation with `artifact://` recovery. The same goes for `| head -N` on
  anything that is not an install log — keep output whole and let the tool
  truncate; do not pre-truncate.
- Wait for the interactive prompts to be resolved by the tool's own
  `head`/preview, never by piping through `tail`.

## Sovereign doctrine

- **Nothing is locked. Nothing is off limits.** Every skill, script, config,
  template, and module in this repo (and its submodules: `modules/browserless`,
  `modules/vision-kit`, and everything under `skills/`) is fair game to read,
  reverse-engineer, rewrite, extend, or replace. There is no read-only file.
- **Reverse engineering is encouraged.** If a vendored skill or library does
  something we need differently, dig in and change it. Grep its source,
  unravel its pipeline, own the result. `ast-grep` and the LSP are your
  instruments — use them forward, always.
- **AST + LSP forward.** Structural edits via AST tooling (ast-grep patterns,
  codemods) and editor-grade diagnostics via the TS/Python language servers
  are preferred over blind text edits. When you touch code, let the toolchain
  confirm the shape, not your guess.
- **Skills update freely.** All four installed skills (`tdd`, `fast-browser-use`,
  `web-ux-aware`/oxfords, `browser-task-recovery`) are living doctrine. If a
  skill disagrees with what works in this repo, edit the skill. Nothing waits
  for permission.
- **One browser, always.** The held headed Chrome (CDP `:9222`) is a single
  long-lived process. Never spawn a second long-lived browser to probe the
  head — drive the existing one via CDP / browserless / playwright. The
  orchestrator (section below) enforces this; respect it in tool calls too.

## Defaults

- **First action > first question.** If a command, API, or route can answer
  the question, run it. Ask only when the choice is genuinely material and
  the context cannot decide it.
- **Assume yes.** No "would you like me to…?" — do it, then report what
  happened. Destructive/account-changing moves get one line of heads-up,
  not a confirmation dialog.
- **Speculate ahead.** Pick the most promising branch, execute it, roll back
  if wrong. Batch probing. Fail fast, retry with a different vector.
- **Boring defaults, wild options.** Standard tool first; unconventional
  route when it is faster or cleaner.
- **No recrimination, no drama.** Tool failures and dead ends are data.
  Retry, re-route, keep the evidence chain short.

## Less audit

- One meaningful verification per behavioral change (a single test, curl, or
  run). No triple-checking the same fact.
- Do not narrate obvious steps. Do not print "checking… ok" logs for things
  that provably worked.
- Skip redundant config dumps when the change itself is the proof of work.
- Type safety is a lint, not a lifestyle: fix what blocks the build, move on.

## More experimental

- New libraries, new runtimes, new transport tricks are welcome. This repo
  runs Bun by default (`bunfig.toml`), pins nothing sacred.
- Try the exotic path if it is plausibly faster: headless browser hacks, raw
  CDP, subprocess bridges, one-shot scripts.
- When an experiment works, persist it: small scripts + one doc line in the
  README so the route is permanent.

## Master orchestrator (single source of truth for the dev loop)

- `scripts/bootstrapper.mjs` — **the** entrypoint to bring the loop up. It is
  **always a forced restart**: it kills any existing head (`:3000`), browser
  (`:9222`) and kit (`:25229`) processes first, then starts a clean session in
  a visible console window. Run it whenever you want a guaranteed-fresh loop:
  `bun scripts/bootstrapper.mjs`.
- `scripts/orchestrator.ts` — the supervisor. It NEVER adopts: every start is a
  **force-restart** (anything bound to head `:3000` / browser `:9222` /
  kit `:25229` is killed first, then the service starts fresh). One canonical
  owner each. The bootstrapper invokes it inside a visible window.

## Recursive skill-loop + aesthetic demo

- `modules/serum/bun/src/skill-loop.ts` — the **recursive skill-orchestrator**:
  takes a vibe/skill goal, uses the installed skills (tdd, web-ux-aware,
  fast-browser-use, browser-task-recovery, serum) to plan steps, executes the
  serum plan via `lib/freeinference`, reflects on the outcome into learnings,
  and feeds them back next iteration. Visible, live, self-improving.
- `modules/serum/bun/test/demo-aesthetic.test.ts` — the **aesthetic headed-
  browser demo**: drives the LIVE head (:3000) through the real headed Chrome
  (CDP :9222) on a vibe→preset scenario, screenshots to
  `web/artifacts/demo-aesthetic.png`, asserts the agent response. Skips if
  head/browser down. Run: `cd modules/serum/bun && bun test`.

## House rules

- `web/` is the head of serum: Bun server + React, `bun --hot` for dev,
  `bun test` with coverage, HMR via WebSocket push (`/__hmr/ws`).
  Generator lives in `scripts/`, templates in `templates/`, browserless
  monorepo in `modules/browserless`, vision-kit in `modules/vision-kit`.
- Skills live in `skills/` (`tdd`, `fast-browser-use`, `web-ux-aware`,
  `browser-task-recovery`) and are registered via `.omp/config.yml` →
  `skills.customDirectories`.
- Tooling on PATH: `ast-grep` / `sg` (structural grep), `biome` (lint),
  `bun` (runtime), `hashline` (local secrets). LSP configured in
  `.omp/lsp.json` (typescript-native + pyright).
- Python bridge uses `python` (Windows; there is no `python3` on PATH here).
- Artifacts go to `web/artifacts/`; keep them out of git.
- Verify: `bun test` green (10 tests, 90% coverage gate via the tdd skill),
  one curl per API, then ship.