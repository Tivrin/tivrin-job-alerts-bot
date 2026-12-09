#!/usr/bin/env node
/**
 * Tivrin Live Job Alerts Bot (Discord, Slack, Telegram & Generic Webhook)
 * Zero external dependencies — runs on Node.js 20+ via Docker, GitHub Actions,
 * Railway, Render, Fly.io, or local cron.
 *
 * Pulls live verified direct-employer roles from Tivrin's public JSON Feed
 * (https://tivrin.com/feeds/rss/<topic>.json) with seamless automatic fallback
 * to Tivrin's public Streamable HTTP MCP endpoint (https://tivrin.com/mcp/public).
 *
 * Environment variables:
 *   TIVRIN_TOPIC          remote | tech | ai-ml | finance | freshers | internships | gulf | global (default: remote)
 *   TIVRIN_SOURCE         auto | feed | mcp (default: auto)
 *   TIVRIN_QUERY          Optional keyword filter (e.g. "LLM", "FP&A", "Staff")
 *   TIVRIN_ONLY_WITH_PAY  Set to "1" to alert only roles with stated pay
 *   TIVRIN_LIMIT          Max alerts per run (default: 8, max: 20)
 *   TIVRIN_STATE_FILE     Path to dedup JSON file (default: .tivrin-seen.json; set "none" to disable)
 *   DISCORD_WEBHOOK_URL   Optional Discord webhook URL
 *   SLACK_WEBHOOK_URL     Optional Slack incoming webhook URL
 *   TELEGRAM_BOT_TOKEN    Optional Telegram Bot API token (requires TELEGRAM_CHAT_ID)
 *   TELEGRAM_CHAT_ID      Optional Telegram channel/group chat ID (e.g. @mychannel or -100...)
 *   GENERIC_WEBHOOK_URL   Optional generic JSON webhook URL (n8n, Zapier, Make, custom)
 */

import fs from "node:fs";
import path from "node:path";

const SITE = "https://tivrin.com";
const MCP_URL = `${SITE}/mcp/public`;
const USER_AGENT = "TivrinJobAlertsBot/1.0 (+https://github.com/Tivrin/tivrin-job-alerts-bot)";

export const FEED_TOPICS = ["remote", "tech", "ai-ml", "finance", "freshers", "internships", "gulf", "global"];
export const EXTRA_MCP_PRESETS = ["core-engineering", "healthcare-pharma", "apprenticeships"];
export const TOPICS = [...FEED_TOPICS, ...EXTRA_MCP_PRESETS];

const TOPIC_TO_MCP_ARGS = {
  remote: { country: "REMOTE", posted_within_days: 14 },
  tech: { field: "software", posted_within_days: 14 },
  "ai-ml": { field: "data-science", posted_within_days: 14 },
  finance: { field: "finance", posted_within_days: 14 },
  freshers: { experience_years: 0, posted_within_days: 14 },
  internships: { job_type: "Internship", posted_within_days: 30 },
  gulf: { country: "AE", posted_within_days: 14 },
  global: { posted_within_days: 14 },
  "core-engineering": { field: "mechanical", posted_within_days: 14 },
  "healthcare-pharma": { field: "pharma", posted_within_days: 14 },
  apprenticeships: { job_type: "Apprenticeship", posted_within_days: 30 },
};

export function parseConfig(argv = process.argv.slice(2), env = process.env) {
  const flags = new Set(argv);
  const getFlag = (name) => {
    const idx = argv.indexOf(name);
    return idx >= 0 && argv[idx + 1] ? argv[idx + 1] : null;
  };
  const topic = (getFlag("--topic") || env.TIVRIN_TOPIC || "remote").toLowerCase();
  if (!TOPICS.includes(topic)) {
    throw new Error(`Invalid topic "${topic}". Supported: ${TOPICS.join(", ")}`);
  }
  return {
    dryRun: flags.has("--dry-run"),
    watch: flags.has("--watch"),
    intervalSec: Math.max(300, Number(getFlag("--interval") || env.TIVRIN_INTERVAL_SEC || 3600)),
    topic,
    source: (getFlag("--source") || env.TIVRIN_SOURCE || "auto").toLowerCase(),
    query: (getFlag("--query") || env.TIVRIN_QUERY || "").trim(),
    onlyWithPay: flags.has("--only-pay") || env.TIVRIN_ONLY_WITH_PAY === "1",
    limit: Math.min(20, Math.max(1, Number(getFlag("--limit") || env.TIVRIN_LIMIT || 8))),
    stateFile: getFlag("--state") || env.TIVRIN_STATE_FILE || ".tivrin-seen.json",
    discordWebhook: env.DISCORD_WEBHOOK_URL || "",
    slackWebhook: env.SLACK_WEBHOOK_URL || "",
    telegramToken: env.TELEGRAM_BOT_TOKEN || "",
    telegramChatId: env.TELEGRAM_CHAT_ID || "",
    genericWebhook: env.GENERIC_WEBHOOK_URL || "",
  };
}

