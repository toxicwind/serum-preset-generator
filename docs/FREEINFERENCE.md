# FreeInference.org Hookup

OpenAI-compatible endpoint used for the vibe-to-pack prompt chain.

## Docs used

- https://doc.freeinference.org/quickstart
- https://doc.freeinference.org/api_headers
- https://doc.freeinference.org/models
- https://doc.freeinference.org/integrations

## Endpoint

```
POST https://freeinference.org/v1/chat/completions
Authorization: Bearer $FREEINFERENCE_API_KEY
Content-Type: application/json
```

Optional headers:
- `X-Reasoning-Passthrough: false` — strip reasoning_content (strict OpenAI mode)
- `X-Session-ID` — correlation id

## Models (free tier)

| ID | Notes |
|----|-------|
| glm-5.3-flash | default, 1M context, coding/agentic |
| deepseek-v4-flash | long reasoning |
| qwen3.6-35b | fastest |
| minimax-m3 | long context / multimodal |

Catalog is account-filtered. Call `GET /v1/models` with the key to see what is available.

## Env

```bash
export FREEINFERENCE_API_KEY=hyi-...
export FREEINFERENCE_MODEL=glm-5.3-flash   # optional
export FREEINFERENCE_BASE=https://freeinference.org/v1  # optional
```

## Usage

```bash
python3 scripts/freeinference_hook.py --vibe "dark industrial, cold, metallic" --out ./out
```

Writes `vibe_profile.json` and `vibe_names.json`. Feed those into `modular_generate.py` per name.

## Auth alternatives

Docs also accept `X-API-Key: hyi-...` without the Bearer prefix. The script uses `Authorization: Bearer`.
