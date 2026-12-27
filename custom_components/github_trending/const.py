"""Constants for the GitHub Trending integration."""

from __future__ import annotations

import json
import pathlib

DOMAIN = "github_trending"

WINDOWS = ("daily", "weekly", "monthly")

CONF_COUNT = "count"
CONF_INTERVAL_HOURS = "interval_hours"
CONF_GITHUB_TOKEN = "github_token"

DEFAULT_COUNT = 10
DEFAULT_INTERVAL_HOURS = 6

MIN_ITEMS = 3
MAX_DESC = 200

MANIFEST_PATH = pathlib.Path(__file__).parent / "manifest.json"
VERSION: str = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))["version"]
