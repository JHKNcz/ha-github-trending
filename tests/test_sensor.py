"""The three per-window sensors."""

import json

from homeassistant.helpers import entity_registry as er

from custom_components.github_trending.const import DOMAIN, WINDOWS


async def test_entity_ids_follow_translation_key(hass, setup_integration):
    for window in WINDOWS:
        assert hass.states.get(f"sensor.github_trending_{window}") is not None


async def test_unique_ids_are_stable(hass, setup_integration):
    registry = er.async_get(hass)
    entries = er.async_entries_for_config_entry(registry, setup_integration.entry_id)
    assert {entry.unique_id for entry in entries} == {
        f"{DOMAIN}_{window}" for window in WINDOWS
    }


async def test_state_is_top_repo_and_attributes_carry_the_list(
    hass, setup_integration
):
    state = hass.states.get("sensor.github_trending_daily")

    assert state.state == "owner/repo0"
    assert state.attributes["count"] == 10
    assert state.attributes["stale"] is False
    assert state.attributes["repos"][0]["stars"] == 1000
    assert state.attributes["repos"][0]["today"] == 42
    assert state.attributes["repos"][0]["topics"] == ["ai"]
    assert state.attributes["updated"]


async def test_attributes_stay_under_recorder_limits(
    hass, aioclient_mock, make_page, mock_topics_search
):
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    from custom_components.github_trending.const import (
        CONF_COUNT,
        CONF_INTERVAL_HOURS,
    )

    for since in WINDOWS:
        aioclient_mock.get(
            URL_FMT.format(since), text=make_page(count=25, desc="x" * 400)
        )
    mapping = {
        f"owner/repo{i}": [f"topic-number-{j:02d}xxxx" for j in range(10)]
        for i in range(25)
    }
    mock_topics_search([f"owner/repo{i}" for i in range(25)], mapping)
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_COUNT: 25, CONF_INTERVAL_HOURS: 6},
        options={},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    state = hass.states.get("sensor.github_trending_daily")
    assert len(json.dumps(state.attributes, ensure_ascii=False)) < 16_000


URL_FMT = "https://github.com/trending?since={}"


async def test_options_change_applies_after_reload(
    hass, setup_integration, mock_topics_search
):
    from datetime import timedelta

    from custom_components.github_trending.const import (
        CONF_COUNT,
        CONF_INTERVAL_HOURS,
    )

    assert setup_integration.runtime_data.update_interval == timedelta(hours=6)

    mock_topics_search([f"owner/repo{i}" for i in range(3)])
    hass.config_entries.async_update_entry(
        setup_integration, options={CONF_COUNT: 3, CONF_INTERVAL_HOURS: 1}
    )
    await hass.config_entries.async_reload(setup_integration.entry_id)
    await hass.async_block_till_done()

    coordinator = setup_integration.runtime_data
    assert coordinator.update_interval == timedelta(hours=1)
    assert coordinator.count == 3
    assert hass.states.get("sensor.github_trending_daily").attributes["count"] == 3
