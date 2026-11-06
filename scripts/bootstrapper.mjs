#!/usr/bin/env bun
/**
 * serum-bootstrapper — start the ENTIRE dev loop ALWAYS from a clean slate,
 * with the browser and terminal VISIBLE to the user.
 *
 * What it does:
 *   0. FORCE-RESTART: kills any existing head(:3000)/browser(:9222)/kit(:25229)
 *      bound processes, so a stale session can never linger.
 *   1. launches the orchestrator (which starts head + kit + browser)
 *      inside a NEW, visible console window.
 *   2. waits for all services to answer.
 *   3. prints a status board.
 *
 * This is the "start new session" entrypoint. It NEVER adopts — always a fresh
 * restart. Run it to get a guaranteed-clean dev loop.
 *
 * Usage:
 *   bun scripts/bootstrapper.mjs
 *   bun scripts/bootstrapper.mjs --no-browser --no-kit
 */
import { resolve, join } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = resolve(import.meta.dir, "..");
const args = new Set(process.argv.slice(2));

const flags = [
  args.has("--no-browser") ? "--no-browser" : "",
  args.has("--no-kit") ? "--no-kit" : "",
  args.has("--head-only") ? "--head-only" : "",
].filter(Boolean).join(" ");

/** A service is up when its port answers an HTTP request. */
async function up(port, path = "/") {
  try {
    const r = await fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(900) });
    return r.ok || r.status < 500;
  } catch {
    return false;
  }
}

async function waitUp(port, path, label, tries = 30) {
  for (let i = 0; i < tries; i++) {
    if (await up(port, path)) { console.log(`  ✓ ${label} up on :${port}`); return true; }
    await sleep(500);
  }
  console.log(`  ✗ ${label} never came up on :${port}`);
  return false;
}

// ── 0. FORCE-RESTART — kill anything already bound to our ports ────────
// The bootstrapper ALWAYS restarts, never adopts. Stop existing head/browser/
// kit so we start from a guaranteed-clean session.
import { execSync } from "node:child_process";

const KILL_PORTS = args.has("--no-kit") ? [3000, 9222] : [3000, 9222, 25229];
function forceKill() {
  for (const port of KILL_PORTS) {
    try {
      // find owner PIDs for the port and kill them + children
      execSync(
        `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"`,
        { stdio: "ignore" }
      );
    } catch {
      /* nothing on port — fine */
    }
  }
}
forceKill();
await sleep(1500); // let sockets + handle flush
console.log("[bootstrapper] force-restarted — stale head/browser/kit killed");

// ── 1. Launch the orchestrator in a VISIBLE, independent console window ──
// `cmd /c start "" cmd /k` gives the orchestrator its own real terminal the
// user can see and keep, and the orchestrator stays live (does not exit).
const { statSync } = await import("node:fs");
const cmd = `bun ${join("scripts", "orchestrator.ts")} ${flags}`;
console.log("[bootstrapper] bringing up the serum dev loop …");

const launchVisible = () =>
  spawn("cmd", ["/c", "start", "", "cmd", "/k", cmd], {
    cwd: ROOT, detached: true, stdio: "ignore", windowsHide: false,
  });

let shell;
try {
  const wtReal = "/c/Users/beebe/AppData/Local/Microsoft/WindowsApps/wt.exe";
  // wt shim needs a running parent; try Windows Terminal first, fall back to
  // a plain detachable cmd window that always works headlessly.
  if (statSync(wtReal).size > 0) {
    shell = spawn(wtReal, ["new-tab", "--title", "Serum Loop"], {
      cwd: ROOT, detached: true, stdio: "ignore", windowsHide: false,
    });
    console.log("  opened Windows Terminal tab (orchestrator coming up in it)");
    await sleep(1500);
    spawn("cmd", ["/c", cmd], { cwd: ROOT, detached: true, stdio: "ignore", windowsHide: false });
  } else {
    throw new Error("wt is the 0-byte shim");
  }
} catch {
  shell = launchVisible();
  console.log("  opened a detached console window running the orchestrator (live log)");
}
shell?.unref?.();

// ── 2. Wait for the services ───────────────────────────────────────────
const wantKit = !args.has("--no-kit");
await waitUp(3000, "/", "head");
await waitUp(9222, "/json/version", "browser (CDP)");
if (wantKit) await waitUp(25229, "/health", "kit MCP");

console.log("\n[bootstrapper] status board:");
console.log("  head    → http://localhost:3000/   (Bun + hot reload, WebSocket HMR)");
console.log("  browser → CDP ws://127.0.0.1:9222  (held headed Chrome, screen-framed)");
if (wantKit) console.log("  kit     → http://127.0.0.1:25229/mcp  (vision-kit, 5 tools)");
console.log("  shell   → bash (git-bash), default");
console.log("\nWatch the browser window and the Serum loop terminal. Edits hot-swap live.");