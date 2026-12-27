# Security

## What this integration does

- Makes **outbound HTTPS GET** requests to `github.com/trending?since=daily|weekly|monthly`
  (three per update, default every 6 hours) with a `User-Agent` that names the
  integration and its version.
- Makes **outbound HTTPS GET** requests to `api.github.com/search/repositories`
  for batched repository topic lookups (successful lookups are cached in
  memory for 7 days; failed batches are retried on the next update) and on
  demand when the card's topic filter calls `github_trending.search_topic`.
  These requests use a 10-second timeout and the same honest `User-Agent`.
- Keeps topic lookup and topic search caches in memory only (7 days and 15
  minutes respectively); nothing is written to disk.
- Serves one bundled JavaScript file from `/api/github_trending/frontend/` and
  registers it as a frontend module so the card loads with the integration.
- Reads the entity registry (`config/entity_registry/list_for_display`) in the
  browser to find its own sensors.

## What it does not do

- No account, cookie or credential is required. An optional GitHub token can be
  stored in the config entry (options); it is sent only to `api.github.com` in
  an `Authorization` header, is never logged, and is retried anonymously once
  if GitHub rejects it (401/403).
- No telemetry, no analytics, no third-party services, no inbound endpoints.
- No `eval`, no `innerHTML`, no dynamic code loading.
- Nothing is written outside Home Assistant's own state and the integration's
  attributes.

## Data that leaves your instance

Only the HTTP requests above. They contain no user data — the URL, the
`User-Agent`, and standard headers. If you configured a GitHub token, it is
included only in requests to `api.github.com` and never logged.

## Reporting a vulnerability

Open a regular issue on GitHub with a description of the problem — do not
include sensitive details (tokens, personal entity ids, full logs) in a public
issue. If the repository offers private vulnerability reporting
(Security → Report a vulnerability), use that instead. Please include the
integration version (`manifest.json`) and what you observed.

## Supported versions

Only the latest release is supported. The integration is a thin scraper; a fix
is normally a new release.
