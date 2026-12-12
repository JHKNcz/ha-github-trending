"""Poll the three trending windows and keep per-window failure state."""

from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import (
    CONF_COUNT,
    CONF_INTERVAL_HOURS,
    DEFAULT_COUNT,
    DEFAULT_INTERVAL_HOURS,
    DOMAIN,
    WINDOWS,
)
from .fetcher import fetch_window

_LOGGER = logging.getLogger(__name__)


@dataclass
class WindowData:
    """State of one trending window."""

    repos: list[dict] = field(default_factory=list)
    updated: datetime | None = None
    stale: bool = False
    error: str | None = None


class GitHubTrendingCoordinator(DataUpdateCoordinator[dict[str, WindowData]]):
    """Fetch all three windows; one failing window does not hide the others."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        """Set up the coordinator from the entry's options."""
        options = {**entry.data, **entry.options}
        self.count = int(options.get(CONF_COUNT, DEFAULT_COUNT))
        interval = int(options.get(CONF_INTERVAL_HOURS, DEFAULT_INTERVAL_HOURS))
        super().__init__(
            hass,
            _LOGGER,
            name=DOMAIN,
            config_entry=entry,
            update_interval=timedelta(hours=interval),
        )

    async def _async_update_data(self) -> dict[str, WindowData]:
        """Fetch all windows; keep previous data when a window fails."""
        results = await asyncio.gather(
            *(fetch_window(self.hass, since) for since in WINDOWS),
            return_exceptions=True,
        )
        previous = self.data or {}
        data: dict[str, WindowData] = {}
        for since, result in zip(WINDOWS, results, strict=True):
            old = previous.get(since)
            if isinstance(result, BaseException):
                data[since] = WindowData(
                    repos=old.repos if old else [],
                    updated=old.updated if old else None,
                    stale=True,
                    error=str(result),
                )
            else:
                data[since] = WindowData(
                    repos=result[: self.count],
                    updated=datetime.now(UTC),
                )
        if not any(window.repos for window in data.values()):
            raise UpdateFailed(
                "; ".join(w.error for w in data.values() if w.error) or "no data"
            )
        return data
