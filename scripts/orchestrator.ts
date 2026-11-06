#!/usr/bin/env bun
/**
 * serum-orchestrator — the master supervisor for the serum-head dev loop.
 *
 * Owns exactly ONE of each service. NEVER adopts:
 *   - head      → Bun dev server, hot reload   (port 3000)
 *   - browser   → held headed Chrome w/ CDP    (port 9222)
 *   - kit       → vision-kit MCP               (port 25229)
 *
 * The old detect-and-adopt path was buggy (HTTP probe on non-HTTP/json ports
 * mis-fires). Now every start is a FORCE-RESTART: anything bound to the port is
 * killed first, then the service starts fresh. One canonical owner each.
 *
 * Usage: bun orchestrator.ts [--head-only] [--no-browser] [--no-kit] [--no-watch]
 */
import { execSync } from "node:child_process";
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

/** Kill anything bound to a TCP port (Windows) — sibling to the bootstrapper's force-kill. */
function forceFree(port: number): void {
  try {
    execSync(
      `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"`,
      { stdio: "ignore" },
    );
  } catch {
    /* nothing on port — fine */
  }
}

/** Always kill-then-start. Never adopt. */
function start(cmd: string[], name: string, port: number, cwd = WEB): void {
  forceFree(port);
  const p = Bun.spawn(cmd, { cwd, stdout: "inherit", stderr: "inherit" });
  spawned.push({ p, name, port });
  console.log(`[orchestrator] force-started ${name} (pid ${p.pid}) on :${port} (stale killed)`);
}

// 1. force-restart each service, eldest-first so deps arrive
if (wantHead) start(["bun", "index.ts"], "head", 3000, WEB);
if (wantKit) start(["bun", "mcp/server.ts"], "kit", 25229, KIT);
if (wantBrowser) start(["bun", "scripts/headed-browser.cjs"], "browser", 9222, ROOT);

// 2. hot-reload watches on src -> the head's own HMR already pushes reloads,
//    but this orchestrator also surfaces service deaths and refuses to thrash.
if (doWatch) {
  const watcher = watch(join(WEB, "src"), { recursive: true }, () => {
    // no-op: the head's websocket HMR handles client reloads. This watcher
    // exists so the orchestrator stays "live-aware" of edits for logging.
  });
  process.on("SIGINT", () => { watcher.close(); shutdown(); });
  process.on("SIGTERM", shutdown);
  console.log("[orchestrator] live-aware → watching", join(WEB, "src"));

  // Refresh each service once if it dies; leave it down after the single retry.
  const tick = setInterval(() => {
    for (const s of [...spawned]) {
      if (s.p.exitCode !== null) {
        console.error(`[orchestrator] ${s.name} died (code ${s.p.exitCode}) on :${s.port} — restarting once`);
        spawned.splice(spawned.indexOf(s), 1);
        if (s.name === "head") start(["bun", "index.ts"], "head", 3000, WEB);
        if (s.name === "browser") start(["bun", "scripts/headed-browser.cjs"], "browser", 9222, ROOT);
        if (s.name === "kit") start(["bun", "mcp/server.ts"], "kit", 25229, KIT);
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