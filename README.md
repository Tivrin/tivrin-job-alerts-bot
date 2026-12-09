<div align="center">

<a href="https://tivrin.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-white-2400.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-2400.png" />
    <img alt="Tivrin Job Alerts Bot" src="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-on-ink-2400.png" width="220" />
  </picture>
</a>

# Tivrin Job Alerts Bot

**Zero-dependency Discord, Slack, Telegram & Webhook live job-alert bot powered by Tivrin's public RSS/JSON feeds and Streamable HTTP MCP server.**

Stream fresh, verified direct-employer roles from [**Tivrin**](https://tivrin.com) (**500,000+ verified direct-employer roles across 34,000+ employers in 28 global markets**) straight into your developer community, campus Discord, Slack workspace, Telegram channel, or n8n/Zapier automation — zero Tivrin API key required.

<p>
  <a href="https://github.com/Tivrin/tivrin-job-alerts-bot/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Tivrin/tivrin-job-alerts-bot/ci.yml?label=Live%20E2E%20CI&style=for-the-badge" alt="CI Status" /></a>
  <a href="https://tivrin.com/widgets"><img src="https://img.shields.io/badge/Live_Feeds-RSS_%7C_Atom_%7C_JSON-111111?style=for-the-badge&logoColor=FACC15" alt="RSS Atom JSON Feeds" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16a34a?style=for-the-badge" alt="MIT License" /></a>
</p>

</div>

---

## Features

- **Zero External Dependencies:** Pure Node.js 20+ ESM — installs instantly with zero `npm install` bloat.
- **Dual Live Data Sources (Zero Auth):** Pulls directly from Tivrin's public JSON Feed (`https://tivrin.com/feeds/rss/<topic>.json`) with seamless fallback to Tivrin's public Streamable HTTP MCP server ([`https://tivrin.com/mcp/public`](https://tivrin.com/mcp/public)).
- **11 Built-In Topics & Presets:** All 8 RSS/JSON feeds (`remote`, `tech`, `ai-ml`, `finance`, `freshers`, `internships`, `gulf`, `global`) PLUS 3 high-transparency MCP presets (`core-engineering`, `healthcare-pharma`, `apprenticeships`), with optional keyword (`TIVRIN_QUERY`) and stated-pay-only (`TIVRIN_ONLY_WITH_PAY=1`) filtering.
- **4 Output Targets Simultaneously:** Discord Rich Embeds, Slack Block Kit, Telegram Bot HTML, and Generic JSON Webhooks (n8n, Make, Zapier, custom APIs).
- **Built-In Deduplication:** Persists seen job IDs in `.tivrin-seen.json` so your community never receives duplicate alerts.
- **Deploy Anywhere in 60 Seconds:** GitHub Actions (zero servers), Docker / Docker Compose, Railway, Render, Fly.io, or local cron.

---

## Quick Start (30 Seconds)

```bash
git clone https://github.com/Tivrin/tivrin-job-alerts-bot.git
cd tivrin-job-alerts-bot

# Preview live formatted alerts without posting anywhere
node src/bot.mjs --dry-run --topic ai-ml --limit 5

# Post to Discord
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..." TIVRIN_TOPIC=remote node src/bot.mjs

# Post to Slack
SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..." TIVRIN_TOPIC=tech node src/bot.mjs

# Post to Telegram
TELEGRAM_BOT_TOKEN="123456:ABC..." TELEGRAM_CHAT_ID="@yourchannel" TIVRIN_TOPIC=internships node src/bot.mjs

# Run continuously (Docker or VPS daemon mode, polls every hour)
DISCORD_WEBHOOK_URL="..." node src/bot.mjs --watch --interval 3600
```

---

## 1-Click Deployment Options

### 1. GitHub Actions (Zero Infrastructure)
1. **Fork** this repository.
2. Add any combination of `DISCORD_WEBHOOK_URL`, `SLACK_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`, or `GENERIC_WEBHOOK_URL` under **Settings -> Secrets and variables -> Actions**.
3. Enable the bundled workflow [`.github/workflows/job-alerts-template.yml`](.github/workflows/job-alerts-template.yml) — runs automatically on weekdays at `09:00 UTC` (or customize the cron and `TIVRIN_TOPIC`).

### 2. Docker / Docker Compose
```bash
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..." \
TIVRIN_TOPIC=remote \
docker compose up -d
```

### 3. Railway / Render / Fly.io
- Point a new service at this repo (`Dockerfile` is auto-detected).
- Set `DISCORD_WEBHOOK_URL` (or `SLACK_WEBHOOK_URL` / `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) and `TIVRIN_TOPIC`.
- Done — fresh verified career-site alerts stream automatically.

---

## Live Public RSS, Atom & JSON Feeds

Subscribe directly in Slack (`/feed subscribe`), Feedly, Inoreader, or any RSS client:

| Topic | RSS 2.0 | Atom 1.0 | JSON Feed 1.1 |
| :--- | :--- | :--- | :--- |
| **Global Remote** | `https://tivrin.com/feeds/rss/remote` | `https://tivrin.com/feeds/rss/remote.atom` | `https://tivrin.com/feeds/rss/remote.json` |
| **Tech & Engineering** | `https://tivrin.com/feeds/rss/tech` | `https://tivrin.com/feeds/rss/tech.atom` | `https://tivrin.com/feeds/rss/tech.json` |
| **AI / ML & Data** | `https://tivrin.com/feeds/rss/ai-ml` | `https://tivrin.com/feeds/rss/ai-ml.atom` | `https://tivrin.com/feeds/rss/ai-ml.json` |
| **Finance & Consulting** | `https://tivrin.com/feeds/rss/finance` | `https://tivrin.com/feeds/rss/finance.atom` | `https://tivrin.com/feeds/rss/finance.json` |
| **Freshers & Grads** | `https://tivrin.com/feeds/rss/freshers` | `https://tivrin.com/feeds/rss/freshers.atom` | `https://tivrin.com/feeds/rss/freshers.json` |
| **Internships** | `https://tivrin.com/feeds/rss/internships` | `https://tivrin.com/feeds/rss/internships.atom` | `https://tivrin.com/feeds/rss/internships.json` |
| **Gulf / UAE / GCC** | `https://tivrin.com/feeds/rss/gulf` | `https://tivrin.com/feeds/rss/gulf.atom` | `https://tivrin.com/feeds/rss/gulf.json` |
| **Global All Roles** | `https://tivrin.com/feeds/rss/global` | `https://tivrin.com/feeds/rss/global.atom` | `https://tivrin.com/feeds/rss/global.json` |

---

## Configuration Reference

| Variable / Flag | Default | Description |
| :--- | :--- | :--- |
| `TIVRIN_TOPIC` / `--topic` | `remote` | `remote`, `tech`, `ai-ml`, `finance`, `freshers`, `internships`, `gulf`, `global`, `core-engineering`, `healthcare-pharma`, or `apprenticeships` |
| `TIVRIN_QUERY` / `--query` | *(empty)* | Optional keyword filter (e.g. `LLM`, `Staff`, `FP&A`, `Dubai`) |
| `TIVRIN_ONLY_WITH_PAY` / `--only-pay` | `0` | Set `1` to send only roles displaying employer-stated compensation |
| `TIVRIN_LIMIT` / `--limit` | `8` | Max alerts per run (`1`–`20`) |
| `TIVRIN_SOURCE` / `--source` | `auto` | `auto` (JSON Feed with MCP fallback), `feed`, or `mcp` |
| `TIVRIN_STATE_FILE` / `--state` | `.tivrin-seen.json` | Deduplication state file path (`none` disables state) |
| `TIVRIN_INTERVAL_SEC` / `--interval` | `3600` | Poll interval in seconds when running with `--watch` |

---

## Built by Tivrin

- **Website:** [tivrin.com](https://tivrin.com) · **Embeddable Widgets & Feeds:** [tivrin.com/widgets](https://tivrin.com/widgets) · **2026 Hiring Pulse Report:** [tivrin.com/reports/hiring-pulse-2026](https://tivrin.com/reports/hiring-pulse-2026)
- **1-Click Auto-Apply Extension & Apps:** [Browser Extension](https://tivrin.com/extension) · [Download Desktop & Mobile Apps](https://tivrin.com/download) · [Chrome Web Store](https://chromewebstore.google.com/detail/ai-job-copilot-by-tivrin/lgbahmiopiikenffpkiddgokmfojeljo)
- **More Open Source:** [Tivrin MCP Server](https://github.com/Tivrin/tivrin-mcp-server) · [Tivrin Embed Widgets](https://github.com/Tivrin/tivrin-embed-widgets) · [Global Salary Benchmarks 2026](https://github.com/Tivrin/global-salary-benchmarks-2026)


## Tivrin Live Tools & Feeds (`500,000+` Verified Roles · `28` Markets)

- **100%-Remote Global Jobs XML Feed (`10,700+` roles):** [`https://tivrin.com/feeds/generic-remote.xml`](https://tivrin.com/feeds/generic-remote.xml)
- **Global Visa Sponsor & Eligibility Checker:** [tivrin.com/tools/visa-checker](https://tivrin.com/tools/visa-checker)
- **ATS Resume vs JD Match:** [tivrin.com/tools/jd-match](https://tivrin.com/tools/jd-match)
- **Global Offer Compare:** [tivrin.com/tools/offer-compare](https://tivrin.com/tools/offer-compare)
- **ATS Resume Score:** [tivrin.com/tools/resume-score](https://tivrin.com/tools/resume-score)
- **MCP Server (`tivrin-mcp-server 1.3.1`, 9 Tools):** [Connector Docs](https://tivrin.com/connector) (`npx -y github:Tivrin/tivrin-mcp-server` or `https://tivrin.com/mcp/public`)

MIT License © 2026 [Tivrin](https://tivrin.com)
