"""The github_trending.search_topic service."""

from __future__ import annotations

import re
import time
from datetime import UTC, datetime, timedelta

import voluptuous as vol
from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from .const import CONF_COUNT, CONF_GITHUB_TOKEN, DEFAULT_COUNT, DOMAIN, WINDOWS
from .github_api import GitHubSearchError, search_repositories, search_url
from .parser import MAX_DESC, clip_text
from .topics import MAX_TOPICS

SERVICE_SEARCH_TOPIC = "search_topic"
SEARCH_CACHE_TTL = 900

_WINDOW_DAYS = {"daily": 1, "weekly": 7, "monthly": 30}
_TOPIC_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,49}$")


def normalize_topic(raw: str) -> str:
    """Normalize a topic to the shared lowercase hyphenated form."""
    value = raw.strip().lower().lstrip("#")
    value = value.replace(" ", "-").replace("_", "-")
    value = re.sub(r"[^a-z0-9-]", "", value)
    value = re.sub(r"-+", "-", value)
    return value.strip("-")


def is_valid_topic(topic: str) -> bool:
    """Return whether a normalized topic is acceptable for GitHub Search."""
    return bool(_TOPIC_RE.fullmatch(topic))


def search_query(topic: str, window: str, now: datetime | None = None) -> str:
    """Build the GitHub Search query for a topic and time window."""
    base = now or datetime.now(UTC)
    start = (base - timedelta(days=_WINDOW_DAYS[window])).date().isoformat()
    return f"topic:{topic} created:>={start}"


def topic_search_url(
    topic: str, window: str, count: int, now: datetime | None = None
) -> str:
    """Build the full GitHub Search URL for a topic query."""
    return search_url(
        {
            "q": search_query(topic, window, now),
            "sort": "stars",
            "order": "desc",
            "per_page": str(count),
        }
    )


def _valid_topic(value: str) -> str:
    """Validate and normalize the service topic field."""
    topic = normalize_topic(value)
    if not is_valid_topic(topic):
        raise vol.Invalid("Invalid topic")
    return topic


SERVICE_SCHEMA = vol.Schema(
    {
        vol.Required("topic"): vol.All(cv.string, _valid_topic),
        vol.Optional("window", default="daily"): vol.In(WINDOWS),
        vol.Optional("count"): vol.All(vol.Coerce(int), vol.Range(min=1, max=25)),
    }
)


def _map_item(item: dict) -> dict:
    """Convert a GitHub Search item into the integration's repo shape."""
    description = item.get("description")
    raw_topics = item.get("topics") or []
    if not isinstance(raw_topics, list):
        raw_topics = []
    return {
        "repo": item.get("full_name"),
        "stars": int(item.get("stargazers_count") or 0),
        "today": None,
        "lang": item.get("language"),
        "desc": clip_text(str(description), MAX_DESC) or None if description else None,
        "topics": [str(topic) for topic in raw_topics[:MAX_TOPICS]],
    }


async def async_search_topic(
    hass: HomeAssistant, topic: str, window: str, count: int | None = None
) -> dict:
    """Search GitHub for a topic, widening the window when a result is empty."""
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        raise HomeAssistantError("GitHub Trending is not configured")
    options = {**entries[0].data, **entries[0].options}
    token = options.get(CONF_GITHUB_TOKEN) or None
    if count is None:
        count = int(options.get(CONF_COUNT, DEFAULT_COUNT))
    topic = normalize_topic(topic)

    cache = hass.data.setdefault(DOMAIN, {}).setdefault("search_cache", {})
    now = time.monotonic()
    for key, (timestamp, _) in list(cache.items()):
        if now - timestamp >= SEARCH_CACHE_TTL:
            del cache[key]
    key = (topic, window, count)
    hit = cache.get(key)
    if hit is not None:
        return hit[1]

    repos: list[dict] = []
    window_used = window
    for candidate in WINDOWS[WINDOWS.index(window) :]:
        items = await search_repositories(
            hass,
            {
                "q": search_query(topic, candidate),
                "sort": "stars",
                "order": "desc",
                "per_page": str(count),
            },
            token,
        )
        mapped = [
            _map_item(item)
            for item in items
            if isinstance(item, dict)
        ][:count]
        if mapped:
            repos = mapped
            window_used = candidate
            break

    result = {
        "repos": repos,
        "window_used": window_used,
        "updated": datetime.now(UTC).isoformat(),
    }
    cache[key] = (now, result)
    return result


async def async_setup_services(hass: HomeAssistant) -> None:
    """Register the search_topic service."""

    async def _async_handle_search_topic(call: ServiceCall) -> ServiceResponse:
        try:
            return await async_search_topic(
                hass,
                call.data["topic"],
                call.data["window"],
                call.data.get("count"),
            )
        except GitHubSearchError as err:
            raise HomeAssistantError(f"GitHub search failed: {err}") from err

    hass.services.async_register(
        DOMAIN,
        SERVICE_SEARCH_TOPIC,
        _async_handle_search_topic,
        schema=SERVICE_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )


async def async_unload_services(hass: HomeAssistant) -> None:
    """Remove the search_topic service and its cache."""
    if hass.services.has_service(DOMAIN, SERVICE_SEARCH_TOPIC):
        hass.services.async_remove(DOMAIN, SERVICE_SEARCH_TOPIC)
    hass.data.pop(DOMAIN, None)