export async function fetchFromJsonFeed(topic) {
  const url = `${SITE}/feeds/rss/${topic}.json`;
  const res = await fetch(url, {
    headers: { Accept: "application/feed+json, application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`JSON Feed HTTP ${res.status}`);
  const feed = await res.json();
  const items = Array.isArray(feed?.items) ? feed.items : [];
  return items.map((it) => {
    const ext = it._tivrin || {};
    return {
      id: String(it.id || it.url),
      title: ext.title || it.title || "Open Role",
      employer: ext.company || it.authors?.[0]?.name || "Direct Employer",
      location: ext.location || "Global",
      pay: ext.pay || null,
      remote: Boolean(ext.remote),
      postedAt: it.date_published || null,
      url: it.url || `${SITE}/jobs`,
      source: "rss-json-feed",
    };
  });
}

export async function fetchFromMcp(topic, query, limit) {
  const base = TOPIC_TO_MCP_ARGS[topic] || TOPIC_TO_MCP_ARGS.global;
  const args = { ...base, limit: Math.min(25, Math.max(limit * 2, 12)) };
  if (query) args.query = query;

  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "User-Agent": USER_AGENT,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name: "search_jobs", arguments: args },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`MCP HTTP ${res.status}`);
  const data = await res.json();
  const jobs = data?.result?.structuredContent?.jobs || [];
  return jobs.map((j) => ({
    id: `mcp-${j.job_id}`,
    title: j.title || "Open Role",
    employer: j.employer || "Direct Employer",
    location: j.location || j.country || "Global",
    pay: j.pay || null,
    remote: j.work_mode === "Remote" || j.country === "REMOTE",
    postedAt: j.posted_on || null,
    url: `${SITE}/c/ai/${j.job_id}`,
    source: "mcp-public",
  }));
}

export async function fetchLiveJobs(cfg) {
  let jobs = [];
  const hasJsonFeed = FEED_TOPICS.includes(cfg.topic);
  if (hasJsonFeed && (cfg.source === "feed" || cfg.source === "auto")) {
    try {
      jobs = await fetchFromJsonFeed(cfg.topic);
    } catch (err) {
      if (cfg.source === "feed") throw err;
    }
  }
  if (!jobs.length && (cfg.source === "mcp" || cfg.source === "auto" || !hasJsonFeed)) {
    jobs = await fetchFromMcp(cfg.topic, cfg.query, cfg.limit);
  }

  let filtered = jobs;
  if (cfg.query) {
    const q = cfg.query.toLowerCase();
    filtered = filtered.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.employer.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q)
    );
  }
  if (cfg.onlyWithPay) {
    filtered = filtered.filter((j) => Boolean(j.pay));
  }
  return filtered;
}

export function loadSeen(stateFile) {
  if (!stateFile || stateFile === "none") return new Set();
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile, "utf8"));
    return new Set(Array.isArray(raw?.seen) ? raw.seen : []);
  } catch {
    return new Set();
  }
}

export function saveSeen(stateFile, seenSet) {
  if (!stateFile || stateFile === "none") return;
  const trimmed = [...seenSet].slice(-1000);
  fs.mkdirSync(path.dirname(path.resolve(stateFile)), { recursive: true });
  fs.writeFileSync(
    stateFile,
    JSON.stringify({ updated_at: new Date().toISOString(), seen: trimmed }, null, 2) + "\n",
    "utf8"
  );
}

