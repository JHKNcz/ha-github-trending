"""Parsing of github.com/trending pages."""

import pytest

from custom_components.github_trending import parser as gt

ARTICLE = '''<article class="Box-row">
<h2 class="h3"><a data-x="1" href="/mksglu/context-mode">context-mode</a></h2>
<p class="col-9 color-fg-muted my-1 pr-4">Free, local plugin that keeps tool output out.</p>
<span itemprop="programmingLanguage">JavaScript</span>
<a href="/mksglu/context-mode/stargazers"> <svg aria-label="star" class="octicon octicon-star"><path d="M8 .25a.75.75 0 0 1 .673.4l1.882 3.815"></path></svg> 37,581 </a>
<span>1,273 stars today</span>
</article>'''


def test_extracts_repo_stars_today_lang_desc():
    items = gt.parse_page(ARTICLE)
    assert len(items) == 1
    item = items[0]
    assert item["repo"] == "mksglu/context-mode"
    assert item["stars"] == 37581
    assert item["today"] == 1273
    assert item["lang"] == "JavaScript"
    assert item["desc"].startswith("Free, local plugin")


def test_values_are_raw_ints_without_preformatted_strings():
    item = gt.parse_page(ARTICLE)[0]
    assert isinstance(item["stars"], int)
    assert isinstance(item["today"], int)
    assert set(item) == {"repo", "stars", "today", "lang", "desc"}


def test_missing_today_and_lang_are_none():
    html = ARTICLE.replace("<span>1,273 stars today</span>", "").replace(
        '<span itemprop="programmingLanguage">JavaScript</span>', ""
    )
    item = gt.parse_page(html)[0]
    assert item["today"] is None
    assert item["lang"] is None


def test_broken_item_is_skipped_not_fatal():
    broken = ARTICLE.replace("37,581", "???")
    items = gt.parse_page(ARTICLE + broken)
    assert len(items) == 1
    assert items[0]["repo"] == "mksglu/context-mode"


def test_abbreviated_star_count_is_skipped():
    assert gt.parse_page(ARTICLE.replace("37,581", "37.6k")) == []


def test_missing_stargazers_link_is_skipped():
    html = ARTICLE.replace(
        '<a href="/mksglu/context-mode/stargazers">', "<a>"
    ).replace("</a>", "</a>")
    assert gt.parse_page(html) == []


def test_no_articles_gives_empty_list():
    assert gt.parse_page("<html>nope</html>") == []


def test_description_is_capped_at_max_desc():
    long_desc = "word " * 200
    html = ARTICLE.replace(
        "Free, local plugin that keeps tool output out.", long_desc
    )
    desc = gt.parse_page(html)[0]["desc"]
    assert len(desc) <= gt.MAX_DESC + 1
    assert desc.endswith("\u2026")


def test_fewer_than_min_items_is_an_error():
    with pytest.raises(gt.TrendingParseError):
        gt.ensure_enough([{"repo": "a/b"}] * (gt.MIN_ITEMS - 1))


def test_enough_items_pass_through():
    items = [{"repo": f"a/b{i}"} for i in range(gt.MIN_ITEMS)]
    assert gt.ensure_enough(items) == items
