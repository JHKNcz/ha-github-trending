"""Coordinator behaviour: three windows, independent failures, stale data."""

import pytest
from homeassistant.helpers.update_coordinator import UpdateFailed
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.github_trending.const import DOMAIN, WINDOWS
from custom_components.github_trending.coordinator import GitHubTrendingCoordinator

URL = "https://github.com/trending?since={}"


@pytest.fixture
def entry() -> MockConfigEntry:
    return MockConfigEntry(domain=DOMAIN, data={}, options={})


@pytest.fixture
def coordinator(hass, entry) -> GitHubTrendingCoordinator:
    return GitHubTrendingCoordinator(hass, entry)


def _ok(aioclient_mock, make_page, since: str) -> None:
    aioclient_mock.get(URL.format(since), text=make_page())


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
