"""Parse github.com/trending pages into plain data.

Pure functions, no network and no Home Assistant imports: the pages are
scraped HTML, so everything here is about tolerating markup drift loudly
instead of producing wrong numbers.
"""

from __future__ import annotations

import re

from .const import MAX_DESC, MIN_ITEMS

TAG = re.compile(r"<[^>]+>")
ARTICLE = re.compile(r'<article class="Box-row[^"]*">(.*?)</article>', re.S)
STARS = re.compile(r"([\d,]+)\s*$")
TODAY = re.compile(r"([\d,]+)\s+stars?\s+today")
LANG = re.compile(r'itemprop="programmingLanguage">([^<]+)<')
DESC = re.compile(r'<p class="col-9[^"]*">(.*?)</p>', re.S)


class TrendingParseError(Exception):
    """Raised when a page does not contain enough usable entries."""


def _text(fragment: str) -> str:
    """Strip tags and collapse whitespace."""
    return re.sub(r"\s+", " ", TAG.sub(" ", fragment)).strip()


def clip_text(text: str, limit: int) -> str:
    """Cut at a word boundary so the card never shows half a word."""
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0] + "…"


def _parse_article(article: str) -> dict:
    """Parse one <article>; raises when the markup is not what we expect."""
    repo = re.search(r'<h2[^>]*>.*?href="/([^"]+)"', article, re.S).group(1)
    stars = re.search(
        r'href="/' + re.escape(repo) + r'/stargazers"[^>]*>(.*?)</a>', article, re.S
    )
    if stars is None:
        raise ValueError("no stargazers link")
    stars_text = _text(stars.group(1))
    # The anchor wraps an <svg>; the count is the trailing number. Anything
    # else ("37.6k", "1.2m", a renamed anchor) is a markup drift we must not
    # turn into a wrong number, so it raises and the item is skipped.
    count_match = STARS.search(stars_text)
    if count_match is None:
        raise ValueError(f"unexpected star count {stars_text!r}")
    today = TODAY.search(article)
    lang = LANG.search(article)
    desc = DESC.search(article)
    return {
        "repo": repo,
        "stars": int(count_match.group(1).replace(",", "")),
        "today": int(today.group(1).replace(",", "")) if today else None,
        "lang": lang.group(1).strip() if lang else None,
        "desc": clip_text(_text(desc.group(1)), MAX_DESC) if desc else None,
    }


def parse_page(html: str) -> list[dict]:
    """Parse trending articles out of one page; skip ones we cannot read."""
    items = []
    for article in ARTICLE.findall(html):
        try:
            items.append(_parse_article(article))
        except (AttributeError, ValueError):
            continue
    return items


def ensure_enough(items: list[dict]) -> list[dict]:
    """Refuse half-broken data: a real page never yields fewer than MIN_ITEMS."""
    if len(items) < MIN_ITEMS:
        raise TrendingParseError(f"only {len(items)} items parsed")
    return items
