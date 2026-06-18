#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const scriptPath = join(scriptDir, "kaopu-check.mjs");

const mock = JSON.stringify([
  {
    provider: "Kimi",
    model: "kimi-k2.6",
    status: "ok",
    answer: "结论一致。",
  },
  {
    provider: "DeepSeek",
    model: "deepseek-chat",
    status: "timeout",
    reason: "Request timed out after 10ms",
  },
]);

const output = execFileSync(
  process.execPath,
  [scriptPath, "--question", "测试问题", "--mock", mock],
  {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
    },
  },
);

const result = JSON.parse(output);
assert.equal(result.question, "测试问题");
assert.equal(result.availableCount, 1);
assert.equal(result.unavailableCount, 1);
assert.equal(result.results[0].provider, "Kimi");
assert.equal(result.results[1].status, "timeout");
assert.ok(result.nextStep.includes("Compare"));

console.log("kaopu-check test passed");
