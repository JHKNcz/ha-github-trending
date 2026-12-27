"""Minimal GitHub Search API client shared by topic lookup and the service."""

from __future__ import annotations

import asyncio
import json
import logging
from urllib.parse import urlencode

import aiohttp
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import VERSION

_LOGGER = logging.getLogger(__name__)

SEARCH_URL = "https://api.github.com/search/repositories"
TIMEOUT = 10


class GitHubSearchError(Exception):
    """A GitHub Search request failed or returned an unusable response."""


def search_url(params: dict[str, str]) -> str:
    """Build the Search URL for the given query parameters."""
    return f"{SEARCH_URL}?{urlencode(params)}"


async def _request(
    session: aiohttp.ClientSession, url: str, headers: dict[str, str]
) -> tuple[int, str]:
    """Perform one GET and return status and body text."""
    try:
        async with asyncio.timeout(TIMEOUT):
            async with session.get(url, headers=headers) as response:
                return response.status, await response.text()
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
    if token:
        headers["Authorization"] = f"Bearer {token}"

    while True:
        status, text = await _request(session, url, headers)
        if status in (401, 403) and token:
            token = None
            _LOGGER.warning(
                "GitHub Search rejected the configured token; retrying anonymously"
            )
            headers = anonymous_headers
            continue
        break

    if status != 200:
        raise GitHubSearchError(f"GitHub Search returned HTTP {status}")
    try:
        payload = json.loads(text)
    except ValueError as err:
        raise GitHubSearchError("GitHub Search returned invalid JSON") from err
    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list):
        raise GitHubSearchError("GitHub Search response is missing items")
    return items
