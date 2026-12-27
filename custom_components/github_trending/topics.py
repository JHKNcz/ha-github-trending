"""Batched GitHub topic lookups and an in-memory topic cache."""

from __future__ import annotations

import logging
import time
from collections.abc import Callable, Iterable

from homeassistant.core import HomeAssistant

from .github_api import GitHubSearchError, search_repositories

_LOGGER = logging.getLogger(__name__)

BATCH_SIZE = 8
MAX_QUERY_LEN = 230
MAX_TOPICS = 10
TTL_SECONDS = 7 * 86400
MAX_ENTRIES = 500


def build_query(full_names: Iterable[str]) -> str:
    """Build a Search query matching the given repositories."""
    return " ".join(f"repo:{name}" for name in full_names)


def batch_names(full_names: Iterable[str]) -> list[list[str]]:
    """Split repository names into greedy batches under the size and length caps."""
    batches: list[list[str]] = []
    current: list[str] = []
    for name in full_names:
        candidate = [*current, name]
        if current and (
            len(candidate) > BATCH_SIZE or len(build_query(candidate)) > MAX_QUERY_LEN
        ):
            batches.append(current)
            current = [name]
        else:
            current = candidate
    if current:
        batches.append(current)
    return batches


async def fetch_topics(
    hass: HomeAssistant,
    full_names: Iterable[str],
    token: str | None = None,
) -> dict[str, list[str]]:
    """Fetch topics for the given repos; failed batches are omitted."""
    result: dict[str, list[str]] = {}
    for batch in batch_names(list(full_names)):
        try:
            items = await search_repositories(
                hass, {"q": build_query(batch), "per_page": "100"}, token
            )
        except GitHubSearchError as err:
            _LOGGER.debug("Topic lookup failed for %s: %s", batch, err)
            continue
        requested_by_lower = {name.lower(): name for name in batch}
        for item in items:
            if not isinstance(item, dict):
                continue
            requested = requested_by_lower.get(
                str(item.get("full_name", "")).lower()
            )
            if requested is None:
                continue
            raw_topics = item.get("topics") or []
            if not isinstance(raw_topics, list):
                raw_topics = []
            result[requested] = [str(topic) for topic in raw_topics[:MAX_TOPICS]]
        for name in batch:
            result.setdefault(name, [])
    return result


class TopicCache:
    """In-memory topic cache with a TTL and oldest-first eviction."""

    def __init__(
        self,
        ttl_seconds: float = TTL_SECONDS,
        max_entries: int = MAX_ENTRIES,
        clock: Callable[[], float] = time.time,
    ) -> None:
        """Configure the cache TTL, capacity and time source."""
        self._ttl_seconds = ttl_seconds
        self._max_entries = max_entries
        self._clock = clock
        self._entries: dict[str, tuple[float, list[str]]] = {}

    def get(self, full_name: str) -> list[str] | None:
        """Return cached topics, or None when missing or expired."""
        entry = self._entries.get(full_name)
        if entry is None:
            return None
        timestamp, topics = entry
        if self._clock() - timestamp >= self._ttl_seconds:
            del self._entries[full_name]
            return None
        return list(topics)

    def put(self, fetched: dict[str, list[str]]) -> None:
        """Store topics, pruning expired entries and evicting the oldest."""
        now = self._clock()
        self._prune(now)
        for full_name, topics in fetched.items():
            self._entries[full_name] = (now, list(topics))
        while len(self._entries) > self._max_entries:
            oldest = min(self._entries, key=lambda name: self._entries[name][0])
            del self._entries[oldest]

    def _prune(self, now: float) -> None:
        expired = [
            name
            for name, (timestamp, _) in self._entries.items()
            if now - timestamp >= self._ttl_seconds
        ]
        for name in expired:
            del self._entries[name]
