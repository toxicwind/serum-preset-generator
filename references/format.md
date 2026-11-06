# Serum 2 Preset Format (from private repo)

Source: `toxicwind/serum-fork-private/docs/PRESET_FORMAT.md`

## Container

```text
offset  size  meaning
0       9    ASCII "XferJson" plus NUL
9       4    metadata JSON byte length
13      4    metadata flags (0 in examined presets; preserved if unknown)
17      N    UTF-8 metadata JSON
17+N    4    uncompressed CBOR byte length
21+N    4    payload flags (2 in examined presets)
25+N    ...  Zstandard-compressed CBOR state
```

## State Tree

Named modules include:
- Oscillator0..4
- VoiceFilter0..1
- RoutingSlot0..6
- Env0..3
- LFO0..9
- Macro0..7
- ModSlot0..63
- FXRack0..2
- ArpClip0..11
- MidiClip0..11
- Global0, VoicePanel0, PitchQuantizer0

Many explicit controls are under `plainParams`. Other semantic state (curve points, clip events, SFZ text, source IDs, asset paths) lives elsewhere. A literal string `"default"` is used in parts of the tree. Never infer a zero or “off” control from an absent key without a verified default table for the exact Serum version.

## Notes

- Legacy `.fxp` is separate and unsupported by the ZYG importer.
- JSON/CBOR map ordering and Zstandard bytes may differ after re-encoding.
- The factory corpus schema lists observed explicit parameter paths; it is not a complete registry.
