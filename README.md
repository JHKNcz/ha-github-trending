# GitHub Trending for Home Assistant

[![Tests](https://github.com/JHKNcz/ha-github-trending/actions/workflows/tests.yml/badge.svg)](https://github.com/JHKNcz/ha-github-trending/actions/workflows/tests.yml)
[![Validate](https://github.com/JHKNcz/ha-github-trending/actions/workflows/validate.yml/badge.svg)](https://github.com/JHKNcz/ha-github-trending/actions/workflows/validate.yml)
[![Release](https://img.shields.io/github/v/release/JHKNcz/ha-github-trending)](https://github.com/JHKNcz/ha-github-trending/releases)
[![License: MIT](https://img.shields.io/github/license/JHKNcz/ha-github-trending)](LICENSE)
![Home Assistant 2024.12+](https://img.shields.io/badge/Home%20Assistant-2024.12%2B-blue)

See what is hot on GitHub without leaving your dashboard: three sensors with the
trending repositories of **yesterday**, the **last 7 days** and the **last 30
days**, plus a card whose window switcher lives inside the card.

No account required; an optional GitHub token only raises GitHub API rate
limits. No YAML required.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshot-dark.png">
  <img src="assets/screenshot-light.png" alt="GitHub Trending card listing ten repositories with star counts, daily deltas and languages">
</picture>

## What you get

- A device **GitHub Trending** with three sensors:
  - `sensor.github_trending_daily` — trending yesterday
  - `sensor.github_trending_weekly` — trending over the last 7 days
  - `sensor.github_trending_monthly` — trending over the last 30 days
- Each sensor's state is the top repository of its window (`owner/name`); the
  full list is in the `repos` attribute, together with `updated`, `count`,
  `stale` and `error`. Every repository in `repos` also carries `topics` (up
  to 10 GitHub topic names) for the card's topic filter.
- A Lovelace card **GitHub Trending Card** that is installed together with the
  integration.

## Installation

### HACS (custom repository)

1. HACS → three dots → **Custom repositories**.
2. Add `https://github.com/JHKNcz/ha-github-trending`, category **Integration**.
3. Install **GitHub Trending**, then restart Home Assistant.
4. **Settings → Devices & services → Add integration → GitHub Trending.**

> **Home Assistant Marketplace:** the integration is pending inclusion in the
> official Marketplace catalog. Until it is accepted there, use the HACS custom
> repository above — it is the same code and updates.

### Manual

Copy `custom_components/github_trending` into your Home Assistant `config`
folder and restart, then add the integration as above.

## Adding the card

```yaml
type: custom:github-trending-card
title: GitHub Trending
count: 10
default_window: daily
```

Card options:

| option | default | meaning |
| --- | --- | --- |
| `title` | `GitHub Trending` | card header |
| `count` | `10` | how many repositories to show |
| `default_window` | `daily` | `daily`, `weekly` or `monthly` |
| `daily_entity` / `weekly_entity` / `monthly_entity` | auto | pin a sensor if you renamed it |

The card finds the sensors through the entity registry, so renaming them or
running Home Assistant in another language does not break it.

## Options

Change them under **Settings → Devices & services → GitHub Trending →
Configure**:

- **Repositories per window** — 1 to 25 (default 10).
- **Update interval (hours)** — 1 to 24 (default 6).
- **GitHub token (optional)** — raises GitHub API rate limits (10 requests/min
  anonymous, 30 requests/min with a token). It is stored in the config entry,
  sent only to `api.github.com`, and never logged. Leave it empty for
  anonymous access; if GitHub rejects the token (401/403), the integration
  retries anonymously once.

## Topic filter

The card has a topic filter above the repository list:

- **Chips** — `AI` (`ai`) and `Home Assistant` (`home-assistant`) presets come
  first, followed by up to 8 of the most frequent topics in the current
  window (presets are not repeated there). Click a chip to toggle the filter.
- **Free-text input** — the local list filters immediately; the fallback
  search waits for a 400 ms pause in typing. While the pause is armed and
  while the search runs, the card shows `Searching GitHub…`. The text is
  normalized to a lowercase hyphenated topic (`#AI` → `ai`,
  `home assistant` → `home-assistant`, `ai_agents` → `ai-agents`); input that
  normalizes to an invalid topic shows `Invalid topic` and makes no request.
  An empty input shows the normal window list.
- **Local matching** — a repository matches when one of its `topics` equals
  the filter or starts with the filter followed by `-` (case-insensitive;
  for example `ai` matches `ai` and `ai-agents`).
- **Narrow-topic fallback** — when fewer than 3 repositories match locally,
  the card calls the `github_trending.search_topic` service for the current
  window and merges the results with the local matches (capped at the card's
  `count`). The service searches `topic:<topic> pushed:>=<window>` sorted by
  stars — repositories active in the last day / 7 days / 30 days — widens
  daily → weekly → monthly when a search comes back empty, and caches results
  in memory for 15 minutes. The card keeps no result cache and drops stale
  responses when you type or switch windows.

The service can also be called from automations or scripts:

```yaml
action: github_trending.search_topic
data:
  topic: ai
  window: weekly
  count: 10
response_variable: result
```

`topic` is required; `window` is `daily` (default), `weekly` or `monthly`;
`count` is 1–25 (default: your configured repositories per window). The
response is `{repos, window_used, updated}`. An invalid topic is rejected by
the schema, and a GitHub failure raises an error.

GitHub Search rate limits apply: **10 requests/min anonymous** and **30
requests/min with a configured token**. Topic lookups are batched and cached
for 7 days, and topic search results are cached for 15 minutes, so normal use
stays well below the limits. When GitHub does report a rate limit, further
searches wait for the reset and the card says how many seconds to wait.

## How it works

GitHub has no official trending API, so the integration reads the public page
`github.com/trending?since=daily|weekly|monthly` — three requests per update,
with an honest `User-Agent` identifying the integration. Repository topics
come from the GitHub Search API (`api.github.com/search/repositories`), fetched
in batches per update and cached in memory for 7 days (up to 500 repositories);
failed batches are skipped, leaving `topics: []` without affecting the
trending windows. The only other network calls are on-demand topic searches
from the card. An optional GitHub token is sent only to `api.github.com`.

Because this is scraped HTML, the integration fails loudly instead of showing
wrong numbers: if GitHub changes its markup, the affected window reports an
error (and the card says so) rather than showing an empty or half-parsed list.
The fix is usually a new release.

Data is raw in the attributes (`stars` and `today` as integers, descriptions as
text) and is formatted by the card according to your language.

## Supported Home Assistant

Home Assistant **2024.12** or newer (see `hacs.json`). Tested on Home
Assistant 2026.12.

## Troubleshooting

- **Card says "integration not found"** — install the integration and reload the
  browser page.
- **Card says "No data yet"** — the first update has not finished; wait a minute
  or check the integration's log.
- **A window reports an error** — GitHub changed something or blocked the
  request. Check the log; a new release normally fixes it.
- **Sensors show `stale: true`** — the last update failed and the sensor is
  showing the previous data.
- **Marketplace does not list it yet** — the listing is pending; install through
  the HACS custom repository instead.
- **Topic search says "rate limit reached"** — wait for the number of seconds
  shown, or add a GitHub token under Configure; anonymous GitHub Search allows
  10 requests/min, a token 30 requests/min.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). In short:

```bash
uv sync                     # Python tests (pytest-homeassistant-custom-component)
uv run pytest -q
npm ci                      # card tests and build
npm run typecheck && npx vitest run && npm run build
```

The card bundle in `custom_components/github_trending/frontend/` is committed;
CI fails if it does not match `src/card`.

## Security

No account or telemetry is required. Network calls go only to `github.com`
(trending pages) and `api.github.com` (GitHub Search); an optional token is
sent only to `api.github.com` and never logged. See [SECURITY.md](SECURITY.md).

## License

MIT
