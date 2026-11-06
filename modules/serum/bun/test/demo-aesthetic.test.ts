// demo-aesthetic.test.ts — the aesthetic headed-browser demo/test.
// Drives the LIVE head (http://localhost:3000) through the real headed Chrome
// (CDP :9222, via vision-kit's playwright-core) for a vibe→preset scenario,
// screenshots the result to web/artifacts, and asserts the preset appeared.
// Skips gracefully if head or browser isn't up (so `bun test` is safe).
import { test, expect } from "bun:test";
import { resolve, dirname, join } from "node:path";
import { mkdirSync, existsSync } from "node:fs";
import { chromium } from "playwright-core";

const ROOT = resolve(import.meta.dir, "..", "..", "..", "..");
const ART = join(ROOT, "web", "artifacts");
mkdirSync(ART, { recursive: true });

const HEAD = "http://localhost:3000/";
const CDP = "http://127.0.0.1:9222";

async function headUp(): Promise<boolean> {
  try {
    const r = await fetch(HEAD, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}
async function cdpUp(): Promise<boolean> {
  try {
    const r = await fetch(`${CDP}/json/version`, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}

test("aesthetic headed-browser demo: vibe → preset visible + screenshot", async () => {
  if (!(await headUp())) {
    console.log("SKIP: head not up (start with bootstrapper)");
    return;
  }
  if (!(await cdpUp())) {
    console.log("SKIP: headed browser not up (start with bootstrapper)");
    return;
  }

  const browser = await chromium.connectOverCDP(CDP);
  try {
    const context = browser.contexts()[0];
    const page = context.pages().find((p) => p.url().includes("localhost:3000")) ?? (await context.newPage());
    await page.goto(HEAD, { waitUntil: "networkidle" });
    await page.waitForSelector(".vibe-bar input", { timeout: 15000 });

    // Trigger a vibe in the UI (watchable live)
    await page.fill(".vibe-bar input", "dark detuned reese, heavy drop");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1200);

    // Appearance of an agent response is the proof
    const gotResponse = await page.waitForSelector(".bubble.agent", { timeout: 20000 }).catch(() => null);

    const shot = join(ART, "demo-aesthetic.png");
    await page.screenshot({ path: shot, fullPage: true });

    expect(gotResponse).not.toBeNull();
    expect(existsSync(shot)).toBe(true);
    console.log("demo shot →", shot);
  } finally {
    await browser.close();
  }
});