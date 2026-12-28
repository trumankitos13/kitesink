"""The byline and Article markup of the pages marked "article" in a routes.json.

The date is read from the page's own records, never from the clock or the build date."""
import html
import json
import re

SITE = "https://kitesink.com"
AUTHOR = "Truman Kitos-Lindsey"
MONTHS = ("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")


def day(iso):
    year, month, date = (int(x) for x in iso.split("-"))
    return f"{date} {MONTHS[month - 1]} {year}"


def blocks(slug, url, headline, data, corrections, what):
    """(byline, script) for one page. data is the page's content file. A table whose rows carry
    a checked date says "Last checked" with its oldest row; any other page says when its
    <what> were retrieved. dateModified is the later of that and the page's last correction."""
    rows = data.get("rows")
    if rows:
        label, dates = "Last checked", [min(r["as_of"] for r in rows)]
    else:
        sources = data["sources"].values() if isinstance(data["sources"], dict) else data["sources"]
        dates = sorted(s["retrieved"] for s in sources if s.get("retrieved"))
        label = f"{what} retrieved"
    if not dates:
        raise SystemExit(f"{slug}: no checked or retrieved date to show")
    first, last = dates[0], dates[-1]
    when = f'<time datetime="{first}">{day(first)}</time>'
    if last != first:
        when += f' to <time datetime="{last}">{day(last)}</time>'
    byline = f'\n        <p class="k-small" style="margin-top:12px">By <a href="/about">{AUTHOR}</a>. {label} {when}.</p>'
    ids = {e["id"] for e in data.get("entries", []) + data.get("rows", [])}
    modified = max([last] + [c["date"] for c in corrections if c.get("entry") in ids])
    doc = {
        "@context": "https://schema.org", "@type": "Article",
        "headline": html.unescape(re.sub(r"<[^>]+>", "", headline)), "url": url, "mainEntityOfPage": url,
        "author": {"@type": "Person", "name": AUTHOR, "url": SITE + "/about"},
        "publisher": {"@type": "Organization", "name": "KiteSink", "url": SITE + "/"},
        "dateModified": modified,
    }
    return byline, '\n<script type="application/ld+json">' + json.dumps(doc, ensure_ascii=False).replace("</", "<\\/") + "</script>"
