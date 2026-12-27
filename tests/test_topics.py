"""GitHub Search helper, batched topic lookup and in-memory cache."""

import time

import pytest
from pytest_homeassistant_custom_component.test_util.aiohttp import (
    AiohttpClientMockResponse,
)

from custom_components.github_trending import github_api
from custom_components.github_trending import topics as tp


def _sequence(aioclient_mock, url, *responses):
    """Register one URL answering with the given responses in order."""
    it = iter(responses)
    last = responses[-1]

    async def side_effect(method, url, data):
        return AiohttpClientMockResponse(method, url, **next(it, last))

    aioclient_mock.get(url, side_effect=side_effect)


def test_batches_respect_size_and_query_length():
    names = [f"owner/repo{i}" for i in range(10)]
    assert [len(b) for b in tp.batch_names(names)] == [8, 2]
    long_names = [f"some-very-long-owner-name/repository-name-{i}" for i in range(6)]
    for batch in tp.batch_names(long_names):
        assert len(tp.build_query(batch)) <= tp.MAX_QUERY_LEN


def test_build_query_and_single_long_name_batch():
    assert tp.build_query(["a/b", "c/d"]) == "repo:a/b repo:c/d"
    long_name = "x" * (tp.MAX_QUERY_LEN + 1)
    assert tp.batch_names([long_name, "a/b"]) == [[long_name], ["a/b"]]


async def test_fetch_topics_maps_all_requested_names(hass, aioclient_mock):
    names = ["a/one", "a/two"]
    aioclient_mock.get(
        github_api.search_url({"q": tp.build_query(names), "per_page": "100"}),
        json={"items": [{"full_name": "a/one", "topics": ["ai", "llm"]}]},
    )
    assert await tp.fetch_topics(hass, names) == {"a/one": ["ai", "llm"], "a/two": []}


async def test_fetch_topics_skips_failed_batch(hass, aioclient_mock):
    names = [f"owner/repo{i}" for i in range(10)]
    first, second = tp.batch_names(names)
    aioclient_mock.get(
        github_api.search_url({"q": tp.build_query(first), "per_page": "100"}),
        status=403,
    )
    aioclient_mock.get(
        github_api.search_url({"q": tp.build_query(second), "per_page": "100"}),
        json={"items": [{"full_name": n, "topics": []} for n in second]},
    )
    assert await tp.fetch_topics(hass, names) == {n: [] for n in second}


async def test_token_sent_and_retried_anonymously(hass, aioclient_mock):
    url = github_api.search_url({"q": "repo:a/b", "per_page": "100"})
    _sequence(
        aioclient_mock,
        url,
        {"status": 401},
        {"json": {"items": [{"full_name": "a/b", "topics": ["llm"]}]}},
    )
    assert await tp.fetch_topics(hass, ["a/b"], token="test-token") == {"a/b": ["llm"]}
    headers = [call[3] for call in aioclient_mock.mock_calls]
    assert headers[0]["Authorization"] == "Bearer test-token"
    assert "Authorization" not in headers[1]


async def test_fetch_topics_limits_and_maps_case_insensitively(hass, aioclient_mock):
    aioclient_mock.get(
        github_api.search_url({"q": tp.build_query(["Owner/Repo"]), "per_page": "100"}),
        json={
            "items": [
                {"full_name": "owner/repo", "topics": [f"t{i}" for i in range(15)]}
            ]
        },
    )
    expected = [f"t{i}" for i in range(tp.MAX_TOPICS)]
    assert await tp.fetch_topics(hass, ["Owner/Repo"]) == {"Owner/Repo": expected}


async def test_search_repositories_raises_on_http_error(hass, aioclient_mock):
    aioclient_mock.get(github_api.search_url({"q": "x"}), status=500)
    with pytest.raises(github_api.GitHubSearchError):
        await github_api.search_repositories(hass, {"q": "x"})


async def test_search_repositories_raises_on_invalid_json(hass, aioclient_mock):
    aioclient_mock.get(github_api.search_url({"q": "x"}), text="not json")
    with pytest.raises(github_api.GitHubSearchError):
        await github_api.search_repositories(hass, {"q": "x"})


def test_cache_ttl_with_injected_clock():
    now = [1000.0]
    cache = tp.TopicCache(clock=lambda: now[0])
    cache.put({"a/b": ["ai"]})
    assert cache.get("a/b") == ["ai"]
    now[0] += tp.TTL_SECONDS + 1
    assert cache.get("a/b") is None


def test_cache_evicts_oldest_beyond_max_entries():
    now = [1000.0]
    cache = tp.TopicCache(max_entries=2, clock=lambda: now[0])
    cache.put({"a/1": ["x"]})
    now[0] += 1
    cache.put({"a/2": ["y"]})
    now[0] += 1
    cache.put({"a/3": ["z"]})
    assert (
        cache.get("a/1") is None
        and cache.get("a/2") == ["y"]
        and cache.get("a/3") == ["z"]
    )


async def test_rate_limit_error_and_gate(hass, aioclient_mock):
    url = github_api.search_url({"q": "x"})
    reset = str(int(time.time()) + 60)
    aioclient_mock.get(
        url,
        status=403,
        headers={"x-ratelimit-remaining": "0", "x-ratelimit-reset": reset},
    )
    with pytest.raises(github_api.GitHubSearchError) as exc:
        await github_api.search_repositories(hass, {"q": "x"})
    assert "rate limit" in str(exc.value).lower()
    assert "token" in str(exc.value).lower()
    assert exc.value.retry_after and exc.value.retry_after > 0
    calls = len(aioclient_mock.mock_calls)
    with pytest.raises(github_api.GitHubSearchError) as gated:
        await github_api.search_repositories(hass, {"q": "y"})
    assert "rate limit" in str(gated.value).lower()
    assert len(aioclient_mock.mock_calls) == calls


async def test_rate_limited_token_does_not_retry_anonymously(hass, aioclient_mock):
    url = github_api.search_url({"q": "x"})
    reset = str(int(time.time()) + 60)
    aioclient_mock.get(
        url,
        status=403,
        headers={"x-ratelimit-remaining": "0", "x-ratelimit-reset": reset},
    )
    with pytest.raises(github_api.GitHubSearchError) as exc:
        await github_api.search_repositories(hass, {"q": "x"}, token="test-token")
    assert "rate limit" in str(exc.value).lower()
    assert "token" not in str(exc.value).lower()
    assert len(aioclient_mock.mock_calls) == 1
