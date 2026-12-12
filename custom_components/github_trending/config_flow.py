"""Config and options flow for GitHub Trending."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback

from .const import (
    CONF_COUNT,
    CONF_INTERVAL_HOURS,
    DEFAULT_COUNT,
    DEFAULT_INTERVAL_HOURS,
    DOMAIN,
)


def _schema(current: dict[str, Any] | None = None) -> vol.Schema:
    """Build the settings form, prefilled with the current values."""
    current = current or {}
    return vol.Schema(
        {
            vol.Optional(
                CONF_COUNT, default=current.get(CONF_COUNT, DEFAULT_COUNT)
            ): vol.All(vol.Coerce(int), vol.Range(min=1, max=25)),
            vol.Optional(
                CONF_INTERVAL_HOURS,
                default=current.get(CONF_INTERVAL_HOURS, DEFAULT_INTERVAL_HOURS),
            ): vol.All(vol.Coerce(int), vol.Range(min=1, max=24)),
        }
    )


class GitHubTrendingConfigFlow(ConfigFlow, domain=DOMAIN):
    """Single-instance flow: no credentials, just two settings."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Handle the user step."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="GitHub Trending", data=user_input)
        return self.async_show_form(step_id="user", data_schema=_schema())

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> GitHubTrendingOptionsFlow:
        """Return the options flow."""
        return GitHubTrendingOptionsFlow()


class GitHubTrendingOptionsFlow(OptionsFlow):
    """Change count and interval without removing the entry."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Handle the options step."""
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        current = {**self.config_entry.data, **self.config_entry.options}
        return self.async_show_form(step_id="init", data_schema=_schema(current))
