# Vibe-to-Pack Workflow

Prompt-chained (v1/completions style) system for generating a new pack from a vibe description.

## What one pack gives you

- Naming lexicon clusters
- Parameter ranges and type profiles
- Shared skeleton
- One coherent aesthetic frame

## What it does not give you

A second vibe. Ranges and names describe *this* pack. A different vibe requires either another real pack or an explicit prompt that supplies new ranges and lexicon.

## Chain

```text
1. Vibe prompt
   Input: "dark industrial, cold, metallic, 90s warehouse"
   Output: { lexicon: [...], type_profiles: {Bass: {...}, Pad: {...}}, naming_rules }

2. Naming chain
   Input: type + lexicon
   Output: 8–12 names that fit the vibe

3. Parameter chain
   Input: type_profile + seed
   Output: mutated values within the vibe’s ranges

4. Pack assembly
   For each type: clone real template → apply mutated params → write .SerumPreset
```

## Example step-1 output

```json
{
  "vibe": "dark industrial",
  "lexicon": ["foundry", "static", "relay", "cold_press", "grit_shift", "iron_lung"],
  "type_profiles": {
    "Bass": {"unison": [1,2], "detune": [0.02,0.06], "octave": [-1,0], "drive": [30,60]},
    "Pad":  {"unison": [2,4], "detune": [0.04,0.10], "attack": [0.4,1.2], "drive": [5,20]}
  }
}
```

## Implementation status

The modular generator already implements step 4 for the Neon Wave vibe. Steps 1–3 are specified here and can be driven by an LLM prompt chain that emits the JSON profile, then calls the generator per type.
