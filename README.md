# Kaopu Codex Plugins

This repository is a Codex Plugin Marketplace containing `kaopuskill`.

## Install

After pushing this repository to GitHub, users add it as a marketplace:

```bash
codex plugin marketplace add <owner>/kaopu-codex-plugins
codex plugin add kaopuskill@kaopu-codex-plugins
```

If you want users to install from a specific branch or tag:

```bash
codex plugin marketplace add <owner>/kaopu-codex-plugins --ref main
codex plugin add kaopuskill@kaopu-codex-plugins
```

For local testing from this checkout:

```bash
codex plugin marketplace add /Users/xingyang/Downloads/code/kaopu
codex plugin add kaopuskill@kaopu-codex-plugins
```

Start a new Codex thread after installing so the skill is loaded.

## Update

After you push changes, users refresh the marketplace and reinstall:

```bash
codex plugin marketplace upgrade kaopu-codex-plugins
codex plugin add kaopuskill@kaopu-codex-plugins
```

## API Keys

The plugin does not store API keys. Each user configures their own environment variables:

```bash
KIMI_API_KEY
DEEPSEEK_API_KEY
GLM_API_KEY
MINIMAX_API_KEY
```

See `plugins/kaopuskill/.env.example` for optional model and endpoint overrides.
Keys can be set in shell environment variables, `plugins/kaopuskill/.env`, `~/.kaopuskill.env`, or a file pointed to by `KAOPU_ENV_FILE`.

Do not commit `.env` files or real provider keys.
