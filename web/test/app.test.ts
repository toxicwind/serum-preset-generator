import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { type Server } from "bun";
import { rmSync } from "node:fs";
import { makeServer, artifactDir } from "../index";

let server: Server;
const base = "http://localhost:3999";

beforeAll(() => {
  server = makeServer(3999);
});

afterAll(() => {
  server.stop(true);
  rmSync(artifactDir(), { recursive: true, force: true });
});

describe("serum head", () => {
  test("serves the UI at /", async () => {
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Serum Head");
  });

  test("rejects unknown preset types", async () => {
    const res = await fetch(`${base}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "Theremin", name: "x" }),
    });
    expect(res.status).toBe(400);
  });

  test("generates a real preset end-to-end", async () => {
    const res = await fetch(`${base}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "Bass", name: "Test Bite", seed: "42" }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; file: string; name: string };
    expect(body.ok).toBe(true);
    expect(body.name).toBe("Test Bite.SerumPreset");

    const dl = await fetch(`${base}${body.file}`);
    expect(dl.status).toBe(200);
    const bytes = new Uint8Array(await dl.arrayBuffer());
    expect(bytes.length).toBeGreaterThan(100); // real preset body, not an error page
  });

  test("404s missing presets", async () => {
    const res = await fetch(`${base}/api/presets/nope.SerumPreset`);
    expect(res.status).toBe(404);
  });
});