"""Minimal GitHub Search API client shared by topic lookup and the service."""

from __future__ import annotations

import asyncio
import json
import logging
import math
import time
from urllib.parse import urlencode

import aiohttp
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import DOMAIN, VERSION

_LOGGER = logging.getLogger(__name__)

SEARCH_URL = "https://api.github.com/search/repositories"
TIMEOUT = 10


class GitHubSearchError(Exception):
    """A GitHub Search request failed or returned an unusable response."""

    def __init__(self, message: str, retry_after: int | None = None) -> None:
        """Store the message and optional rate-limit wait in seconds."""
        super().__init__(message)
        self.retry_after = retry_after


def _retry_after(headers: dict[str, str]) -> int:
    """Return how many seconds to wait after a rate-limited response."""
    try:
        if (retry_after := headers.get("retry-after")) is not None:
            return max(1, int(retry_after))
        reset = int(headers.get("x-ratelimit-reset", ""))
        return max(1, math.ceil(reset - time.time()))
    except (TypeError, ValueError):
        return 60


def search_url(params: dict[str, str]) -> str:
    """Build the Search URL for the given query parameters."""
    return f"{SEARCH_URL}?{urlencode(params)}"


async def _request(
    session: aiohttp.ClientSession, url: str, headers: dict[str, str]
) -> tuple[int, str, dict[str, str]]:
    """Perform one GET and return status, body text and response headers."""
    try:
        async with asyncio.timeout(TIMEOUT):
            async with session.get(url, headers=headers) as response:
                return (
                    response.status,
                    await response.text(),
                    dict(response.headers),
                )
    except (TimeoutError, aiohttp.ClientError) as err:
        raise GitHubSearchError(f"GitHub Search request failed: {err}") from err


async def search_repositories(
    hass: HomeAssistant,
    params: dict[str, str],
    token: str | None = None,
) -> list[dict]:
    """Search repositories and return the raw items list."""
    url = search_url(params)
    session = async_get_clientsession(hass)
    anonymous_headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": f"ha-github-trending/{VERSION}",
    }
    headers = dict(anonymous_headers)
    had_token = bool(token)
    if token:
        headers["Authorization"] = f"Bearer {token}"

    data = hass.data.setdefault(DOMAIN, {})
    remaining = data.get("search_rate_limit_until", 0.0) - time.monotonic()
    if remaining > 0:
        wait = math.ceil(remaining)
        raise GitHubSearchError(
            f"GitHub Search rate limit reached; try again in {wait}s",
            retry_after=wait,
        )

    while True:
        status, text, response_headers = await _request(session, url, headers)
        rate_limited = (
            status in (403, 429)
            and response_headers.get("x-ratelimit-remaining") == "0"
        )
        if status in (401, 403) and token and not rate_limited:
            token = None
            _LOGGER.warning(
                "GitHub Search rejected the configured token; retrying anonymously"
            )
            headers = anonymous_headers
            continue
        break

    if status != 200:
        if rate_limited:
            wait = _retry_after(response_headers)
            data["search_rate_limit_until"] = time.monotonic() + wait
            hint = (
                ""
                if had_token
                else " (a GitHub token in the integration options raises the limit)"
            )
            raise GitHubSearchError(
                f"GitHub Search rate limit reached; try again in {wait}s{hint}",
                retry_after=wait,
            )
        raise GitHubSearchError(f"GitHub Search returned HTTP {status}")
    try:
        payload = json.loads(text)
    except ValueError as err:
        raise GitHubSearchError("GitHub Search returned invalid JSON") from err
    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list):
        raise GitHubSearchError("GitHub Search response is missing items")
    return items
