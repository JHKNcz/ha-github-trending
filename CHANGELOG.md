# Changelog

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
