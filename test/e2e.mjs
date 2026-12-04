#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  TOPICS,
  parseConfig,
  runOnce,
  buildDiscordPayload,
  buildSlackPayload,
  buildTelegramHtml,
  loadSeen,
  saveSeen,
} from "../src/bot.mjs";

async function main() {
  assert.equal(TOPICS.length, 11);
  const cfg = parseConfig(["--dry-run", "--topic", "remote", "--limit", "3", "--state", "none"], {});
  assert.equal(cfg.dryRun, true);
  assert.equal(cfg.topic, "remote");

  // Test live runOnce in dry-run mode (uses live JSON Feed when available, or seamless MCP fallback)
  const res = await runOnce(cfg);
  assert.equal(res.dry_run, true);
  assert.ok(res.count >= 1, `Expected >=1 live job, got ${res.count}`);
  assert.ok(res.payloads.discord.embeds[0].fields.length >= 1, "Discord embed fields populated");
  assert.ok(res.payloads.slack.blocks.length >= 3, "Slack Block Kit blocks populated");
  assert.ok(res.payloads.telegramHtml.includes("Live Verified Jobs"), "Telegram HTML formatted");
  assert.equal(res.payloads.webhook.jobs.length, res.count);
  console.log(`PASS: live --dry-run fetched ${res.count} roles via ${res.source}`);

  // Test deduplication state persistence
  const tmpState = path.join(os.tmpdir(), `tivrin-bot-test-${Date.now()}.json`);
  saveSeen(tmpState, new Set(["job-1", "job-2"]));
  const reloaded = loadSeen(tmpState);
  assert.equal(reloaded.has("job-1"), true);
  assert.equal(reloaded.has("job-2"), true);
  fs.rmSync(tmpState, { force: true });
  console.log("PASS: deduplication state persistence verified");

  // Test payload formatters directly
  const sample = [{ id: "1", title: "AI Engineer", employer: "Acme", location: "Remote", pay: "$180k/yr", url: "https://tivrin.com/jobs" }];
  assert.equal(buildDiscordPayload("ai-ml", sample).embeds[0].fields[0].name, "Acme — AI Engineer");
  assert.ok(buildSlackPayload("ai-ml", sample).blocks[1].text.text.includes("$180k/yr"));
  assert.ok(buildTelegramHtml("ai-ml", sample).includes("<b>Acme</b>"));
  console.log("PASS: Discord, Slack & Telegram formatters verified");

  console.log("ALL E2E CHECKS PASSED.");
}

main().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});
