"""The GitHub Trending integration."""

from __future__ import annotations

import pathlib

from homeassistant.components.frontend import (
    DATA_EXTRA_MODULE_URL,
    add_extra_js_url,
    remove_extra_js_url,
)
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN, VERSION
from .coordinator import GitHubTrendingCoordinator
from .services import async_setup_services, async_unload_services

PLATFORMS = ["sensor"]

CARD_FILE = "github-trending-card.js"
FRONTEND_PATH = f"/api/{DOMAIN}/frontend/{CARD_FILE}"
CARD_URL = f"{FRONTEND_PATH}?v={VERSION}"
DATA_FRONTEND_REGISTERED = f"{DOMAIN}_frontend_registered"


def _card_url_registered(hass: HomeAssistant) -> bool:
    """Return whether the card module URL is loaded in the frontend."""
    manager = hass.data.get(DATA_EXTRA_MODULE_URL)
    if manager is None:
        return False
    return CARD_URL in manager.urls


async def _async_register_frontend(hass: HomeAssistant) -> None:
    """Serve the bundled card and load it once per HA run."""
    if not hass.data.get(DATA_FRONTEND_REGISTERED):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    FRONTEND_PATH,
                    str(pathlib.Path(__file__).parent / "frontend" / CARD_FILE),
                    False,
                )
            ]
        )
        hass.data[DATA_FRONTEND_REGISTERED] = True
    if not _card_url_registered(hass):
        add_extra_js_url(hass, CARD_URL)


async def _async_reload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload the entry so changed options take effect immediately."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up GitHub Trending from a config entry."""
    coordinator = GitHubTrendingCoordinator(hass, entry)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    hass.data.setdefault(DOMAIN, {})
    await async_setup_services(hass)
    await _async_register_frontend(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_reload_entry))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        await async_unload_services(hass)
    return unloaded


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Drop the service and card URL; keep the static path registered for this run."""
    await async_unload_services(hass)
    if _card_url_registered(hass):
        remove_extra_js_url(hass, CARD_URL)
