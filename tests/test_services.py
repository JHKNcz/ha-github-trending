"""Tests for the github_trending.search_topic service."""

import time

import pytest
import voluptuous as vol
from homeassistant.exceptions import HomeAssistantError

from custom_components.github_trending import services as sv
from custom_components.github_trending.const import DOMAIN


async def test_returns_items_from_daily_search(hass, aioclient_mock, setup_integration):
    aioclient_mock.get(sv.topic_search_url("ai", "daily", 10), json={"items": [{
        "full_name": "a/b", "stargazers_count": 5, "language": "Python",
        "description": "Desc", "topics": ["ai"]}]})
    res = await hass.services.async_call(
        DOMAIN, "search_topic", {"topic": "ai"}, blocking=True, return_response=True)
    assert res["window_used"] == "daily"
    assert res["repos"][0] == {
        "repo": "a/b", "stars": 5, "today": None, "lang": "Python",
        "desc": "Desc", "topics": ["ai"]}


async def test_widens_window_when_empty(hass, aioclient_mock, setup_integration):
    aioclient_mock.get(sv.topic_search_url("home-assistant", "daily", 10), json={"items": []})
    aioclient_mock.get(sv.topic_search_url("home-assistant", "weekly", 10), json={"items": []})
    aioclient_mock.get(sv.topic_search_url("home-assistant", "monthly", 10), json={"items": [
        {"full_name": "ha/x", "stargazers_count": 1, "language": None, "description": None, "topics": []}]})
    res = await hass.services.async_call(DOMAIN, "search_topic",
        {"topic": "home-assistant", "window": "daily"}, blocking=True, return_response=True)
    assert res["window_used"] == "monthly" and res["repos"][0]["repo"] == "ha/x"


async def test_no_results_returns_empty(hass, aioclient_mock, setup_integration):
    for window in ("daily", "weekly", "monthly"):
        aioclient_mock.get(sv.topic_search_url("nothing-here", window, 10), json={"items": []})
    res = await hass.services.async_call(DOMAIN, "search_topic",
        {"topic": "nothing-here"}, blocking=True, return_response=True)
    assert res["repos"] == [] and res["window_used"] == "daily"


async def test_caches_result(hass, aioclient_mock, setup_integration):
    aioclient_mock.get(sv.topic_search_url("ai", "daily", 10), json={"items": [
        {"full_name": "a/b", "stargazers_count": 5, "language": None, "description": None, "topics": []}]})
    first = await hass.services.async_call(DOMAIN, "search_topic", {"topic": "ai"}, blocking=True, return_response=True)
    calls = len(aioclient_mock.mock_calls)
    second = await hass.services.async_call(DOMAIN, "search_topic", {"topic": "ai"}, blocking=True, return_response=True)
    assert first["repos"][0]["repo"] == "a/b"
    assert calls >= 1 and len(aioclient_mock.mock_calls) == calls
    assert second == first


async def test_invalid_topic_rejected(hass, setup_integration):
    with pytest.raises(vol.Invalid):
        await hass.services.async_call(DOMAIN, "search_topic", {"topic": "!!!"}, blocking=True, return_response=True)


async def test_http_error_raises_home_assistant_error(hass, aioclient_mock, setup_integration):
    aioclient_mock.get(sv.topic_search_url("ai", "daily", 10), status=403)
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(DOMAIN, "search_topic", {"topic": "ai"}, blocking=True, return_response=True)


def test_search_query_filters_recently_pushed_and_sorts_by_stars():
    from datetime import UTC, datetime

    now = datetime(2026, 12, 27, 12, 0, tzinfo=UTC)
    assert sv.search_query("lidar", "daily", now) == "topic:lidar pushed:>=2026-12-26"
    assert sv.search_query("lidar", "weekly", now) == "topic:lidar pushed:>=2026-12-20"
    assert sv.search_query("lidar", "monthly", now) == "topic:lidar pushed:>=2026-11-27"


def test_normalisation():
    assert sv.normalize_topic("  #Home Assistant ") == "home-assistant"
    assert sv.normalize_topic("ai--agents!") == "ai-agents"
    assert sv.is_valid_topic("!!!") is False and sv.is_valid_topic("ai") is True


async def test_rate_limit_returns_clean_message_and_gates(
    hass, aioclient_mock, setup_integration
):
    url = sv.topic_search_url("radar", "monthly", 10)
    reset = str(int(time.time()) + 60)
    aioclient_mock.get(
        url,
        status=403,
        headers={"x-ratelimit-remaining": "0", "x-ratelimit-reset": reset},
    )
    with pytest.raises(HomeAssistantError) as exc:
        await hass.services.async_call(
            DOMAIN,
            "search_topic",
            {"topic": "radar", "window": "monthly"},
            blocking=True,
            return_response=True,
        )
    msg = str(exc.value)
    assert "rate limit" in msg.lower()
    assert "GitHub search failed:" not in msg
    calls = len(aioclient_mock.mock_calls)
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "search_topic",
            {"topic": "lidar", "window": "monthly"},
            blocking=True,
            return_response=True,
        )
    assert len(aioclient_mock.mock_calls) == calls
