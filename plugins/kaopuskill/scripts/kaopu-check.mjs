#!/usr/bin/env node

import process from "node:process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const DEFAULT_TIMEOUT_MS = 45000;
const pluginRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const providers = [
  {
    id: "kimi",
    label: "Kimi",
    apiKeyEnv: "KIMI_API_KEY",
    baseUrlEnv: "KIMI_BASE_URL",
    modelEnv: "KIMI_MODEL",
    temperatureEnv: "KIMI_TEMPERATURE",
    timeoutEnv: "KIMI_TIMEOUT_MS",
    defaultBaseUrl: "https://api.moonshot.cn/v1",
    defaultModel: "kimi-k2.6",
    defaultTemperature: 1,
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    apiKeyEnv: "DEEPSEEK_API_KEY",
    baseUrlEnv: "DEEPSEEK_BASE_URL",
    modelEnv: "DEEPSEEK_MODEL",
    temperatureEnv: "DEEPSEEK_TEMPERATURE",
    timeoutEnv: "DEEPSEEK_TIMEOUT_MS",
    defaultBaseUrl: "https://api.deepseek.com",
    defaultModel: "deepseek-v4-flash",
    defaultTemperature: 0.2,
  },
  {
    id: "glm",
    label: "GLM",
    apiKeyEnv: "GLM_API_KEY",
    baseUrlEnv: "GLM_BASE_URL",
    modelEnv: "GLM_MODEL",
    temperatureEnv: "GLM_TEMPERATURE",
    timeoutEnv: "GLM_TIMEOUT_MS",
    defaultBaseUrl: "https://open.bigmodel.cn/api/paas/v4",
    defaultModel: "glm-5.2",
    defaultTemperature: 0.2,
  },
  {
    id: "minimax",
    label: "MiniMax",
    apiKeyEnv: "MINIMAX_API_KEY",
    baseUrlEnv: "MINIMAX_BASE_URL",
    modelEnv: "MINIMAX_MODEL",
    temperatureEnv: "MINIMAX_TEMPERATURE",
    timeoutEnv: "MINIMAX_TIMEOUT_MS",
    defaultBaseUrl: "https://api.minimaxi.com/v1",
    defaultModel: "MiniMax-M3",
    defaultTemperature: 0.2,
    extraBody: {
      thinking: {
        type: "disabled",
      },
    },
  },
];

function parseArgs(argv) {
  const args = {
    question: "",
    mock: "",
  };

  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--question" || arg === "-q") {
      args.question = argv[++i] ?? "";
    } else if (arg === "--mock") {
      args.mock = argv[++i] ?? "";
    } else if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

function loadLocalEnv() {
  const envPaths = [
    process.env.KAOPU_ENV_FILE,
    join(pluginRoot, ".env"),
    join(homedir(), ".kaopuskill.env"),
    join(process.cwd(), ".env"),
  ].filter(Boolean);

  for (const envPath of envPaths) {
    if (existsSync(envPath)) {
      loadEnvFile(envPath);
    }
  }
}

function loadEnvFile(envPath) {
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (!key || process.env[key] !== undefined) continue;

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function usage() {
  return [
    "Usage: node scripts/kaopu-check.mjs --question \"问题\"",
    "",
    "Environment variables:",
    "  KIMI_API_KEY DEEPSEEK_API_KEY GLM_API_KEY MINIMAX_API_KEY",
    "  Optional: *_BASE_URL, *_MODEL, *_TIMEOUT_MS, KAOPU_TIMEOUT_MS",
  ].join("\n");
}

function chatCompletionsUrl(baseUrl) {
  const trimmed = baseUrl.replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

function timeoutMs(provider) {
  const raw = process.env[provider.timeoutEnv] || process.env.KAOPU_TIMEOUT_MS;
  if (!raw) return DEFAULT_TIMEOUT_MS;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
}

async function callProvider(provider, question) {
  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) {
    return {
      provider: provider.label,
      status: "skipped",
      missingEnv: provider.apiKeyEnv,
      reason: `Missing ${provider.apiKeyEnv}`,
    };
  }

  const baseUrl = process.env[provider.baseUrlEnv] || provider.defaultBaseUrl;
  const model = process.env[provider.modelEnv] || provider.defaultModel;
  const temperature = readTemperature(provider);
  const controller = new AbortController();
  const timeout = timeoutMs(provider);
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(chatCompletionsUrl(baseUrl), {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        ...provider.extraBody,
        messages: [
          {
            role: "system",
            content:
              "你是严谨的查证助手。请用中文简明回答，明确结论、依据、风险或不确定点。不要编造来源。",
          },
          {
            role: "user",
            content: question,
          },
        ],
      }),
    });

    const text = await response.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { raw: text };
    }

    if (!response.ok) {
      return {
        provider: provider.label,
        model,
        status: "error",
        reason: `HTTP ${response.status}`,
        detail: summarizeError(payload),
      };
    }

    return {
      provider: provider.label,
      model,
      status: "ok",
      answer: payload?.choices?.[0]?.message?.content?.trim() || "",
    };
  } catch (error) {
    return {
      provider: provider.label,
      model,
      status: error.name === "AbortError" ? "timeout" : "error",
      reason:
        error.name === "AbortError"
          ? `Request timed out after ${timeout}ms`
          : error.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

function readTemperature(provider) {
  const raw = process.env[provider.temperatureEnv];
  if (!raw) return provider.defaultTemperature;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : provider.defaultTemperature;
}

function summarizeError(payload) {
  if (payload?.error?.message) return payload.error.message;
  if (payload?.message) return payload.message;
  if (typeof payload?.raw === "string") return payload.raw.slice(0, 500);
  return JSON.stringify(payload).slice(0, 500);
}

function summarizeResults(question, results) {
  const ok = results.filter((result) => result.status === "ok");
  const unavailable = results.filter((result) => result.status !== "ok");
  const skipped = results.filter((result) => result.status === "skipped");
  const setupRequired = skipped.length === results.length;

  return {
    question,
    checkedAt: new Date().toISOString(),
    setupRequired,
    missingEnv: skipped.map((result) => result.missingEnv).filter(Boolean),
    availableCount: ok.length,
    unavailableCount: unavailable.length,
    results,
    nextStep: setupRequired
      ? "Configure provider API keys in environment variables, plugin .env, ~/.kaopuskill.env, or KAOPU_ENV_FILE, then run again."
      : "Compare these answers with Codex's own answer. Focus on shared claims, direct conflicts, missing assumptions, and provider failures.",
  };
}

function readMockResults(raw) {
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("--mock must be a JSON array of provider results");
  }
  return parsed;
}

async function main() {
  loadLocalEnv();

  const args = parseArgs(process.argv);
  if (args.help) {
    console.log(usage());
    return;
  }
  if (!args.question.trim()) {
    throw new Error("Missing --question");
  }

  const mockResults = readMockResults(args.mock);
  const results =
    mockResults ??
    (await Promise.all(
      providers.map((provider) => callProvider(provider, args.question.trim())),
    ));

  console.log(JSON.stringify(summarizeResults(args.question.trim(), results), null, 2));
}

main().catch((error) => {
  console.error(error.message);
  console.error(usage());
  process.exit(1);
});
