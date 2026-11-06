#!/usr/bin/env python3
"""
Render a short synthetic MP3 approximation of a generated Serum preset.
Uses the same parameter extraction as the PNG renderer.
"""

import argparse
import json
import struct
from pathlib import Path

import numpy as np
import soundfile as sf

try:
    import zstandard
    import cbor2
except ImportError:
    raise SystemExit("missing zstandard/cbor2")


def load_state(path: Path):
    data = path.read_bytes()
    off = 9
    json_len = struct.unpack_from("<I", data, off)[0]
    off += 8
    off += json_len
    off += 8
    compressed = data[off:]
    dctx = zstandard.ZstdDecompressor()
    cbor_bytes = dctx.decompress(compressed)
    return cbor2.loads(cbor_bytes)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("preset")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    state = load_state(Path(args.preset))
    osc = state.get("Oscillator0", {}).get("plainParams", {})
    flt = state.get("VoiceFilter0", {}).get("plainParams", {})
    env = state.get("Env0", {}).get("plainParams", {})

    level = float(osc.get("kParamLevel", 0.7))
    detune = float(osc.get("kParamDetune", 0.3))
    unison = int(osc.get("kParamUnison", 1))
    cutoff = float(flt.get("kParamCutoff", 0.4))
    attack = float(env.get("kParamAttack", 0.1))
    decay = float(env.get("kParamDecay", 0.4))
    sustain = float(env.get("kParamSustain", 0.7))
    release = float(env.get("kParamRelease", 0.3))

    sr = 44100
    duration = 3.0
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    freq = 55.0
    wave = np.zeros_like(t)
    for i in range(max(1, unison)):
        offset = (i - unison / 2) * detune * 8.0
        phase = 2 * np.pi * (freq + offset) * t
        wave += np.sin(phase) + 0.25 * np.sin(2 * phase)
    wave /= max(1, unison)

    env_curve = np.ones_like(t)
    a_s = int(attack * sr * 0.5)
    d_s = int(decay * sr)
    r_s = int(release * sr)
    if a_s > 0:
        env_curve[:a_s] = np.linspace(0, 1, a_s)
    if d_s > 0 and a_s + d_s < len(t):
        env_curve[a_s:a_s + d_s] = np.linspace(1, sustain, d_s)
    if r_s > 0:
        env_curve[-r_s:] *= np.linspace(1, 0, r_s)
    wave *= env_curve * level

    win = max(1, int((1.0 - cutoff) * 80))
    if win > 1:
        kernel = np.ones(win) / win
        wave = np.convolve(wave, kernel, mode="same")
    wave = np.clip(wave * 0.5, -1, 1).astype(np.float32)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    # write wav then convert to mp3 via soundfile + external if needed
    wav_path = out.with_suffix(".wav")
    sf.write(wav_path, wave, sr)
    # try lame / ffmpeg for mp3
    import subprocess
    mp3_path = out if out.suffix.lower() == ".mp3" else out.with_suffix(".mp3")
    cmd = ["ffmpeg", "-y", "-i", str(wav_path), "-codec:a", "libmp3lame", "-q:a", "4", str(mp3_path)]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        # fallback: just keep wav
        print(json.dumps({"ok": True, "note": "ffmpeg failed, wav only", "wav": str(wav_path)}))
        return
    wav_path.unlink(missing_ok=True)
    print(json.dumps({"ok": True, "mp3": str(mp3_path)}))


if __name__ == "__main__":
    main()
