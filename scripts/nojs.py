"""The menu a reader gets with scripts off. ks.js draws the header, so without it there are no menu links.

The links come from the SECTIONS list in public/ks.js, so there is one list to keep. build_fitness.py and
build_music.py add the menu to the pages they write; build_agent_files.py adds it to every other page.
"""
from __future__ import annotations

import re
from pathlib import Path

KS_JS = Path(__file__).resolve().parent.parent / "public" / "ks.js"
BEGIN, END = "<!-- nojs:menu, written by the build -->", "<!-- /nojs:menu -->"
STYLE = ("[data-ks]:empty{display:none}"
         ".ks-nojs{display:flex;flex-wrap:wrap;gap:4px 8px;padding:8px 14px;background:#ece2cb;border-bottom:1px solid #c9bda0;"
         "font:600 14px/1.4 system-ui,sans-serif}"
         ".ks-nojs a{color:#23402b;padding:6px 8px;text-decoration:underline}")


def menu() -> str:
    block = re.search(r"var SECTIONS = \[(.*?)\];", KS_JS.read_text(encoding="utf-8"), re.S)
    links = re.findall(r'label: "([^"]+)",\s*href: "([^"]+)"', block.group(1) if block else "")
    if not links:
        raise SystemExit("public/ks.js: could not read SECTIONS")
    items = "".join(f'<a href="{href}">{label}</a>' for label, href in [("Home", "/"), *links])
    return f'{BEGIN}\n<noscript><style>{STYLE}</style><nav class="ks-nojs" aria-label="Site">{items}</nav></noscript>\n{END}\n'


def add(page: str, name: object = "a page") -> str:
    """Put the menu at the top of <body>, or bring an existing one up to date. A page whose <body> line it cannot
    read stops the build, so no page is left without the menu unnoticed."""
    page = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END) + r"\n", "", page, flags=re.S)
    found = re.search(r'<body[^>]*>\n(?:<a class="k-skip"[^\n]*</a>\n)?', page)
    if not found:
        raise SystemExit(f"{name}: no <body> tag alone on its line, so the scripts-off menu has nowhere to go")
    return page[:found.end()] + menu() + page[found.end():]
