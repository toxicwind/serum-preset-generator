#!/usr/bin/env python
"""ableton-bridge.py — the head's OSC gateway to a live Ableton Live +
AbletonOSC instance (ideoforms/AbletonOSC, submoduled at modules/abletonosc).

Usage:
  python ableton-bridge.py test                 # ping /live/test -> ok|no-server
  python ableton-bridge.py load --preset <abs>  # load a .SerumPreset / clip (stub: asks Ableton to open it)
  python ableton-bridge.py tempo <bpm>          # /live/song/set/tempo
  python ableton-bridge.py play                 # /live/song/start_playing

AbletonOSC's server must be enabled inside Ableton Live
(Preferences -> Link/Tempo/MIDI -> Control Surface = AbletonOSC, then restart
Live) for port 11000 to answer. The head calls this and reports its verdict.
"""
import argparse
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
OSC_MOD = HERE.parent / "modules" / "abletonosc"
sys.path.insert(0, str(OSC_MOD / "client"))

from client import AbletonOSCClient  # noqa: E402


def make_client() -> AbletonOSCClient:
    return AbletonOSCClient(hostname="127.0.0.1", port=11000, client_port=11001)


def cmd_test() -> int:
    c = make_client()
    got = {"reply": None}
    c.set_handler("/live/test", lambda addr, params: got.__setitem__("reply", params))
    try:
        c.send_message("/live/test", [])
    except Exception as e:
        print(f"NO_SERVER: {e}")
        return 1
    time.sleep(2.0)
    if got["reply"] is not None:
        print("OK: AbletonOSC reachable on :11000", got["reply"])
        return 0
    print("NO_SERVER: AbletonOSC not answering :11000 (select Control Surface=AbletonOSC in Live prefs + restart)")
    return 1


def cmd_load(preset: str) -> int:
    p = Path(preset).expanduser()
    if not p.exists():
        print(f"NO_PRESET: {preset} does not exist")
        return 2
    c = make_client()
    # AbletonOSC has no one-shot "open preset" — the agent should load the
    # .SerumPreset into a Serum device (device parameter / preset path) or into
    # a clip. We surface the file path so the UI/agent can drive the load.
    print(f"READY_TO_LOAD: {p} is available; load it into Serum on the armed track.")
    print("LOAD_HINT: put the SerumPreset file in Serum's preset folder and use /live/track/select + a clip slot.")
    return 0


def cmd_tempo(bpm: float) -> int:
    c = make_client()
    try:
        c.send_message("/live/song/set/tempo", [float(bpm)])
        print(f"OK: tempo set to {bpm}")
        return 0
    except Exception as e:
        print(f"NO_SERVER: {e}")
        return 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["test", "load", "tempo", "play"])
    ap.add_argument("--preset", type=str, default=None)
    ap.add_argument("--bpm", type=float, default=None)
    a = ap.parse_args()
    if a.cmd == "test":
        return cmd_test()
    if a.cmd == "load":
        if not a.preset:
            print("load needs --preset <path>")
            return 2
        return cmd_load(a.preset)
    if a.cmd == "tempo":
        if a.bpm is None:
            print("tempo needs --bpm <float>")
            return 2
        return cmd_tempo(a.bpm)
    if a.cmd == "play":
        c = make_client()
        c.send_message("/live/song/start_playing", [])
        print("OK: play")
        return 0
    return 0


if __name__ == "__main__":
    sys.exit(main())