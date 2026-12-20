# Changelog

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
