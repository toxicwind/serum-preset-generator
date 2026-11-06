# V1 Completions Prompts — New Ranges

Prompt chain for generating a new pack vibe and its parameter ranges. Each step is a completion prompt; the output of one is the input of the next.

## Step 1 — Vibe to profile

```text
You are a sound-design systems writer. Given a vibe description, emit a JSON profile that a Serum 2 preset generator can use.

Vibe: {{VIBE}}

Rules:
- lexicon: 8–15 short tokens (snake_case ok) that could appear in preset names. No generic words like "bass" or "lead".
- type_profiles: for each of Bass, Pad, Lead, Pluck, Synth, Keys, Choir, Guitar, give numeric ranges.
  Fields: unison (list of ints), detune (min,max float 0–1), octave (list of ints -2..2), attack (min,max seconds), sustain (min,max 0–1), release (min,max seconds), drive (min,max).
- Keep ranges plausible for the vibe. Do not copy the Neon Wave defaults unless the vibe is explicitly 80s synthwave.
- Output only valid JSON. No commentary.

Example shape:
{
  "vibe": "...",
  "lexicon": ["...", "..."],
  "type_profiles": {
    "Bass": {"unison":[1,2], "detune":[0.02,0.06], "octave":[-1,0], "attack":[0.001,0.02], "sustain":[0.0,0.3], "release":[0.2,0.6], "drive":[20,50]},
    ...
  }
}
```

## Step 2 — Naming from lexicon

```text
You are naming presets for a Serum 2 pack.

Vibe: {{VIBE}}
Lexicon: {{LEXICON}}
Type: {{TYPE}}
Count: {{COUNT}}

Rules:
- Emit {{COUNT}} names.
- Each name must use at least one lexicon token.
- Format: {{TYPE}}_{{token}}_{{optional_second_token}}
- No numbers, no "init", no generic descriptors.
- Output a JSON array of strings only.
```

## Step 3 — Parameter mutation

```text
You are mutating Serum 2 parameters for one preset.

Type: {{TYPE}}
Profile: {{TYPE_PROFILE}}
Seed: {{SEED}}
Name: {{NAME}}

Rules:
- Choose one value from each list or range in the profile.
- unison: pick from the list.
- detune, attack, sustain, release, drive: pick a float inside the min/max.
- octave: pick from the list.
- Output only JSON:
{
  "name": "{{NAME}}",
  "unison": 2,
  "detune": 0.05,
  "octave": 0,
  "attack": 0.01,
  "sustain": 0.4,
  "release": 0.5,
  "drive": 15
}
```

## Step 4 — Pack assembly (script)

```bash
# For each name produced in step 2:
python3 scripts/modular_generate.py \
  --type {{TYPE}} \
  --name "{{NAME}}" \
  --seed {{SEED}} \
  --out ./pack/
```

The script clones the real template and applies the values from step 3.

## Neon Wave reference profile (for comparison)

```json
{
  "vibe": "80s synthwave / neon / hardware nostalgia",
  "lexicon": ["cyberpunk","neon","juno","dx7","vhs","orion","starchild","pwm","liquid","coldwave"],
  "type_profiles": {
    "Bass":  {"unison":[1,2], "detune":[0.04,0.12], "octave":[-1,0,2], "attack":[0.001,0.02], "sustain":[0.0,0.3], "release":[0.2,0.8], "drive":[10,40]},
    "Pad":   {"unison":[4,7], "detune":[0.12,0.25], "octave":[-1,0,1], "attack":[0.2,0.8], "sustain":[0.7,0.95], "release":[0.4,1.5], "drive":[0,5]},
    "Lead":  {"unison":[2,4], "detune":[0.03,0.12], "octave":[0,1], "attack":[0.001,0.05], "sustain":[0.6,0.9], "release":[0.15,0.5], "drive":[0,15]},
    "Pluck": {"unison":[1,2], "detune":[0.02,0.08], "octave":[0,1], "attack":[0.001,0.01], "sustain":[0.0,0.1], "release":[0.1,0.4], "drive":[0,10]},
    "Synth": {"unison":[2,4], "detune":[0.05,0.15], "octave":[-1,0,1], "attack":[0.001,0.1], "sustain":[0.5,0.9], "release":[0.2,0.8], "drive":[0,20]},
    "Keys":  {"unison":[1,2], "detune":[0.02,0.06], "octave":[0], "attack":[0.001,0.02], "sustain":[0.7,0.9], "release":[0.3,0.8], "drive":[0,8]},
    "Choir": {"unison":[2,4], "detune":[0.05,0.1], "octave":[0], "attack":[0.01,0.08], "sustain":[0.6,0.9], "release":[1.0,2.5], "drive":[0,5]},
    "Guitar":{"unison":[2,4], "detune":[0.03,0.08], "octave":[0], "attack":[0.001,0.01], "sustain":[0.6,0.85], "release":[1.0,3.0], "drive":[0,10]}
  }
}
```
