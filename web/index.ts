import { type Server, type ServerWebSocket } from "bun";
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { vibe, TYPES } from "./src/vibe";
import { runSkillLoop } from "../modules/serum/bun/src/skill-loop";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const ROOT = resolve(import.meta.dir, "..");
const execFileAsync = promisify(execFile);
const ABLETON_BRIDGE = join(ROOT, "scripts", "ableton-bridge.py");

const SCRIPT = join(ROOT, "scripts", "modular_generate.py");
const SRC = join(ROOT, "web", "src");
const KIT_PLAYWRIGHT = createRequire(join(ROOT, "modules", "vision-kit", "package.json"))("playwright-core");

// ── HMR: WebSocket push on any src change ──────────────────────────────
type Ws = ServerWebSocket<unknown>;
const sockets = new Set<Ws>();
let lastStamp = srcStamp();

function srcStamp(): string {
  return readdirSync(SRC)
    .filter((f) => /\.(tsx?|html)$/.test(f))
    .map((f) => `${f}:${statSync(join(SRC, f)).mtimeMs}`)
    .join("|");
}
function changed(): string | null {
  const now = srcStamp();
  if (now === lastStamp) return null;
  return lastStamp = now, now;
}

/* Poll the src dir; broadcast a `reload` frame to every connected page.
 * On the client, we full-reload for a hard guarantee — but the server
 * advertises the changed stamp so a Fast-Refresh module could diff later. */
const watcher = setInterval(() => {
  const changedStamp = changed();
  if (changedStamp) {
    for (const ws of sockets) ws.send(JSON.stringify({ type: "reload", stamp: changedStamp }));
  }
}, 250);

export function artifactDir(): string {
  const dir = join(ROOT, "web", "artifacts");
  mkdirSync(dir, { recursive: true });
  return dir;
}

function safeName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9 _-]/g, "").trim().slice(0, 80) || "preset";
}

let htmlCache: { stamp: string; body: string } | null = null;
function htmlResponse(): Response {
  const stamp = srcStamp();
  if (!htmlCache || htmlCache.stamp !== stamp) {
    htmlCache = { stamp, body: readFileSync(join(SRC, "index.html"), "utf8") };
  }
  return new Response(htmlCache.body, { headers: { "content-type": "text/html" } });
}

let clientCache: { stamp: string; code: string } | null = null;
async function clientResponse(): Promise<Response> {
  const stamp = srcStamp();
  if (!clientCache || clientCache.stamp !== stamp) {
    const out = await Bun.build({
      entrypoints: [join(SRC, "client.tsx")],
      format: "esm",
      target: "browser",
      minify: false,
      // fingerprint modules so WebSocket HMR can diff the graph later
      naming: "client.[hash].js",
      outdir: join(ROOT, "web", ".build"),
    });
    const code = await out.outputs[0].text();
    // inline the client bundle into a data URL so a Fast-Refresh can re-import it
    clientCache = { stamp, code };
  }
  return new Response(clientCache.code, { headers: { "content-type": "text/javascript" } });
}

