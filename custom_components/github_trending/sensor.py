"""One sensor per trending window."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, WINDOWS
from .coordinator import GitHubTrendingCoordinator, WindowData


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Add the three window sensors."""
    coordinator: GitHubTrendingCoordinator = entry.runtime_data
    async_add_entities(
        GitHubTrendingSensor(coordinator, window) for window in WINDOWS
    )


class GitHubTrendingSensor(CoordinatorEntity[GitHubTrendingCoordinator], SensorEntity):
    """Top repository of one window; the list rides along in the attributes."""

    _attr_has_entity_name = True

    def __init__(
        self, coordinator: GitHubTrendingCoordinator, window: str
    ) -> None:
        """Bind the sensor to one window."""
        super().__init__(coordinator)
        self._window = window
        self._attr_translation_key = window
        self._attr_unique_id = f"{DOMAIN}_{window}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, DOMAIN)},
            name="GitHub Trending",
            manufacturer="GitHub",
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def _window_data(self) -> WindowData | None:
        return (self.coordinator.data or {}).get(self._window)

    @property
    def available(self) -> bool:
        """Available while this window has data, stale or not."""
        window = self._window_data
        return bool(window and window.repos)

    @property
    def native_value(self) -> str | None:
        """Top repository of the window."""
        window = self._window_data
        return window.repos[0]["repo"] if window and window.repos else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """The full list plus freshness information."""
        window = self._window_data
        if not window:
            return None
        attributes: dict[str, Any] = {
            "repos": window.repos,
            "count": len(window.repos),
            "stale": window.stale,
        }
        if window.updated is not None:
            attributes["updated"] = window.updated.isoformat()
        if window.error:
            attributes["error"] = window.error
        return attributes
