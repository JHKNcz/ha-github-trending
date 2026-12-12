"""Fetch trending pages from GitHub.

The pages are scraped HTML, so every failure here must be loud: a window
either returns enough parsed repos or raises. Nothing half-parsed leaks out.
"""

from __future__ import annotations

import asyncio
import logging

import aiohttp
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import VERSION
from .parser import TrendingParseError, ensure_enough, parse_page

_LOGGER = logging.getLogger(__name__)

URL = "https://github.com/trending?since={since}"
TIMEOUT = 10
ATTEMPTS = 2


class TrendingFetchError(Exception):
    """A window could not be fetched or did not parse."""


async def fetch_window(hass: HomeAssistant, since: str) -> list[dict]:
    """Fetch and parse one window, retrying once on a transport failure."""
    session = async_get_clientsession(hass)
    headers = {"User-Agent": f"ha-github-trending/{VERSION}"}
    last: Exception | None = None
    for attempt in range(ATTEMPTS):
        try:
            async with asyncio.timeout(TIMEOUT):
                response = await session.get(URL.format(since=since), headers=headers)
                response.raise_for_status()
                html = await response.text()
        except (TimeoutError, aiohttp.ClientError) as err:
            last = err
            _LOGGER.debug("Attempt %s for %s failed: %s", attempt + 1, since, err)
            continue
        try:
            return ensure_enough(parse_page(html))
        except TrendingParseError as err:
            raise TrendingFetchError(f"{since}: {err}") from err
    raise TrendingFetchError(f"{since}: {last}") from last
