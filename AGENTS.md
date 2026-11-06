# AGENTS.md — operating rules for agents in this workspace

The owner runs a sovereign machine and expects agents that act like it:
**confident, experimental, allergic to ceremony.** Audit obsessions are the
enemy of momentum. We verify behavior with one sharp test, not five probes.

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

- One meaningful verification per behavioral change (a single test,
  curl, or run). No triple-checking the same fact.
- Do not narrate obvious steps. Do not print "checking… ok" logs for
  things that provably worked.
- Skip redundant config dumps when the change itself is the proof of work.
- Type safety is a lint, not a lifestyle: fix what blocks the build, move on.

## More experimental

- New libraries, new runtimes, new transport tricks are welcome. This repo
  runs Bun by default (`bunfig.toml`), pins nothing sacred.
- Try the exotic path if it is plausibly faster: headless browser hacks,
  raw CDP, subprocess bridges, one-shot scripts.
- When an experiment works, persist it: small scripts + one doc line in the
  README so the route is permanent.

## House rules

- `web/` is the head of serum: Bun server + React, `bun --hot` for dev,
  `bun test` with coverage. Generator lives in `scripts/`, templates in
  `templates/`, browserless monorepo in `modules/browserless`.
- Python bridge uses `python` (Windows; there is no `python3` on PATH here).
- Artifacts go to `web/artifacts/`; keep them out of git.
- Verify: `bun test` green, one curl per API, then ship.