export function buildDiscordPayload(topic, jobs) {
  return {
    username: "Tivrin Job Alerts",
    embeds: [
      {
        title: `Live Verified Jobs — ${topic.toUpperCase()}`,
        url: `${SITE}/jobs`,
        color: 16436245,
        description: `Fresh direct career-site roles via **Tivrin** (500,000+ verified direct-employer roles across 34,000+ employers in 28 global markets).`,
        fields: jobs.slice(0, 10).map((j) => ({
          name: `${j.employer} — ${j.title}`.slice(0, 256),
          value: `${j.location}${j.pay ? ` · **${j.pay}**` : ""} · [Apply in 1 Click](${j.url})`.slice(0, 1024),
        })),
        footer: { text: "Tivrin · 1-Click Auto-Apply Extension: tivrin.com/extension" },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export function buildSlackPayload(topic, jobs) {
  return {
    text: `Live Verified ${topic.toUpperCase()} Jobs via Tivrin`,
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: `Live Verified Jobs (${topic.toUpperCase()}) — Tivrin` },
      },
      ...jobs.map((j) => ({
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${j.employer}* — <${j.url}|${j.title}>\n${j.location}${j.pay ? ` · *${j.pay}*` : ""}`,
        },
      })),
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "Synced from direct employer career sites via <https://tivrin.com|Tivrin> · <https://tivrin.com/extension|1-Click Auto-Apply Extension>",
          },
        ],
      },
    ],
  };
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildTelegramHtml(topic, jobs) {
  const lines = [
    `<b>Live Verified Jobs — ${escapeHtml(topic.toUpperCase())}</b>`,
    "",
    ...jobs.map((j, i) => {
      const pay = j.pay ? ` · <b>${escapeHtml(j.pay)}</b>` : "";
      return `${i + 1}. <b>${escapeHtml(j.employer)}</b> — <a href="${j.url}">${escapeHtml(j.title)}</a>\n   ${escapeHtml(j.location)}${pay}`;
    }),
    "",
    `Apply in 1 click: <a href="${SITE}/extension">AI Job Copilot by Tivrin</a>`,
  ];
  return lines.join("\n");
}

async function postJson(url, body, label) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": USER_AGENT },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
}

export async function runOnce(cfg) {
  const seen = loadSeen(cfg.stateFile);
  const all = await fetchLiveJobs(cfg);
  const fresh = all.filter((j) => !seen.has(j.id)).slice(0, cfg.limit);

  if (!fresh.length) {
    return { sent: 0, source: all[0]?.source || cfg.source, message: "No unseen matching roles." };
  }

  const payloads = {
    discord: buildDiscordPayload(cfg.topic, fresh),
    slack: buildSlackPayload(cfg.topic, fresh),
    telegramHtml: buildTelegramHtml(cfg.topic, fresh),
    webhook: { topic: cfg.topic, generated_at: new Date().toISOString(), count: fresh.length, jobs: fresh },
  };

  const hasTarget = Boolean(
    cfg.discordWebhook || cfg.slackWebhook || (cfg.telegramToken && cfg.telegramChatId) || cfg.genericWebhook
  );

  if (cfg.dryRun || !hasTarget) {
    return { dry_run: true, count: fresh.length, source: fresh[0].source, payloads };
  }

  const delivered = [];
  if (cfg.discordWebhook) {
    await postJson(cfg.discordWebhook, payloads.discord, "Discord");
    delivered.push("discord");
  }
  if (cfg.slackWebhook) {
    await postJson(cfg.slackWebhook, payloads.slack, "Slack");
    delivered.push("slack");
  }
  if (cfg.telegramToken && cfg.telegramChatId) {
    await postJson(
      `https://api.telegram.org/bot${cfg.telegramToken}/sendMessage`,
      { chat_id: cfg.telegramChatId, text: payloads.telegramHtml, parse_mode: "HTML", disable_web_page_preview: true },
      "Telegram"
    );
    delivered.push("telegram");
  }
  if (cfg.genericWebhook) {
    await postJson(cfg.genericWebhook, payloads.webhook, "Generic Webhook");
    delivered.push("webhook");
  }

  for (const j of fresh) seen.add(j.id);
  saveSeen(cfg.stateFile, seen);
  return { sent: fresh.length, source: fresh[0].source, delivered };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const cfg = parseConfig();
  if (cfg.watch) {
    console.log(`Starting Tivrin Job Alerts Bot in watch mode (topic=${cfg.topic}, interval=${cfg.intervalSec}s)...`);
    const tick = async () => {
      try {
        const res = await runOnce(cfg);
        console.log(JSON.stringify(res));
      } catch (err) {
        console.error("Tick failed:", err.message);
      }
    };
    await tick();
    setInterval(tick, cfg.intervalSec * 1000);
  } else {
    runOnce(cfg)
      .then((res) => console.log(JSON.stringify(res, null, 2)))
      .catch((err) => {
        console.error("Alert bot failed:", err);
        process.exit(1);
      });
  }
}
