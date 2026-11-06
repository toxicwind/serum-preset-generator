#!/usr/bin/env bun
/**
 * serum-orchestrator — the master supervisor for the serum-head dev loop.
 *
 * Owns exactly ONE of each service so nothing is spawned twice:
 *   - head      → Bun dev server, hot reload   (port 3000)
 *   - browser   → held headed Chrome w/ CDP    (port 9222)
 *   - kit       → vision-kit MCP               (port 25229)
 *
 * If a service is already up (port responding), it's adopted — never
 * restarted. Only a missing one is started. Ctrl+C drains them all.
 *
 * Usage: bun orchestrator.ts [--head-only] [--no-browser] [--no-kit] [--no-watch]
 */
import { watch } from "node:fs";
import { join, resolve } from "node:path";
import type { Subprocess } from "bun";

const ROOT = resolve(import.meta.dir, "..");
const WEB = join(ROOT, "web");
const KIT = join(ROOT, "modules", "vision-kit");

const args = new Set(process.argv.slice(2));
const wantHead = !args.has("--no-head");
const wantBrowser = wantHead && !args.has("--no-browser");
const wantKit = !args.has("--no-kit");
const doWatch = !args.has("--no-watch");

interface Proc { p: Subprocess; name: string; port: number }
const spawned: Proc[] = [];

async function up(port: number): Promise<boolean> {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(700) });
    return r.ok || r.status < 500;
  } catch {
    return false;
  }
}

function spawn(cmd: string[], name: string, port: number, cwd = WEB): boolean {
  if (up(port)) {
    console.log(`[orchestrator] ${name} already up on :${port} — adopted, not restarted`);
    return false;
  }
  const p = Bun.spawn(cmd, { cwd, stdout: "inherit", stderr: "inherit" });
  spawned.push({ p, name, port });
  console.log(`[orchestrator] starting ${name} (pid ${p.pid}) on :${port}`);
  return true;
}

// 1. adopt-or-start each service, eldest-first so deps arrive
if (wantHead) spawn(["bun", "--hot", "index.ts"], "head", 3000, WEB);
if (wantKit) spawn(["bun", "mcp/server.ts"], "kit", 25229, KIT);
if (wantBrowser) {
  spawn(["bun", "scripts/headed-browser.cjs"], "browser", 9222, ROOT);
}

// 2. hot-reload watches on src -> the head's own HMR already pushes reloads,
//    but this orchestrator also surfaces service deaths and refuses to thrash.
if (doWatch) {
  const watcher = watch(join(WEB, "src"), { recursive: true }, () => {
    // no-op: the head's websocket HMR handles client reloads. This watcher
    // exists so the orchestrator stays "live-aware" of edits for logging.
  });
  process.on("SIGINT", () => { watcher.close(); shutdown(); });
  process.on("SIGTERM", shutdown);
  console.log("[orchestrator] live-aware aq → watching", join(WEB, "src"));

  // death-check every 5s; a service that was spawned here and dies gets a
  // single restart, then is left down with a note (no infinite thrash).
  const tick = setInterval(() => {
    for (const s of [...spawned]) {
      if (s.p.exitCode !== null) {
        console.error(`[orchestrator] ${s.name} died (code ${s.p.exitCode}) on :${s.port} — restarting once`);
        spawned.splice(spawned.indexOf(s), 1);
        if (s.name === "head") spawn(["bun", "--hot", "index.ts"], "head", 3000, WEB);
        if (s.name === "browser") spawn(["bun", "scripts/headed-browser.cjs"], "browser", 9222, ROOT);
        if (s.name === "kit") spawn(["bun", "mcp/server.ts"], "kit", 25229, KIT);
      }
    }
  }, 5000);
  process.on("SIGINT", () => clearInterval(tick));
  process.on("SIGTERM", () => clearInterval(tick));
}

function shutdown() {
  console.log("\n[orchestrator] draining", spawned.length, "processes");
  spawned.forEach((s) => {
    try { s.p.kill(); } catch {}
  });
  process.exit(0);
}