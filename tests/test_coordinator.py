"""Coordinator behaviour: three windows, independent failures, stale data."""

import pytest
from homeassistant.helpers.update_coordinator import UpdateFailed
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.github_trending import github_api, topics
from custom_components.github_trending.const import (
    CONF_COUNT,
    CONF_GITHUB_TOKEN,
    CONF_INTERVAL_HOURS,
    DOMAIN,
    WINDOWS,
)
from custom_components.github_trending.coordinator import GitHubTrendingCoordinator

URL = "https://github.com/trending?since={}"
REPOS = [f"owner/repo{i}" for i in range(10)]


@pytest.fixture
def entry() -> MockConfigEntry:
    return MockConfigEntry(domain=DOMAIN, data={}, options={})


@pytest.fixture
def coordinator(hass, entry) -> GitHubTrendingCoordinator:
    return GitHubTrendingCoordinator(hass, entry)


def _mock_topics(aioclient_mock, names=REPOS, mapping=None) -> None:
    mapping = mapping or {}
    for batch in topics.batch_names(names):
        items = [{"full_name": n, "topics": mapping.get(n, [])} for n in batch]
        aioclient_mock.get(
            github_api.search_url({"q": topics.build_query(batch), "per_page": "100"}),
            json={"items": items},
        )


def _ok(aioclient_mock, make_page, since: str) -> None:
    aioclient_mock.get(URL.format(since), text=make_page())
    _mock_topics(aioclient_mock)


async def test_all_windows_ok(hass, aioclient_mock, coordinator, make_page):
    for since in WINDOWS:
        _ok(aioclient_mock, make_page, since)

    await coordinator.async_refresh()

    assert coordinator.last_update_success is True
    for since in WINDOWS:
        window = coordinator.data[since]
        assert window.error is None
        assert window.stale is False
        assert len(window.repos) == 10  # default count


async def test_one_failed_window_keeps_the_others(
    hass, aioclient_mock, coordinator, make_page
):
    _ok(aioclient_mock, make_page, "daily")
    aioclient_mock.get(URL.format("weekly"), status=500)
    _ok(aioclient_mock, make_page, "monthly")

    await coordinator.async_refresh()

    assert coordinator.data["daily"].error is None
    assert coordinator.data["monthly"].error is None
    assert coordinator.data["weekly"].error
    assert coordinator.data["weekly"].repos == []


async def test_403_body_is_an_error_not_data(hass, aioclient_mock, coordinator):
    for since in WINDOWS:
        aioclient_mock.get(
            URL.format(since), status=403, text="<html>Forbidden</html>"
        )

    await coordinator.async_refresh()

    assert coordinator.last_update_success is False
    assert coordinator.data is None


async def test_markup_drift_below_min_items_is_an_error(
    hass, aioclient_mock, coordinator, make_page
):
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page(count=1))

    await coordinator.async_refresh()

    assert coordinator.last_update_success is False
    assert coordinator.data is None


async def test_all_failing_without_previous_data_raises(
    hass, aioclient_mock, coordinator
):
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), status=500)

    with pytest.raises(UpdateFailed):
        await coordinator._async_update_data()


async def test_all_failing_with_previous_data_keeps_it(
    hass, aioclient_mock, coordinator, make_page
):
    for since in WINDOWS:
        _ok(aioclient_mock, make_page, since)
    await coordinator.async_refresh()
    assert coordinator.last_update_success is True

    aioclient_mock.clear_requests()
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), status=500)

    await coordinator.async_refresh()

    # Držíme data, takže kolo není "failed" — selhání nese stale + error.
    assert coordinator.last_update_success is True
    for since in WINDOWS:
        window = coordinator.data[since]
        assert window.stale is True
        assert since in window.error
        assert len(window.repos) == 10  # stará data zůstala


async def test_attaches_topics_to_repos(
    hass, aioclient_mock, coordinator, make_page, mock_topics_search
):
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page())
    mock_topics_search(REPOS, {"owner/repo0": ["ai", "llm"]})
    await coordinator.async_refresh()
    assert coordinator.data["daily"].repos[0]["topics"] == ["ai", "llm"]
    assert coordinator.data["daily"].repos[1]["topics"] == []


async def test_topics_are_cached_between_refreshes(
    hass, aioclient_mock, coordinator, make_page, mock_topics_search
):
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page())
    mock_topics_search(REPOS, {"owner/repo0": ["ai"]})
    await coordinator.async_refresh()
    assert coordinator.data["daily"].repos[0]["topics"] == ["ai"]
    assert len(aioclient_mock.mock_calls) == 5  # 3 trending + 2 topic batches
    aioclient_mock.clear_requests()
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page())
    await coordinator.async_refresh()
    assert len(aioclient_mock.mock_calls) == 3  # no topic requests


async def test_topics_failure_is_non_fatal(
    hass, aioclient_mock, coordinator, make_page
):
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page())
    for batch in topics.batch_names(REPOS):
        aioclient_mock.get(
            github_api.search_url({"q": topics.build_query(batch), "per_page": "100"}),
            status=403,
        )
    await coordinator.async_refresh()
    assert coordinator.last_update_success is True
    assert coordinator.data["daily"].error is None
    assert coordinator.data["daily"].repos[0]["topics"] == []


async def test_token_from_options_is_sent(
    hass, aioclient_mock, make_page, mock_topics_search
):
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6},
        options={CONF_GITHUB_TOKEN: "test-token"},
    )
    coordinator = GitHubTrendingCoordinator(hass, entry)
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page())
    mock_topics_search(REPOS)
    await coordinator.async_refresh()
    auth = [call[3].get("Authorization") for call in aioclient_mock.mock_calls]
    assert "Bearer test-token" in auth
