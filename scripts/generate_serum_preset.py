#!/usr/bin/env python3
"""
Serum Preset Generator — seeded, on-demand.

Supports:
  serum2  → .SerumPreset (XferJson + zstd + CBOR)
  serum1  → .fxp (clone template + mutate params/names + re-zlib)

Usage:
  python3 generate_serum_preset.py --format serum2 --name "My Bass" --seed 42
  python3 generate_serum_preset.py --format serum1 --name "ARP Clone" --out /workspace/artifacts/
"""

import argparse
import json
import os
import random
import struct
import zlib
from pathlib import Path

try:
    import zstandard
    import cbor2
except ImportError:
    print("Missing deps. Run: pip install zstandard cbor2")
    raise


def make_serum2(name: str, author: str, seed: int, out_path: Path):
    rng = random.Random(seed)

    meta = {
        "fileType": "SerumPreset",
        "presetName": name,
        "presetAuthor": author,
        "presetDescription": f"Seeded generation (seed={seed})",
        "tags": ["Generated", "Seeded"],
        "product": "Serum2",
        "productVersion": "2.0.19",
        "vendor": "Xfer Records",
        "url": "https://xferrecords.com/",
        "version": 7,
        "hash": f"{seed:08x}"
    }
    meta_bytes = json.dumps(meta, separators=(',', ':')).encode('utf-8')

    # Full state tree: OSC, MIX (routing), FX, MATRIX (mod slots)
    # Sparse but touches every major page. Serum fills remaining defaults on load.
    data = {
        # --- OSC page ---
        "Oscillator0": {  # A
            "plainParams": {
                "kParamEnable": 1.0,
                "kParamLevel": round(rng.uniform(0.5, 0.9), 3),
                "kParamPan": round(rng.uniform(-0.3, 0.3), 3),
                "kParamUnison": float(rng.choice([1, 2, 4, 7])),
                "kParamDetune": round(rng.uniform(0.2, 0.7), 3),
                "kParamOctave": -1.0,          # fixed: A (C3) lands in bass register
                "kParamCoarse": 0.0,           # no random semitone offset
                "kParamFine": 0.0,
            }
        },
        "Oscillator1": {  # B
            "plainParams": {
                "kParamEnable": 1.0 if rng.random() > 0.4 else 0.0,
                "kParamLevel": round(rng.uniform(0.2, 0.6), 3),
                "kParamOctave": -1.0,
                "kParamCoarse": 0.0,
                "kParamDetune": round(rng.uniform(0.1, 0.5), 3),
            }
        },
        "Oscillator2": {  # C
            "plainParams": {
                "kParamEnable": 1.0 if rng.random() > 0.6 else 0.0,
                "kParamLevel": round(rng.uniform(0.1, 0.4), 3),
                "kParamOctave": -1.0,
                "kParamCoarse": 0.0,
            }
        },
        "Oscillator3": {  # SUB
            "plainParams": {
                "kParamEnable": 1.0,
                "kParamLevel": round(rng.uniform(0.3, 0.7), 3),
                "kParamOctave": -2.0,   # SUB one octave lower than A
                "kParamCoarse": 0.0,
            }
        },
        "Oscillator4": {  # NOISE
            "plainParams": {
                "kParamEnable": 1.0 if rng.random() > 0.5 else 0.0,
                "kParamLevel": round(rng.uniform(0.0, 0.3), 3),
            }
        },
        # --- MIX page (routing slots) ---
        "RoutingSlot0": {"plainParams": {"kParamSource": 0.0, "kParamDest": 0.0, "kParamLevel": 1.0}},
        "RoutingSlot1": {"plainParams": {"kParamSource": 1.0, "kParamDest": 0.0, "kParamLevel": round(rng.uniform(0.4, 0.9), 3)}},
        "RoutingSlot2": {"plainParams": {"kParamSource": 2.0, "kParamDest": 1.0, "kParamLevel": round(rng.uniform(0.2, 0.7), 3)}},
        "RoutingSlot3": {"plainParams": {"kParamSource": 3.0, "kParamDest": 0.0, "kParamLevel": 0.8}},
        "RoutingSlot4": {"plainParams": {"kParamSource": 4.0, "kParamDest": 1.0, "kParamLevel": round(rng.uniform(0.0, 0.4), 3)}},
        "VoiceFilter0": {
            "plainParams": {
                "kParamEnable": 1.0,
                "kParamCutoff": round(rng.uniform(0.15, 0.55), 3),
                "kParamReso": round(rng.uniform(0.1, 0.45), 3),
                "kParamDrive": round(rng.uniform(0.0, 0.3), 3),
                "kParamWet": 1.0,
            }
        },
        "VoiceFilter1": {
            "plainParams": {
                "kParamEnable": 1.0 if rng.random() > 0.5 else 0.0,
                "kParamCutoff": round(rng.uniform(0.3, 0.8), 3),
                "kParamReso": round(rng.uniform(0.05, 0.3), 3),
                "kParamWet": 0.7,
            }
        },
        # --- MATRIX (modulation slots) ---
        "Env0": {
            "plainParams": {
                "kParamAttack": round(rng.uniform(0.0, 0.25), 3),
                "kParamDecay": round(rng.uniform(0.2, 0.7), 3),
                "kParamSustain": round(rng.uniform(0.4, 0.9), 3),
                "kParamRelease": round(rng.uniform(0.15, 0.5), 3),
            }
        },
        "Env1": {"plainParams": {"kParamAttack": round(rng.uniform(0.0, 0.1), 3), "kParamDecay": 0.4, "kParamSustain": 0.0, "kParamRelease": 0.2}},
        "LFO0": {"plainParams": {"kParamEnable": 1.0, "kParamRate": round(rng.uniform(0.1, 0.6), 3), "kParamSmooth": 0.2}},
        "LFO1": {"plainParams": {"kParamEnable": 1.0 if rng.random() > 0.5 else 0.0, "kParamRate": round(rng.uniform(0.2, 0.9), 3)}},
        "Macro0": {"plainParams": {"kParamValue": round(rng.uniform(0.3, 0.8), 3)}},
        "Macro1": {"plainParams": {"kParamValue": round(rng.uniform(0.2, 0.7), 3)}},
        "Macro2": {"plainParams": {"kParamValue": round(rng.uniform(0.1, 0.5), 3)}},
        "ModSlot0": {"plainParams": {"kParamSource": 0.0, "kParamDest": 0.0, "kParamAmount": round(rng.uniform(0.2, 0.7), 3)}},
        "ModSlot1": {"plainParams": {"kParamSource": 1.0, "kParamDest": 1.0, "kParamAmount": round(rng.uniform(0.15, 0.5), 3)}},
        "ModSlot2": {"plainParams": {"kParamSource": 2.0, "kParamDest": 2.0, "kParamAmount": round(rng.uniform(0.1, 0.4), 3)}},
        "ModSlot3": {"plainParams": {"kParamSource": 0.0, "kParamDest": 3.0, "kParamAmount": round(rng.uniform(-0.3, 0.3), 3)}},
        # --- FX page (racks) ---
        "FXRack0": {"plainParams": {"kParamEnable": 1.0, "kParamMix": 0.4}},
        "FXRack1": {"plainParams": {"kParamEnable": 1.0 if rng.random() > 0.6 else 0.0, "kParamMix": 0.3}},
        "FXRack2": {"plainParams": {"kParamEnable": 0.0, "kParamMix": 0.0}},
        "Global0": {"plainParams": {"kParamMasterVolume": round(rng.uniform(0.6, 0.85), 3)}},
        "VoicePanel0": {"plainParams": {"kParamPoly": float(rng.choice([1, 2, 4, 8]))}},
        "presetName": name,
        "presetAuthor": author,
        "tags": meta["tags"],
        "product": "Serum2",
        "productVersion": "2.0.19",
        "version": 7,
    }

    cbor_bytes = cbor2.dumps(data)
    cctx = zstandard.ZstdCompressor(level=3)
    compressed = cctx.compress(cbor_bytes)

    header = b"XferJson\x00"
    header += struct.pack("<I", len(meta_bytes))
    header += struct.pack("<I", 0)
    header += meta_bytes
    header += struct.pack("<I", len(cbor_bytes))
    header += struct.pack("<I", 2)
    header += compressed

    out_path.write_bytes(header)
    return out_path


