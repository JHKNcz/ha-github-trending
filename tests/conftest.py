"""Shared fixtures: trending pages, a faked frontend, a set-up integration."""

import pytest
from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, UrlManager
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.github_trending import github_api, topics
from custom_components.github_trending.const import (
    CONF_COUNT,
    CONF_INTERVAL_HOURS,
    DOMAIN,
    WINDOWS,
)

URL = "https://github.com/trending?since={}"


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Let the hass fixture find custom_components/github_trending."""
    yield


@pytest.fixture(autouse=True)
async def setup_frontend_dependencies(hass):
    """http must be real (the card is served through it); frontend cannot build."""
    assert await async_setup_component(hass, "http", {})
    hass.config.components.add("frontend")
    hass.data.setdefault(DATA_EXTRA_MODULE_URL, UrlManager(lambda *_: None, []))


def _article(index: int, *, today: int | None, desc: str) -> str:
    delta = f"<span>{today:,} stars today</span>" if today is not None else ""
    return f"""<article class="Box-row">
<h2 class="h3"><a href="/owner/repo{index}">repo{index}</a></h2>
<p class="col-9 color-fg-muted my-1 pr-4">{desc}</p>
<span itemprop="programmingLanguage">Python</span>
<a href="/owner/repo{index}/stargazers"> <svg class="octicon"><path d="M8 .25"></path></svg> {1000 + index:,} </a>
{delta}
</article>"""


@pytest.fixture
def make_page():
    """Return a factory producing a trending page with N usable articles."""

    def _make(
        count: int = 12, *, today: int | None = 42, desc: str | None = None
    ) -> str:
        articles = [
            _article(i, today=today, desc=desc or f"Description of repo{i}.")
            for i in range(count)
        ]
        return "<html>" + "".join(articles) + "</html>"

    return _make


@pytest.fixture
def mock_topics_search(aioclient_mock):
    """Register GitHub Search responses for batched topic lookups."""

    def _register(names, mapping=None):
        mapping = mapping or {}
        for batch in topics.batch_names(names):
            items = [{"full_name": n, "topics": mapping.get(n, [])} for n in batch]
            aioclient_mock.get(
                github_api.search_url(
                    {"q": topics.build_query(batch), "per_page": "100"}
                ),
                json={"items": items},
            )

    return _register


@pytest.fixture
async def setup_integration(hass, aioclient_mock, make_page, mock_topics_search):
    """Set up the integration with all three windows mocked."""
    for since in WINDOWS:
        aioclient_mock.get(URL.format(since), text=make_page())
    mock_topics_search(
        [f"owner/repo{i}" for i in range(10)], {"owner/repo0": ["ai"]}
    )
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_COUNT: 10, CONF_INTERVAL_HOURS: 6},
        options={},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry
