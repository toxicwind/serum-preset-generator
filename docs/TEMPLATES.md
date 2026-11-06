# Templates

One real `.SerumPreset` per type, chosen as the smallest file of that type in the Neon Wave pack (avoids embedded factory wavetables where possible).

| Type | Source file | Size |
|------|-------------|------|
| Bass | NW_CP_Bass_french_reece.SerumPreset | 3.8 KB |
| Pad | NW_CP_Pad_bellagio.SerumPreset | 3.7 KB |
| Lead | NW_CP_Lead_sports_car.SerumPreset | 3.7 KB |
| Pluck | NW_CP_Pluck_scrooge_mcpluck.SerumPreset | 3.6 KB |
| Synth | NW_CP_Synth_the_great_imposcar.SerumPreset | 3.7 KB |
| Keys | NW_CP_Keys_classy_dx_epiano.SerumPreset | 2.8 MB |
| Choir | NW_CP_Choir_analog_ghosts.SerumPreset | 3.6 KB |
| Guitar | NW_CP_Guitar_cosmic_telecaster.SerumPreset | 505 KB |

Keys and Guitar retain embedded data. All others are skeleton-only.

## Selection rule

Prefer the smallest file of the type. If a future pack has no small file for a type, the generator will still work; the output will simply be larger.
