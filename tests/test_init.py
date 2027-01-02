"""Setup, teardown and the card resource."""

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import STATE_UNAVAILABLE
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.github_trending.const import (
    CONF_COUNT,
    CONF_INTERVAL_HOURS,
    DOMAIN,
)

CARD = "github-trending-card"


def _card_urls(hass) -> list[str]:
    return [url for url in hass.data[DATA_EXTRA_MODULE_URL].urls if CARD in url]


async def test_registers_the_card_resource(hass, setup_integration):
    assert len(_card_urls(hass)) == 1
    assert "?v=" in _card_urls(hass)[0]
    assert hass.services.has_service(DOMAIN, "search_topic")


async def test_reload_does_not_duplicate_the_resource(hass, setup_integration):
    await hass.config_entries.async_reload(setup_integration.entry_id)
    await hass.async_block_till_done()

    assert len(_card_urls(hass)) == 1
    assert hass.services.has_service(DOMAIN, "search_topic")


async def test_unload_removes_entities(hass, setup_integration):
    assert await hass.config_entries.async_unload(setup_integration.entry_id)

    assert setup_integration.state is ConfigEntryState.NOT_LOADED
    assert setup_integration.update_listeners == []
    state = hass.states.get("sensor.github_trending_daily")
    # HA may leave a restored placeholder behind; it must not carry data.
    assert state is None or state.state == STATE_UNAVAILABLE
    assert not hass.services.has_service(DOMAIN, "search_topic")


async def test_remove_entry_unregisters_the_resource(hass, setup_integration):
    await hass.config_entries.async_remove(setup_integration.entry_id)
    await hass.async_block_till_done()

    assert _card_urls(hass) == []
    assert not hass.services.has_service(DOMAIN, "search_topic")


async def test_remove_and_readd_without_restart(hass, setup_integration):
    assert len(_card_urls(hass)) == 1
    assert hass.services.has_service(DOMAIN, "search_topic")

    await hass.config_entries.async_remove(setup_integration.entry_id)
    await hass.async_block_till_done()

    assert _card_urls(hass) == []
    assert not hass.services.has_service(DOMAIN, "search_topic")

    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6},
        options={},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    assert len(_card_urls(hass)) == 1
    assert hass.services.has_service(DOMAIN, "search_topic")
    assert hass.states.get("sensor.github_trending_daily") is not None
