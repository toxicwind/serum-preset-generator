# Serum Preset Generator — Docs Index

Full documentation set for the modular Serum 2 preset generator and vibe-to-pack workflow.

## Contents

| Doc | Purpose |
|-----|---------|
| [PACK_ANALYSIS.md](PACK_ANALYSIS.md) | Neon Wave – Circuit Pulse pack: structure, types, naming, sonic grammar |
| [AESTHETIC_GRAMMAR.md](AESTHETIC_GRAMMAR.md) | What makes the pack coherent (naming lexicon, parameter constraints, shared skeleton) |
| [PARAMETER_RANGES.md](PARAMETER_RANGES.md) | Observed ranges across the full 50-preset set |
| [MODULAR_GENERATOR.md](MODULAR_GENERATOR.md) | How templates are cloned and mutated per type |
| [VIBE_WORKFLOW.md](VIBE_WORKFLOW.md) | Prompt-chained workflow for generating new packs from a vibe description |
| [SPECULATION.md](SPECULATION.md) | Observations, open questions, and notes on redundancy / octave / vibe |
| [V1_PROMPTS.md](V1_PROMPTS.md) | Full v1/completions prompts for new-range pack generation |
| [TEMPLATES.md](TEMPLATES.md) | Template inventory and selection criteria |
| [FREEINFERENCE.md](FREEINFERENCE.md) | FreeInference.org API hookup (OpenAI-compatible) |

## Source

- Pack: Neon Wave – Circuit Pulse – Synthwave for Serum 2 (2025)
- Format verified against private repo `toxicwind/serum-fork-private` (`docs/PRESET_FORMAT.md`, `src/SerumImporter.cpp`)
- Generator: `scripts/modular_generate.py`
