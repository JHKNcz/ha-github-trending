# Security

## What this integration does

- Makes **outbound HTTPS GET** requests to `github.com/trending?since=daily|weekly|monthly`
  (three per update, default every 6 hours) with a `User-Agent` that names the
  integration and its version.
- Serves one bundled JavaScript file from `/api/github_trending/frontend/` and
  registers it as a frontend module so the card loads with the integration.
- Reads the entity registry (`config/entity_registry/list_for_display`) in the
  browser to find its own sensors.

## What it does not do

- No account, token, cookie or credential of any kind.
- No telemetry, no analytics, no third-party services, no inbound endpoints.
- No `eval`, no `innerHTML`, no dynamic code loading.
- Nothing is written outside Home Assistant's own state and the integration's
  attributes.

## Data that leaves your instance

Only the HTTP requests above. They contain no user data — just the URL, the
`User-Agent`, and standard headers.

## Reporting a vulnerability

Open a regular issue on GitHub with a description of the problem — do not
include sensitive details (tokens, personal entity ids, full logs) in a public
issue. If the repository offers private vulnerability reporting
(Security → Report a vulnerability), use that instead. Please include the
integration version (`manifest.json`) and what you observed.

## Supported versions

Only the latest release is supported. The integration is a thin scraper; a fix
is normally a new release.
