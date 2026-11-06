// Vibe → preset brain: maps a plain-language request to a sound type,
// a name, a canned description and a deterministic seed. Pure + testable.

export const TYPES = ["Bass", "Pad", "Lead", "Pluck", "Synth", "Keys", "Choir", "Guitar"] as const;
export type SoundType = (typeof TYPES)[number];

const BANKS: Record<SoundType, string[]> = {
  Bass: ["dark", "reese", "growl", "sub", "bass", "low", "dubstep", "heavy", "dirt", "rumble", "drop"],
  Pad: ["pad", "atmos", "ambient", "lush", "slow", "drone", "dream", "float", "warm", "textur", "wash"],
  Lead: ["lead", "bright", "soaring", "melody", "saw", "shine", "pierc", "vocal lead", "tune"],
  Pluck: ["pluck", "arp", "ping", "staccato", "snappy", "flick", "tick", "plucky"],
  Synth: ["synth", "retro", "chiptune", "eighties", "80s", "video game", "wobble", "bubbly"],
  Keys: ["keys", "piano", "rhodes", "ep", "electric piano", "organ", "wurl", "tines"],
  Choir: ["choir", "vocal", "ahh", "ooh", "human", "choral", "angelic", "breathy"],
  Guitar: ["guitar", "strum", "acoustic", "plucked", "electric guitar"],
};

const LINES: Record<SoundType, (n: string) => string> = {
  Bass: (n) => `${n} — thick, low-end bass with heavy detune.`,
  Pad: (n) => `${n} — slow, wide pad with a long release for atmosphere.`,
  Lead: (n) => `${n} — bright, cutting lead that sits on top of the mix.`,
  Pluck: (n) => `${n} — tight pluck, fast attack, snappy decay.`,
  Synth: (n) => `${n} — versatile synth with movement and character.`,
  Keys: (n) => `${n} — warm keys with a soft, playable feel.`,
  Choir: (n) => `${n} — layered human-style voices, airy and wide.`,
  Guitar: (n) => `${n} — plucked strings with body and natural pick attack.`,
};

const ORDER: SoundType[] = ["Bass", "Lead", "Pad", "Pluck", "Choir", "Guitar", "Keys", "Synth"];

const STOP: Record<string, true> = {
  a: true, an: true, the: true, and: true, i: true, want: true, make: true, me: true,
  some: true, really: true, very: true, like: true, bit: true, of: true, with: true,
  for: true, sound: true, preset: true, please: true, just: true, need: true,
};

export type Vibe = {
  type: SoundType;
  name: string;
  line: string;
  seed: string;
};

export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return String(h);
}

function titleName(text: string): string {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP[w] && w.length > 1);
  const keep = words.slice(0, 3);
  if (keep.length === 0) return "";
  return keep
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function vibe(text: string): Vibe {
  const clean = text.toLowerCase();
  let best: SoundType = "Synth";
  let bestScore = 0;
  for (const t of ORDER) {
    const score = BANKS[t].reduce((n, k) => n + (clean.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      best = t;
      bestScore = score;
    }
  }
  const name = titleName(text) || `${best} ${hashText(clean).slice(0, 4)}`;
  const seed = hashText(clean);
  return { type: best, name, line: LINES[best](name), seed };
}