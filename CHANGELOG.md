# Changelog

## 0.2.2

- Fix: removing the integration and adding it again without restarting Home
  Assistant no longer fails; the static card path is registered once per Home
  Assistant run and the card URL is added on setup when missing.

## 0.2.1

- Fix: changing options (repositories per window, update interval, GitHub token)
  now reloads the config entry so the new settings take effect immediately.

## 0.2.0

- Card: topic filter with chips (`AI` and `Home Assistant` presets, then up to
  8 most frequent topics in the current window) and a free-text input with
  400 ms debounce; matches exact topics or `q-` prefixes locally from the new
  `topics` attribute.
- Card: when fewer than 3 repositories match locally, it calls the new
  `github_trending.search_topic` service and shows the merged results.
- Sensors: every repository in the `repos` attribute now carries `topics`
  (up to 10), fetched in batches from GitHub Search and cached in memory for
  7 days. Topic lookup failures are non-fatal and never break the trending
  windows.
- New service `github_trending.search_topic` with `topic`, `window` (default
  `daily`) and `count` (1–25): searches `topic:<topic> pushed:>=<window>`
  sorted by stars (recently active repositories), widens daily → weekly →
  monthly when empty, caches results for 15 minutes in memory, and returns
  `{repos, window_used, updated}`.
- Card: shows `Searching GitHub…` during the input debounce pause instead of
  a false "No repositories match"; rate-limit responses show a friendly retry
  time and pause further searches until the reset.
- Options: optional GitHub token raises GitHub Search rate limits (anonymous
  10 requests/min, token 30 requests/min); on 401/403 the token is retried
  anonymously once and never logged.

## 0.1.7

- Card: star gold now passes WCAG AA on light themes (`#96700a`) and stays
  bright on dark themes (`#f5c518`); a custom theme can override it with
  `--github-trending-star-color`. Screenshots now use the English locale.

## 0.1.6

- Card: star counts are gold (`light-dark()` — darker gold on light themes,
  bright gold on dark themes); README screenshots regenerated for both themes.

## 0.1.5

- README screenshot: light and dark variants chosen with `prefers-color-scheme`.

## 0.1.4

- Fix `hacs.json`: the minimum Home Assistant version is 2024.12.0, not 2024.6.0
  (`StaticPathConfig` needs 2024.7, `DataUpdateCoordinator(config_entry=...)`
  needs 2024.11, and `OptionsFlow.config_entry` used by the options flow needs
  2024.12).
- README: screenshot, badges, HACS custom repository as the primary install path.
- GitHub issue templates and CONTRIBUTING.md.

## 0.1.3

- Fix: the card's window switcher did nothing — the reactive properties were
  declared as class fields, which shadowed Lit's accessors. They are now
  `declare`d and initialised in the constructor.

## 0.1.2

- Manifest keys sorted alphabetically (Hassfest).

## 0.1.1

- HACS validation: `issue_tracker` in the manifest, brand icons, repository topics.

## 0.1.0

- First release.
- Three sensors (daily / weekly / monthly) fed by `github.com/trending`.
- Custom Lovelace card with an in-card window switcher, installed with the
  integration.
- Config and options flow: repositories per window, update interval.
- English and Czech translations.
