import { useEffect, useRef, useState } from "react";
import { TYPES } from "./vibe";

type SoundType = (typeof TYPES)[number];

type Msg =
  | { role: "user"; text: string }
  | { role: "agent"; type: SoundType; name: string; line: string; file: string };

/* decorative waveform line, purely aesthetic */
function Wave() {
  return (
    <svg className="wave" viewBox="0 0 680 52" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="wv" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff8c42" />
          <stop offset="1" stopColor="#8a5cff" />
        </linearGradient>
      </defs>
      {Array.from({ length: 16 }, (_, i) => {
        const h = 10 + ((i * 37) % 34);
        return <rect key={i} x={8 + i * 41} y={26 - h / 2} width={12} height={h} rx={4} fill="url(#wv)" opacity={0.55 + 0.45 * ((i % 3) / 2)} />;
      })}
    </svg>
  );
}

function Chip({ type }: { type: SoundType }) {
  return <span className="chip">{type}</span>;
}

export function App() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "agent", type: "Pad", name: "", line: "What vibe are you chasing? Dark reese, slow pad, bright lead, plucky arp…", file: "" },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<SoundType>("Bass");
  const [name, setName] = useState("");
  const [seed, setSeed] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  async function sendVibe(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/vibe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const body = (await res.json()) as { ok: boolean; type?: SoundType; name?: string; line?: string; file?: string; error?: string };
      if (!body.ok || !body.type || !body.name || !body.line || !body.file) {
        setMsgs((m) => [...m, { role: "agent", type: "Synth", name: "", line: `✗ ${body.error ?? "generation failed"}`, file: "" }]);
      } else {
        setMsgs((m) => [...m, { role: "agent", type: body.type, name: body.name, line: body.line, file: body.file }]);
      }
    } catch (err) {
      setMsgs((m) => [...m, { role: "agent", type: "Synth", name: "", line: `✗ ${String(err)}`, file: "" }]);
    } finally {
      setBusy(false);
    }
  }

  async function sendDial(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, name: name || `${type} ${Date.now() % 10000}`, seed: seed || undefined }),
      });
      const body = (await res.json()) as { ok: boolean; type?: SoundType; name?: string; file?: string; error?: string };
      if (!body.ok || !body.name || !body.file) throw new Error(body.error ?? "generation failed");
      setMsgs((m) => [...m, { role: "agent", type, name: body.name, line: `${type} dialed in — here it is.`, file: body.file }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: "agent", type: "Synth", name: "", line: `✗ ${String(err)}`, file: "" }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stage">
      <div className="panel">
        <div className="brand">
          <div className="logo">SH</div>
          <h1>Serum Head</h1>
        </div>
        <Wave />
        <div className="chat">
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="bubble user">
                {m.text}
              </div>
            ) : (
              <div key={i} className="bubble agent">
                {m.line}
                {m.file && (
                  <div className="preset-row">
                    <Chip type={m.type} />
                    <span className="preset-name">{m.name}</span>
                    <a href={m.file} download="preset.SerumPreset">
                      download
                    </a>
                  </div>
                )}
              </div>
            )
          )}
          {busy && <div className="bubble agent typing">…</div>}
          <div ref={endRef} />
        </div>
        <form onSubmit={sendVibe} className="vibe-bar">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="dark reese · slow pad · bright lead …"
            autoFocus
          />
          <button className="go" type="submit" disabled={busy}>
            vibe it
          </button>
        </form>
        <details className="dial">
          <summary>or dial it in manually</summary>
          <form onSubmit={sendDial} className="dial-form">
            <label>
              Voice
              <select value={type} onChange={(e) => setType(e.target.value as SoundType)}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="preset name" />
            </label>
            <label>
              Seed
              <input value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="optional" />
            </label>
            <button className="go" type="submit" disabled={busy}>
              generate
            </button>
          </form>
        </details>
        <p className="hint">browserless monorepo · bun · hot reload — the watched window updates live</p>
      </div>
    </div>
  );
}