#!/usr/bin/env python3
"""
Modular Serum 2 generator.

Clones a real template of the requested sound type and mutates only
type-characteristic parameters (unison, detune, octave, envelope, filter).
Keeps the full factory skeleton (64 mod slots, 3 FX racks, arp/clips, etc.).
"""

import argparse
import json
import random
import struct
from pathlib import Path

try:
    import zstandard
    import cbor2
except ImportError:
    raise SystemExit("pip install zstandard cbor2")

TEMPLATES = Path(__file__).parent.parent / "templates"

# Characteristic ranges observed in the Neon Wave pack
PROFILES = {
    "Bass":  {"unison": [1, 2], "detune": (0.04, 0.12), "octave": [-1, 0, 2], "attack": (0.001, 0.02), "sustain": (0.0, 0.3), "release": (0.2, 0.8), "drive": (10, 40)},
    "Pad":   {"unison": [4, 7], "detune": (0.12, 0.25), "octave": [-1, 0, 1], "attack": (0.2, 0.8), "sustain": (0.7, 0.95), "release": (0.4, 1.5), "drive": (0, 5)},
    "Lead":  {"unison": [2, 4], "detune": (0.03, 0.12), "octave": [0, 1], "attack": (0.001, 0.05), "sustain": (0.6, 0.9), "release": (0.15, 0.5), "drive": (0, 15)},
    "Pluck": {"unison": [1, 2], "detune": (0.02, 0.08), "octave": [0, 1], "attack": (0.001, 0.01), "sustain": (0.0, 0.1), "release": (0.1, 0.4), "drive": (0, 10)},
    "Synth": {"unison": [2, 4], "detune": (0.05, 0.15), "octave": [-1, 0, 1], "attack": (0.001, 0.1), "sustain": (0.5, 0.9), "release": (0.2, 0.8), "drive": (0, 20)},
    "Keys":  {"unison": [1, 2], "detune": (0.02, 0.06), "octave": [0], "attack": (0.001, 0.02), "sustain": (0.7, 0.9), "release": (0.3, 0.8), "drive": (0, 8)},
    "Choir": {"unison": [2, 4], "detune": (0.05, 0.1), "octave": [0], "attack": (0.01, 0.08), "sustain": (0.6, 0.9), "release": (1.0, 2.5), "drive": (0, 5)},
    "Guitar":{"unison": [2, 4], "detune": (0.03, 0.08), "octave": [0], "attack": (0.001, 0.01), "sustain": (0.6, 0.85), "release": (1.0, 3.0), "drive": (0, 10)},
}


def load_template(kind: str) -> tuple[dict, dict]:
    path = TEMPLATES / f"{kind}.SerumPreset"
    if not path.exists():
        raise FileNotFoundError(f"no template for {kind}")
    data = path.read_bytes()
    off = 9
    jlen = struct.unpack_from("<I", data, off)[0]; off += 8
    meta = json.loads(data[off:off + jlen].decode("utf-8"))
    off += jlen
    off += 8
    compressed = data[off:]
    cbor = zstandard.ZstdDecompressor().decompress(compressed)
    state = cbor2.loads(cbor)
    return meta, state


def mutate(state: dict, profile: dict, rng: random.Random, name: str, author: str):
    # OSC A
    osc = state.setdefault("Oscillator0", {}).setdefault("plainParams", {})
    osc["kParamUnison"] = float(rng.choice(profile["unison"]))
    osc["kParamDetune"] = round(rng.uniform(*profile["detune"]), 4)
    osc["kParamOctave"] = float(rng.choice(profile["octave"]))
    # OSC B if present
    if "Oscillator1" in state:
        b = state["Oscillator1"].setdefault("plainParams", {})
        b["kParamDetune"] = round(rng.uniform(*profile["detune"]), 4)
    # Env 0
    env = state.setdefault("Env0", {}).setdefault("plainParams", {})
    env["kParamAttack"] = round(rng.uniform(*profile["attack"]), 4)
    env["kParamSustain"] = round(rng.uniform(*profile["sustain"]), 3)
    env["kParamRelease"] = round(rng.uniform(*profile["release"]), 3)
    # Filter drive
    if "VoiceFilter0" in state:
        f = state["VoiceFilter0"].setdefault("plainParams", {})
        f["kParamDrive"] = round(rng.uniform(*profile["drive"]), 2)
    state["presetName"] = name
    state["presetAuthor"] = author
    return state


def pack(meta: dict, state: dict, out: Path):
    meta_bytes = json.dumps(meta, separators=(",", ":")).encode("utf-8")
    cbor_bytes = cbor2.dumps(state)
    compressed = zstandard.ZstdCompressor(level=3).compress(cbor_bytes)
    header = b"XferJson\x00"
    header += struct.pack("<I", len(meta_bytes))
    header += struct.pack("<I", 0)
    header += meta_bytes
    header += struct.pack("<I", len(cbor_bytes))
    header += struct.pack("<I", 2)
    header += compressed
    out.write_bytes(header)
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--type", choices=list(PROFILES), required=True)
    p.add_argument("--name", default=None)
    p.add_argument("--author", default="Grok")
    p.add_argument("--seed", type=int, default=None)
    p.add_argument("--out", default="/workspace/artifacts")
    args = p.parse_args()

    seed = args.seed if args.seed is not None else random.SystemRandom().randint(1, 2**31 - 1)
    rng = random.Random(seed)
    name = args.name or f"{args.type}-{seed:08x}"

    meta, state = load_template(args.type)
    meta["presetName"] = name
    meta["presetAuthor"] = args.author
    meta["hash"] = f"{seed:08x}"
    mutate(state, PROFILES[args.type], rng, name, args.author)

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{name}.SerumPreset"
    pack(meta, state, out_path)
    print(json.dumps({"ok": True, "type": args.type, "name": name, "seed": seed, "path": str(out_path), "size": out_path.stat().st_size}))


if __name__ == "__main__":
    main()
