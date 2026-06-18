# Kaopu Skill

Kaopu Skill is a Codex plugin that cross-checks one question with multiple external LLM providers and helps Codex summarize agreement and conflicts.

## Configure

Set API keys in your shell, this plugin directory's `.env`, `~/.kaopuskill.env`, or a file pointed to by `KAOPU_ENV_FILE`. Do not commit real keys.

```bash
export KIMI_API_KEY="..."
export DEEPSEEK_API_KEY="..."
export GLM_API_KEY="..."
export MINIMAX_API_KEY="..."
```

Optional model and endpoint overrides are listed in `.env.example`.
Kimi defaults to the mainland China endpoint. Use `KIMI_BASE_URL=https://api.moonshot.ai/v1` for international Kimi keys.
Default timeout is 45 seconds per provider. Use `KAOPU_TIMEOUT_MS` or provider-specific variables such as `KIMI_TIMEOUT_MS` to override it.

Defaults:

```text
KIMI_MODEL=kimi-k2.6
DEEPSEEK_MODEL=deepseek-v4-flash
GLM_MODEL=glm-5.2
MINIMAX_MODEL=MiniMax-M3
MINIMAX_BASE_URL=https://api.minimaxi.com/v1
```

## Run Manually

From this plugin directory:

```bash
node scripts/kaopu-check.mjs --question "查证：这个判断是否准确？"
```

The script returns JSON. Codex uses the skill instructions to compare those results with its own answer and produce a concise Chinese summary.