def make_serum1(name: str, author: str, seed: int, template: Path, out_path: Path):
    """Clone a real Serum 1 .fxp and mutate parameters + names with a seed."""
    rng = random.Random(seed)
    raw = template.read_bytes()
    if raw[:4] != b"CcnK":
        raise ValueError("Template is not a valid FXP")

    opaque = raw[0x3C:]
    d = bytearray(zlib.decompress(opaque))

    def write_nul(buf, off, text, maxlen):
        encoded = text.encode("latin1", errors="replace")[:maxlen-1]
        buf[off:off+maxlen] = b"\x00" * maxlen
        buf[off:off+len(encoded)] = encoded

    write_nul(d, 0x4972, name, 32)
    write_nul(d, 0x49A0, author, 48)
    write_nul(d, 0x49D0, f"Generated seed={seed}", 48)

    for idx in [0, 1, 3, 6, 11, 14, 16, 19, 27, 45, 46, 61, 62]:
        if 0x3460 + idx*4 + 4 <= len(d):
            val = rng.uniform(0.15, 0.85)
            struct.pack_into("<f", d, 0x3460 + idx*4, val)

    new_opaque = zlib.compress(bytes(d), level=9)

    header = bytearray(raw[:0x3C])
    prog = name.encode("latin1", errors="replace")[:27]
    header[0x1C:0x1C+28] = b"\x00" * 28
    header[0x1C:0x1C+len(prog)] = prog
    struct.pack_into(">I", header, 0x38, len(new_opaque))
    total = 60 + len(new_opaque)
    struct.pack_into(">I", header, 0x04, total - 8)

    out_path.write_bytes(bytes(header) + new_opaque)
    return out_path


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--format", choices=["serum1", "serum2"], default="serum2")
    p.add_argument("--name", default=None)
    p.add_argument("--author", default="Grok Generator")
    p.add_argument("--seed", type=int, default=None)
    p.add_argument("--out", default="/workspace/artifacts")
    p.add_argument("--template", default=None, help="Serum 1 template .fxp path")
    args = p.parse_args()

    seed = args.seed if args.seed is not None else random.SystemRandom().randint(1, 2**31 - 1)
    name = args.name or f"Seeded-{seed:08x}"

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.format == "serum2":
        out_path = out_dir / f"{name}.SerumPreset"
        result = make_serum2(name, args.author, seed, out_path)
    else:
        template = Path(args.template) if args.template else Path(__file__).parent.parent / "assets" / "template.fxp"
        if not template.exists():
            print(json.dumps({"ok": False, "error": "no serum1 template"}))
            return
        out_path = out_dir / f"{name}.fxp"
        result = make_serum1(name, args.author, seed, template, out_path)

    print(json.dumps({
        "status": "ok",
        "format": args.format,
        "name": name,
        "seed": seed,
        "path": str(result),
        "size": result.stat().st_size
    }))


if __name__ == "__main__":
    main()
