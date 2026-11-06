#!/usr/bin/env python3
"""
Render a simple PNG visualization of a generated Serum preset's key parameters
and a synthetic waveform approximation.
"""

import argparse
import json
import math
import struct
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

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
    cbor_len = struct.unpack_from("<I", data, off)[0]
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
    lfo = state.get("LFO0", {}).get("plainParams", {})

    level = float(osc.get("kParamLevel", 0.7))
    detune = float(osc.get("kParamDetune", 0.3))
    unison = int(osc.get("kParamUnison", 1))
    cutoff = float(flt.get("kParamCutoff", 0.4))
    reso = float(flt.get("kParamReso", 0.2))
    attack = float(env.get("kParamAttack", 0.1))
    decay = float(env.get("kParamDecay", 0.4))
    sustain = float(env.get("kParamSustain", 0.7))
    release = float(env.get("kParamRelease", 0.3))
    lfo_rate = float(lfo.get("kParamRate", 0.3))

    # Synthetic waveform approximation (detuned saws + simple filter-ish roll)
    sr = 44100
    duration = 2.0
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    freq = 55.0  # A1-ish reese territory
    wave = np.zeros_like(t)
    for i in range(max(1, unison)):
        offset = (i - unison / 2) * detune * 8.0
        phase = 2 * np.pi * (freq + offset) * t
        wave += np.sin(phase) + 0.3 * np.sin(2 * phase)
    wave /= max(1, unison)
    # crude envelope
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
    # simple low-pass-ish via moving average scaled by cutoff
    win = max(1, int((1.0 - cutoff) * 80))
    if win > 1:
        kernel = np.ones(win) / win
        wave = np.convolve(wave, kernel, mode="same")
    wave = np.clip(wave * 0.6, -1, 1)

    fig, axes = plt.subplots(2, 2, figsize=(10, 6), facecolor="#111")
    fig.suptitle(Path(args.preset).stem, color="white", fontsize=14)

    # waveform
    ax = axes[0, 0]
    ax.plot(t[:sr//2], wave[:sr//2], color="#4af", lw=0.8)
    ax.set_title("Approx. waveform (0.5s)", color="white")
    ax.set_facecolor("#111")
    ax.tick_params(colors="white")
    for spine in ax.spines.values():
        spine.set_color("#333")

    # spectrum-ish
    ax = axes[0, 1]
    freqs = np.fft.rfftfreq(len(wave), 1/sr)
    mag = np.abs(np.fft.rfft(wave))
    mag = mag / (mag.max() + 1e-9)
    ax.semilogx(freqs[1:2000], mag[1:2000], color="#f84", lw=0.8)
    ax.set_title("Approx. spectrum", color="white")
    ax.set_facecolor("#111")
    ax.tick_params(colors="white")
    for spine in ax.spines.values():
        spine.set_color("#333")

    # parameter bars
    ax = axes[1, 0]
    labels = ["Level", "Detune", "Cutoff", "Reso", "LFO"]
    vals = [level, detune, cutoff, reso, lfo_rate]
    ax.barh(labels, vals, color="#6cf")
    ax.set_xlim(0, 1)
    ax.set_title("Key parameters", color="white")
    ax.set_facecolor("#111")
    ax.tick_params(colors="white")
    for spine in ax.spines.values():
        spine.set_color("#333")

    # envelope
    ax = axes[1, 1]
    stages = ["A", "D", "S", "R"]
    e_vals = [attack, decay, sustain, release]
    ax.bar(stages, e_vals, color="#8f8")
    ax.set_ylim(0, 1)
    ax.set_title("Envelope", color="white")
    ax.set_facecolor("#111")
    ax.tick_params(colors="white")
    for spine in ax.spines.values():
        spine.set_color("#333")

    plt.tight_layout()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out, dpi=120, facecolor=fig.get_facecolor())
    plt.close()
    print(json.dumps({"ok": True, "png": str(out)}))


if __name__ == "__main__":
    main()
