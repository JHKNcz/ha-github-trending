"""Config and options flow."""

import json
import pathlib

import pytest
from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.github_trending.const import (
    CONF_COUNT,
    CONF_GITHUB_TOKEN,
    CONF_INTERVAL_HOURS,
    DOMAIN,
)

ROOT = pathlib.Path(__file__).resolve().parent.parent


async def test_user_flow_creates_entry(hass):
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6}
    )

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["result"].unique_id == DOMAIN
    assert result["data"] == {CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6}


async def test_second_instance_aborts(hass):
    MockConfigEntry(domain=DOMAIN, unique_id=DOMAIN).add_to_hass(hass)

    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )

    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "already_configured"


async def test_options_flow_updates_settings(hass):
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6},
        options={},
    )
    entry.add_to_hass(hass)

    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {CONF_COUNT: 5, CONF_INTERVAL_HOURS: 3}
    )

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options == {CONF_COUNT: 5, CONF_INTERVAL_HOURS: 3}


@pytest.mark.parametrize(
    "name", ["strings.json", "translations/en.json", "translations/cs.json"]
)
def test_translations_cover_the_flow(name):
    data = json.loads((ROOT / "custom_components" / "github_trending" / name).read_text())
    assert "user" in data["config"]["step"]
    assert "already_configured" in data["config"]["abort"]
    assert "init" in data["options"]["step"]
    for key in (CONF_COUNT, CONF_INTERVAL_HOURS):
        assert key in data["config"]["step"]["user"]["data"]
        assert key in data["options"]["step"]["init"]["data"]
    assert CONF_GITHUB_TOKEN in data["options"]["step"]["init"]["data"]
    assert CONF_GITHUB_TOKEN not in data["config"]["step"]["user"]["data"]


async def test_options_flow_stores_github_token(hass):
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6},
        options={},
    )
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {CONF_COUNT: 5, CONF_INTERVAL_HOURS: 3, CONF_GITHUB_TOKEN: "test-token"},
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_GITHUB_TOKEN] == "test-token"
