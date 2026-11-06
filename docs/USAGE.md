# Usage

## Generate one preset

```bash
python3 scripts/modular_generate.py \
  --type Bass \
  --name "Deep Detuned Reese" \
  --out ./out
```

Omit `--seed` for a new random seed. Pass `--seed N` to reproduce.

## Types

Bass, Pad, Lead, Pluck, Synth, Keys, Choir, Guitar.

## Verify

```bash
python3 scripts/verify_serum_preset.py ./out/Deep\ Detuned\ Reese.SerumPreset
```

## Optional renders

```bash
python3 scripts/render_png.py ./out/Deep\ Detuned\ Reese.SerumPreset --out ./out/preview.png
python3 scripts/render_mp3.py ./out/Deep\ Detuned\ Reese.SerumPreset --out ./out/preview.mp3
```

## Vibe pack via FreeInference

```bash
export FREEINFERENCE_API_KEY=hyi-...
python3 scripts/freeinference_hook.py --vibe "dark industrial, cold, metallic" --out ./out
# then for each name in vibe_names.json:
python3 scripts/modular_generate.py --type Bass --name "..." --out ./out
```

See [FREEINFERENCE.md](FREEINFERENCE.md).

## Requirements

- Python 3
- `pip install zstandard cbor2`
- Optional: `matplotlib`, `numpy`, `soundfile`, `ffmpeg` for PNG/MP3