async function generate(req: Request): Promise<Response> {
  try {
    const body = (await req.json()) as { type?: string; name?: string; seed?: string };
    const type = body.type as string;
    if (!TYPES.includes(type)) return Response.json({ ok: false, error: `unknown type ${type}` }, { status: 400 });
    const name = safeName(body.name ?? "");
    await generatePreset(type, name, body.seed);
    const filename = name + ".SerumPreset";
    return Response.json({ ok: true, file: "/api/presets/" + encodeURIComponent(filename), name: filename });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

async function generatePreset(type: string, name: string, seed?: string): Promise<string> {
  const dir = artifactDir();
  const args = ["python", SCRIPT, "--type", type, "--name", name, "--out", dir];
  if (seed) args.push("--seed", seed);
  const proc = Bun.spawn(args, { stdout: "pipe", stderr: "pipe" });
  const [out, err] = [await new Response(proc.stdout).text(), await new Response(proc.stderr).text()];
  const code = await proc.exited;
  if (code !== 0) throw new Error(err.trim() || out.trim() || `generator exited ${code}`);
  const newest = readdirSync(dir)
    .filter((f) => extname(f) === ".SerumPreset")
    .map((f) => join(dir, f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  if (!newest) throw new Error("generator reported success but wrote no preset");
  return newest;
}

function download(req: Request, name: string): Response {
  const file = join(artifactDir(), name);
  if (!existsSync(file)) return new Response("not found", { status: 404 });
  return new Response(readFileSync(file), {
    headers: {
      "content-type": "application/octet-stream",
      "content-disposition": `attachment; filename="${name}"`,
    },
  });
}

export function makeServer(port = 3000): Server {
  return Bun.serve<unknown>({
    port,
    // WebSocket hot-reload channel
    websocket: {
      open(ws) {
        sockets.add(ws as Ws);
      },
      message() {},
      close(ws) {
        sockets.delete(ws as Ws);
      },
    },
    async fetch(req, server) {
      const url = new URL(req.url);
      if (url.pathname === "/" || url.pathname === "/index.html") return htmlResponse();
      if (url.pathname === "/src/client.tsx") return clientResponse();

      // WebSocket upgrade for HMR
      if (url.pathname === "/__hmr/ws") {
        if (server.upgrade(req)) return undefined;
        return new Response("upgrade failed", { status: 400 });
      }
      if (url.pathname === "/__hmr") return new Response(srcStamp());

      if (url.pathname === "/api/generate" && req.method === "POST") return generate(req);
      if (url.pathname === "/api/vibe" && req.method === "POST") return vibePreset(req);
      if (url.pathname === "/api/kit/snapshot" && req.method === "GET") return kitSnapshot();
      if (url.pathname === "/api/ableton/test" && req.method === "GET") return abletonTest();
      if (url.pathname === "/api/skill-loop" && req.method === "POST") return skillLoopRun(req);
      if (url.pathname === "/api/ableton/load" && req.method === "POST") return abletonLoad(req);
      const preset = url.pathname.match(/^\/api\/presets\/([^/]+)$/);
      if (preset && req.method === "GET") return download(req, decodeURIComponent(preset[1]));
      return new Response("not found", { status: 404 });
    },
  });
}

async function vibePreset(req: Request): Promise<Response> {
  try {
    const body = (await req.json()) as { text?: string };
    const text = (body.text ?? "").trim();
    if (!text) return Response.json({ ok: false, error: "tell me a vibe first" }, { status: 400 });
    const v = vibe(text);
    await generatePreset(v.type, v.name, v.seed);
    const filename = v.name + ".SerumPreset";
    return Response.json({ ok: true, type: v.type, name: filename, line: v.line, file: "/api/presets/" + encodeURIComponent(filename) });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

async function kitSnapshot(): Promise<Response> {
  try {
    const browser = await KIT_PLAYWRIGHT.chromium.connectOverCDP("http://127.0.0.1:9222");
    try {
      const page =
        browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes("localhost:3000")) ??
        browser.contexts().flatMap((c) => c.pages())[0];
      if (!page) return Response.json({ ok: false, error: "no page in the held browser" }, { status: 502 });
      const png = await page.screenshot({ fullPage: true });
      return new Response(png, { headers: { "content-type": "image/png" } });
    } finally {
      await browser.close().catch(() => {});
    }
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 502 });
  }
}

async function abletonTest(): Promise<Response> {
  try {
    const { stdout } = await execFileAsync("python", [ABLETON_BRIDGE, "test"], { timeout: 15000 });
    const ok = stdout.includes("OK");
    return Response.json({ ok, detail: stdout.trim() }, { status: ok ? 200 : 502 });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 502 });
  }
}

async function abletonLoad(req: Request): Promise<Response> {
  try {
    const body = (await req.json()) as { preset?: string };
    const preset = body.preset ?? "";
    if (!preset) return Response.json({ ok: false, error: "preset path required" }, { status: 400 });
    const p = join(artifactDir(), preset);
    if (!existsSync(p)) return Response.json({ ok: false, error: `no preset ${p}` }, { status: 404 });
    const { stdout } = await execFileAsync("python", [ABLETON_BRIDGE, "load", "--preset", p], { timeout: 15000 });
    return Response.json({ ok: true, detail: stdout.trim() });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 502 });
  }
}

async function skillLoopRun(req: Request): Promise<Response> {
  try {
    const body = (await req.json()) as { goal?: string };
    const goal = (body.goal ?? "").trim();
    if (!goal) return Response.json({ ok: false, error: "goal required" }, { status: 400 });
    const state = await runSkillLoop(goal, { maxIterations: 3 });
    return Response.json({
      ok: true,
      goal,
      plan: state.plan,
      chosen: state.chosen,
      fileName: state.fileName,
      learnings: state.learnings,
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

if (import.meta.main) {
  const server = makeServer();
  console.log(`The Auditioner listening on http://localhost:${server.port} (hot reload on)`);
}