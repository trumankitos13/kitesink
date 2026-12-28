#!/usr/bin/env python3
"""Tell IndexNow (Bing and others) which pages of kitesink.com a deploy changed.

    python3 scripts/indexnow.py <commit that was live before>          # list them, send nothing
    python3 scripts/indexnow.py <commit that was live before> --send   # after the deploy is live

Only sitemap pages whose HTML differs from that commit are listed, including pages that were
added or removed. A change to the ?v= cache number alone does not count. The key is public by
design: IndexNow proves ownership by reading public/<key>.txt from the site."""
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://kitesink.com"
KEY = "525059da019d619ff9d34c2260dddce0"
AGENT = {"User-Agent": "kitesink-indexnow/1.0"}   # Cloudflare refuses Python's default name (403)


def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True, check=True).stdout


def pages(ref):
    """{address: page text without cache numbers} for every sitemap page at a commit."""
    files = set(git("ls-tree", "-r", "--name-only", ref, "public").split())
    found = {}
    for url in re.findall(r"<loc>(.*?)</loc>", git("show", f"{ref}:public/sitemap.xml")):
        path = url[len(SITE):].strip("/") or "index"
        name = next((n for n in (f"public/{path}.html", f"public/{path}/index.html") if n in files), None)
        if name:
            found[url] = re.sub(r"\?v=[0-9.]+", "", git("show", f"{ref}:{name}"))
    return found


def main(argv):
    send = "--send" in argv
    refs = [a for a in argv if a != "--send"]
    if len(refs) != 1:
        print(__doc__)
        return 2
    before, after = pages(refs[0]), pages("HEAD")
    changed = sorted(u for u in before.keys() | after.keys() if before.get(u) != after.get(u))
    print("\n".join(changed) or "No page changed.")
    if not send or not changed:
        print(f"{len(changed)} address(es). Nothing sent.")
        return 0
    with urllib.request.urlopen(urllib.request.Request(f"{SITE}/{KEY}.txt", headers=AGENT), timeout=20) as reply:
        if reply.read().decode().strip() != KEY:
            raise SystemExit("the key file is not live yet; deploy first")
    body = json.dumps({"host": "kitesink.com", "key": KEY, "keyLocation": f"{SITE}/{KEY}.txt", "urlList": changed}).encode()
    request = urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={**AGENT, "Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(request, timeout=30) as reply:   # an error status raises
        print(f"Sent {len(changed)} address(es): HTTP {reply.status}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
