# Ableton live integration

Control the running **Ableton Live 12 Suite** from the head and the agent via
AbletonOSC + a 104-tool MCP server.

## Stack (all committed, submoduled, headless-installed)

| Piece | Source | Where |
|---|---|---|
| `AbletonOSC` (canonical) | `ideoforms/AbletonOSC` (master) | submodule `modules/abletonosc` |
| Our RE tools repo | `toxicwind/ableton-live-1246-tools` | submodule `modules/ableton-re` |
| Ableton MCP (Go, 104 tools) | `nozomi-koborinai/ableton-osc-mcp` v0.7.0 | `~/bin/ableton-mcp/ableton-osc-mcp.exe` |
| OSC bridge (python) | — | `scripts/ableton-bridge.py` |

AbletonOSC is **headless-installed** to Live's remote scripts dir:
`C:\ProgramData\Ableton\Live 12 Suite\Resources\MIDI Remote Scripts\AbletonOSC`
(it has the required `__init__.py`).

Ableton MCP registered in `~/.omp/agent/mcp.json` (stdio, no args):

```json
"ableton": { "type": "stdio", "command": "C:\\Users\\beebe\\bin\\ableton-mcp\\ableton-osc-mcp.exe", "args": [] }
```

MCP tool surface (sample): `ableton_test`, `ableton_diagnose`,
`ableton_load_device_preset`, `ableton_load_browser_item`/`path`,
`ableton_set_track_input_routing`, `ableton_set_device_parameter(_string)`,
`ableton_arm_track`, `ableton_play`, `ableton_clip_write`, `ableton_fire_scene`,
`ableton_osc_send`, plus the full clip/scene/device/drum/analysis/mix family.

## The ONE manual step (hard UI boundary)

`ableton_diagnose` reports OSC is not answering `:11000` and the browser patch
is missing. To open the live link, in **Ableton Live**:

1. Preferences → Link / Tempo / MIDI
2. Under **Control Surface**, select **AbletonOSC**
3. Restart Live.

After that, `ableton_diagnose` returns `ok:true` and every `ableton_*` tool
talks to the running Live instance over OSC (`:11000` in, `:11001` replies).

## Verifying

- `python scripts/ableton-bridge.py test` → `OK` / `NO_SERVER`
- omp MCP: `ableton_diagnose` → capabilities `ok`/`next_step`

## Agent passthrough (generated presets → live Ableton)

The head generates a `.SerumPreset` (vibe or dial-in). After generation the
agent should ASK the user whether to load+test it live in Ableton, then use the
Ableton MCP `ableton_load_device_preset` / `ableton_load_browser_item` to arm a
track, load the preset into a Serum device, and `ableton_play`. That gate is a
UI passthrough — the agent never auto-loads; it proposes and the user confirms.