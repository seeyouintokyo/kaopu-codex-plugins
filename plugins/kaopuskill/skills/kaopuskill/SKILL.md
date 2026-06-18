---
name: kaopuskill
description: Use when the user says 查证, kaopu, 靠谱, 多模型验证, cross-check, verify with models, or asks Codex to compare answers from Kimi, DeepSeek, GLM, MiniMax, and Codex.
---

# Kaopu Skill

Use this skill to cross-check one user question with multiple models and return a concise agreement analysis.

## Workflow

1. Restate the exact question being checked.
2. Give Codex's own brief answer first. Label it `Codex`.
3. Run the bundled script from the plugin root:

```bash
node scripts/kaopu-check.mjs --question "<question>"
```

4. Read the JSON result and compare all available model answers.
   - If `setupRequired` is `true`, stop and tell the user which API key variables must be configured.
5. Reply in Chinese with a short summary first, then the original model responses. Format responses for fast scanning:
   - Prefix top-level headings with `🔴`, for example `## 🔴 简要结论`.
   - Prefix second-level sections with `♣️`, for example `### ♣️ Kimi 原文`.
   - Use solid horizontal dividers (`---`) between major blocks.
   - Include `## 🔴 简要结论`: 1-3 sentences about whether the answers are consistent.
   - Include `## 🔴 模型状态`: list Codex plus successful and failed external providers.
   - Include `## 🔴 模型原文`: paste `Codex 原文` first, then each successful external provider's original answer under its model name.
   - Include `## 🔴 失败详情`: include failed provider names and concise error reasons.

Keep the summary short. Preserve model response wording in `模型原文`; only trim excessive whitespace.

## Configuration

The script reads API keys from environment variables:

```bash
KIMI_API_KEY
DEEPSEEK_API_KEY
GLM_API_KEY
MINIMAX_API_KEY
```

Users can configure keys in shell environment variables, plugin `.env`, `~/.kaopuskill.env`, or a file pointed to by `KAOPU_ENV_FILE`.

Optional overrides:

```bash
KIMI_BASE_URL
KIMI_MODEL
DEEPSEEK_BASE_URL
DEEPSEEK_MODEL
GLM_BASE_URL
GLM_MODEL
MINIMAX_BASE_URL
MINIMAX_MODEL
KIMI_TEMPERATURE
DEEPSEEK_TEMPERATURE
GLM_TEMPERATURE
MINIMAX_TEMPERATURE
KIMI_TIMEOUT_MS
DEEPSEEK_TIMEOUT_MS
GLM_TIMEOUT_MS
MINIMAX_TIMEOUT_MS
KAOPU_TIMEOUT_MS
```

If a provider is not configured, times out, or fails, include that in `失败详情` instead of treating it as agreement.
If every provider is skipped, ask the user to configure keys before claiming multi-model verification.

## Rules

- Never expose API keys in responses, logs, commits, examples, or generated files.
- Treat model consensus as advisory, not proof.
- For current facts, legal, medical, finance, prices, or policies, use authoritative sources when needed; model agreement alone is not verification.
- If the question needs private repo context, include only the relevant summary unless the user explicitly asks to send code snippets to external models.
