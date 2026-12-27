# Contributing

Thanks for taking a look! Issues and pull requests are welcome.

## Requirements

- Python **3.14.2+** with [uv](https://docs.astral.sh/uv/) (the pinned
  `pytest-homeassistant-custom-component` requires it)
- Node **22** with npm

## Development setup

```bash
uv sync        # Python test dependencies
npm ci         # card dependencies
```

## Checks

Run the same checks as CI before opening a pull request:

```bash
uv run ruff check .
uv run pytest -q
npm run typecheck
npx vitest run
npm run build
git diff --exit-code custom_components/github_trending/frontend
```

The last command makes sure the committed card bundle matches `src/card/`.
Never edit `custom_components/github_trending/frontend/github-trending-card.js`
by hand — change `src/card/` and run `npm run build`.

## Project layout

- `custom_components/github_trending/` — the integration
  - `parser.py` — pure HTML parsing (no network, no Home Assistant imports)
  - `fetcher.py` — HTTP fetching of the three trending pages
  - `github_api.py` — shared GitHub Search API client (timeout, User-Agent, optional token)
  - `topics.py` — batched repository topic lookups and in-memory topic cache
  - `services.py` — `github_trending.search_topic` service and result cache
  - `coordinator.py` — polling and per-window error / stale state
  - `sensor.py` — the three sensors
  - `config_flow.py` — setup and options flow
  - `__init__.py` — setup, static card path and frontend resource
  - `frontend/` — the built card bundle
- `src/card/` — card source (TypeScript + Lit)
- `tests/` — pytest suite
- `.github/workflows/` — Hassfest + HACS action, pytest, card build

## Pull requests

- Keep changes focused; add a test for behavior changes.
- Write commit messages in the imperative: `fix: ...`, `feat: ...`, `docs: ...`.
- Do not add runtime dependencies — the integration uses only Home Assistant
  APIs (including its shared aiohttp client session) and the standard library.
- Never include personal data (entity ids from your instance, screenshots of
  your dashboard, tokens) in tests, issues or pull requests.

## Releases

Maintainer steps:

1. Update `version` in `custom_components/github_trending/manifest.json` and
   `package.json`, add a `CHANGELOG.md` entry.
2. Push to `main` and wait for the `Validate` workflow to pass.
3. Tag `vX.Y.Z` and create a GitHub release.
