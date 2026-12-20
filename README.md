# GitHub Trending for Home Assistant

[![Tests](https://github.com/JHKNcz/ha-github-trending/actions/workflows/tests.yml/badge.svg)](https://github.com/JHKNcz/ha-github-trending/actions/workflows/tests.yml)
[![Validate](https://github.com/JHKNcz/ha-github-trending/actions/workflows/validate.yml/badge.svg)](https://github.com/JHKNcz/ha-github-trending/actions/workflows/validate.yml)
[![Release](https://img.shields.io/github/v/release/JHKNcz/ha-github-trending)](https://github.com/JHKNcz/ha-github-trending/releases)
[![License: MIT](https://img.shields.io/github/license/JHKNcz/ha-github-trending)](LICENSE)
![Home Assistant 2024.12+](https://img.shields.io/badge/Home%20Assistant-2024.12%2B-blue)

See what is hot on GitHub without leaving your dashboard: three sensors with the
trending repositories of **yesterday**, the **last 7 days** and the **last 30
days**, plus a card whose window switcher lives inside the card.

No account, no token, no YAML required.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshot-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshot-light.png">
  <img src="assets/screenshot-light.png" alt="GitHub Trending card">
</picture>

## What you get

- A device **GitHub Trending** with three sensors:
  - `sensor.github_trending_daily` — trending yesterday
  - `sensor.github_trending_weekly` — trending over the last 7 days
  - `sensor.github_trending_monthly` — trending over the last 30 days
- Each sensor's state is the top repository of its window (`owner/name`); the
  full list is in the `repos` attribute, together with `updated`, `count`,
  `stale` and `error`.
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

## How it works

GitHub has no official trending API, so the integration reads the public page
`github.com/trending?since=daily|weekly|monthly` — three requests per update,
with an honest `User-Agent` identifying the integration. Nothing is sent
anywhere else and no credentials are involved.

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

No credentials, no telemetry; the only network calls go to `github.com/trending`.
See [SECURITY.md](SECURITY.md).

## License

MIT
