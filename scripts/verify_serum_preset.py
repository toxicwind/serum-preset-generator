#!/usr/bin/env python3
"""
Verify a Serum 2 .SerumPreset file.

Checks:
  - Magic "XferJson\\0"
  - Metadata JSON length and parse
  - Payload flags == 2 (zstd)
  - Zstd decompress + CBOR decode
  - Reports modules present and key plainParams
"""

import argparse
import json
import struct
import sys
from pathlib import Path

try:
    import zstandard
    import cbor2
except ImportError:
    print(json.dumps({"ok": False, "error": "missing zstandard/cbor2"}))
    sys.exit(1)


def verify(path: Path) -> dict:
    data = path.read_bytes()
    if not data.startswith(b"XferJson\x00"):
        return {"ok": False, "error": "bad magic", "got": data[:9].hex()}

    off = 9
    json_len = struct.unpack_from("<I", data, off)[0]
    off += 4
    flags = struct.unpack_from("<I", data, off)[0]
    off += 4
    meta_bytes = data[off:off + json_len]
    off += json_len
    try:
        meta = json.loads(meta_bytes.decode("utf-8"))
    except Exception as e:
        return {"ok": False, "error": f"json: {e}"}

    cbor_len = struct.unpack_from("<I", data, off)[0]
    off += 4
    payload_flags = struct.unpack_from("<I", data, off)[0]
    off += 4
    compressed = data[off:]

    if payload_flags != 2:
        return {"ok": False, "error": f"unexpected payload flags {payload_flags}"}

    try:
        dctx = zstandard.ZstdDecompressor()
        cbor_bytes = dctx.decompress(compressed)
    except Exception as e:
        return {"ok": False, "error": f"zstd: {e}"}

    if len(cbor_bytes) != cbor_len:
        return {"ok": False, "error": f"cbor length mismatch {len(cbor_bytes)} != {cbor_len}"}

    try:
        state = cbor2.loads(cbor_bytes)
    except Exception as e:
        return {"ok": False, "error": f"cbor: {e}"}

    modules = [k for k in state.keys() if not k.startswith("preset") and k not in ("tags", "product", "productVersion", "version")]
    return {
        "ok": True,
        "name": meta.get("presetName"),
        "author": meta.get("presetAuthor"),
        "size": len(data),
        "json_len": json_len,
        "cbor_len": cbor_len,
        "modules": modules,
        "osc0_level": state.get("Oscillator0", {}).get("plainParams", {}).get("kParamLevel"),
        "filter_cutoff": state.get("VoiceFilter0", {}).get("plainParams", {}).get("kParamCutoff"),
    }


def main():
    p = argparse.ArgumentParser()
    p.add_argument("file")
    args = p.parse_args()
    result = verify(Path(args.file))
    print(json.dumps(result, indent=2))
    sys.exit(0 if result.get("ok") else 1)


if __name__ == "__main__":
    main()
