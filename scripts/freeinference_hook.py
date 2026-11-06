#!/usr/bin/env python3
"""
FreeInference.org hookup for the vibe-to-pack prompt chain.

Uses the OpenAI-compatible endpoint documented at:
  https://doc.freeinference.org/quickstart
  https://doc.freeinference.org/api_headers
  https://doc.freeinference.org/models

Env:
  FREEINFERENCE_API_KEY   required
  FREEINFERENCE_MODEL     optional, default glm-5.3-flash
  FREEINFERENCE_BASE      optional, default https://freeinference.org/v1
"""

import json
import os
import sys
import urllib.request
import urllib.error

BASE = os.environ.get("FREEINFERENCE_BASE", "https://freeinference.org/v1")
MODEL = os.environ.get("FREEINFERENCE_MODEL", "glm-5.3-flash")
KEY = os.environ.get("FREEINFERENCE_API_KEY", "")


def chat(messages, max_tokens=1024, temperature=0.7):
    if not KEY:
        raise SystemExit("FREEINFERENCE_API_KEY is not set")
    body = json.dumps({
        "model": MODEL,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE}/chat/completions",
        data=body,
        headers={
            "Authorization": f"Bearer {KEY}",
            "Content-Type": "application/json",
            "X-Reasoning-Passthrough": "false",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code}: {e.read().decode('utf-8', errors='replace')}")
    return data["choices"][0]["message"]["content"]


def vibe_to_profile(vibe: str) -> dict:
    prompt = f"""You are a sound-design systems writer. Given a vibe description, emit a JSON profile that a Serum 2 preset generator can use.

Vibe: {vibe}

Rules:
- lexicon: 8-15 short tokens (snake_case ok) that could appear in preset names. No generic words like "bass" or "lead".
- type_profiles: for each of Bass, Pad, Lead, Pluck, Synth, Keys, Choir, Guitar, give numeric ranges.
  Fields: unison (list of ints), detune (min,max float 0-1), octave (list of ints -2..2), attack (min,max seconds), sustain (min,max 0-1), release (min,max seconds), drive (min,max).
- Keep ranges plausible for the vibe. Do not copy the Neon Wave defaults unless the vibe is explicitly 80s synthwave.
- Output only valid JSON. No commentary."""
    raw = chat([{"role": "user", "content": prompt}], max_tokens=1500)
    # strip fences if present
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1] if "\n" in raw else raw
        raw = raw.rsplit("```", 1)[0]
    return json.loads(raw)


def name_presets(vibe: str, lexicon: list, typ: str, count: int = 4) -> list:
    prompt = f"""You are naming presets for a Serum 2 pack.

Vibe: {vibe}
Lexicon: {json.dumps(lexicon)}
Type: {typ}
Count: {count}

Rules:
- Emit {count} names.
- Each name must use at least one lexicon token.
- Format: {typ}_{{token}}_{{optional_second_token}}
- No numbers, no "init", no generic descriptors.
- Output a JSON array of strings only."""
    raw = chat([{"role": "user", "content": prompt}], max_tokens=400)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1] if "\n" in raw else raw
        raw = raw.rsplit("```", 1)[0]
    return json.loads(raw)


def main():
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("--vibe", required=True)
    p.add_argument("--out", default="/workspace/artifacts")
    p.add_argument("--count", type=int, default=2, help="names per type")
    args = p.parse_args()

    print(f"model={MODEL} base={BASE}", file=sys.stderr)
    profile = vibe_to_profile(args.vibe)
    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)
    profile_path = os.path.join(out_dir, "vibe_profile.json")
    with open(profile_path, "w") as f:
        json.dump(profile, f, indent=2)
    print(json.dumps({"ok": True, "profile": profile_path, "lexicon": profile.get("lexicon", [])}))

    # optional: generate names for each type
    names = {}
    for typ in profile.get("type_profiles", {}):
        names[typ] = name_presets(args.vibe, profile.get("lexicon", []), typ, args.count)
    names_path = os.path.join(out_dir, "vibe_names.json")
    with open(names_path, "w") as f:
        json.dump(names, f, indent=2)
    print(json.dumps({"ok": True, "names": names_path}))


if __name__ == "__main__":
    main()
