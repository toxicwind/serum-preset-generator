# Modular Generator

`scripts/modular_generate.py`

## Behavior

1. Load a real template of the requested type (`templates/<Type>.SerumPreset`).
2. Mutate only type-characteristic parameters (unison, detune, octave, Env0 attack/sustain/release, filter drive).
3. Preserve the full skeleton (64 mod slots, 3 FX racks, arp/clips, etc.).
4. Write a new `.SerumPreset` with a fresh seed.

## Why clone instead of invent

A sparse CBOR (only the modules we write) produces a different audible result than a real preset of the same type, because Serum fills missing keys from defaults and the importer only maps a subset. Cloning a real template keeps the mapped fields and the unmapped provenance identical except for the mutated knobs.

## Usage

```bash
python3 scripts/modular_generate.py --type Bass --name "Deep Detuned Reese" --out /workspace/artifacts/
```

Omit `--seed` for a new random seed each run.

## Templates

See [TEMPLATES.md](TEMPLATES.md).
