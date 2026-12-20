"""Manifest and packaging metadata must satisfy Hassfest."""

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
COMPONENT = ROOT / "custom_components" / "github_trending"


def test_manifest_is_valid_for_hassfest():
    data = json.loads((COMPONENT / "manifest.json").read_text())
    for key in (
        "domain",
        "name",
        "codeowners",
        "documentation",
        "integration_type",
        "iot_class",
        "requirements",
        "version",
    ):
        assert key in data, key
    assert data["domain"] == "github_trending"
    assert data["integration_type"] == "service"
    assert data["requirements"] == []
    assert data["config_flow"] is True
    assert "frontend" in data["dependencies"]
    assert data["codeowners"] and data["codeowners"][0].startswith("@")
    assert "<" not in data["codeowners"][0], "codeowners must be a real login"
    assert data["version"] == json.loads((ROOT / "package.json").read_text())["version"]


def test_hacs_json_names_the_plugin_and_states_the_ha_floor():
    data = json.loads((ROOT / "hacs.json").read_text())
    assert data["name"] == "GitHub Trending"
    # StaticPathConfig: 2024.7; DataUpdateCoordinator(config_entry=...): 2024.11;
    # OptionsFlow.config_entry (used by the options flow): 2024.12
    assert data["homeassistant"] == "2024.12.0"
