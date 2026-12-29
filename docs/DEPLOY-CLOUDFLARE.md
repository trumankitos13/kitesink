# Deploying KiteSink on Cloudflare

This site deploys as a **Cloudflare Worker with Static Assets** (the modern successor to
Pages). The repo already contains the Worker config, so deploying is mostly merging a pull
request: put the change on a branch, push that branch, open a pull request, and Atlas merges
it. The site redeploys once it is merged.

| What                | Config file           | Serves folder | Domain                  |
|---------------------|-----------------------|---------------|-------------------------|
| Main site           | `wrangler.jsonc`      | `public/`     | `kitesink.com` (+ `www`)|
| Vantix placeholder  | `vantix/wrangler.jsonc` | `vantix/`   | `vantix.kitesink.com`   |

> **Why not Pages?** A `wrangler.jsonc` was added when Cloudflare auto-configured Workers
> Builds for this repo. With that file present, Cloudflare deploys a **Worker**, not a Pages
> project — and a Worker route wins over a Pages custom domain. So we use Workers Static
> Assets for both. (If you ever want plain Pages instead, you must delete `wrangler.jsonc`
> *and* delete the Worker + its Workers-Build connection in the dashboard first.)

---

## The bug this just fixed

The original auto-generated `wrangler.jsonc` had `"assets": { "directory": "." }` — it served
the **repo root**, which has no `index.html` (the site lives in `public/`). Result:
`kitesink.com` returned a **404 with an empty body**. It now points at `./public`, so once
this lands on `main` and the Worker redeploys, the site loads.

---

## 1. DNS — get `kitesink.com` onto Cloudflare

If you registered the domain with Cloudflare, this is already done. Otherwise:
1. Dashboard → **Add a site** → `kitesink.com` → Free plan.
2. Point your registrar's nameservers at the two Cloudflare gives you.
3. Wait for the zone to go **Active**.

---

## 2. Main site Worker (`kitesink.com`)

The repo is already connected via Workers Builds (that's where `wrangler.jsonc` came from).
**To deploy: merge to `main` and the Worker rebuilds automatically.** Verify in the dashboard:

- **Workers & Pages → `kitesink`** → latest build is green, serving `./public`.
- **Settings → Domains & Routes** → BOTH hostnames must be listed as **Custom Domains**:
  `kitesink.com` (the canonical apex — every canonical/OG URL on the site uses it) and
  `www.kitesink.com`. Adding a Custom Domain also creates its proxied DNS record; a hostname
  that "can't be reached" is almost always just missing from this list. If adding the apex
  warns about a conflicting DNS record, delete the old grey-cloud `kitesink.com` A/AAAA/CNAME
  first, then re-add.
- Recommended: consolidate on the apex with a Redirect Rule (zone → **Rules → Redirect
  Rules**): when `Hostname equals www.kitesink.com` → 301 to
  `concat("https://kitesink.com", http.request.uri.path)`, preserving the query string.

If the Worker is **not** yet connected to the repo:
- **Workers & Pages → Create → Workers → Connect to Git** → pick this repo, leave the build
  defaults (it reads `wrangler.jsonc`), deploy. Then attach the domain as above.

### Deploy manually instead (optional)
```bash
npm i -g wrangler
wrangler login
wrangler deploy            # reads ./wrangler.jsonc, serves ./public
```

---

## 3. Vantix subdomain (`vantix.kitesink.com`)

`vantix.kitesink.com` currently doesn't resolve because no Worker/DNS exists for it yet.
There's a ready config at `vantix/wrangler.jsonc` (a separate Worker named `kitesink-vantix`).

**Connect a second Workers project** pointing at the `vantix/` folder:
- **Workers & Pages → Create → Workers → Connect to Git** → same repo.
- In the build settings set the **root directory** to `vantix` (so it uses
  `vantix/wrangler.jsonc` and serves that folder).
- Deploy, then **Settings → Domains & Routes → Add** `vantix.kitesink.com`.

Or manually:
```bash
cd vantix && wrangler deploy
# then add the custom domain in the dashboard
```

---

## Testing a branch before it goes live

Production only changes when `main` changes (or someone runs `wrangler deploy`). To look at a
branch — for example the 2027 refresh on `claude/wonderful-thompson-psvtdk` — without
touching production, use one of these. None of them were run when this section was written;
they are taken from Cloudflare's docs (links below), so check the dashboard wording as you go.

**A. Locally (nothing leaves your machine)**

```bash
git fetch origin claude/wonderful-thompson-psvtdk
```

```bash
git switch claude/wonderful-thompson-psvtdk
```

```bash
npx wrangler dev
```

Then open `http://localhost:8787`.

**B. A preview URL from your machine**

```bash
npx wrangler versions upload --preview-alias refresh-2027
```

This uploads a version *without deploying it* and gives it a URL of the form
`refresh-2027-kitesink.<your-subdomain>.workers.dev`. Aliases must be lowercase letters,
numbers and dashes, which is why the alias is given explicitly here instead of using the
branch name (it contains a `/`). Newer Wrangler (4.135.0+) also has `npx wrangler preview
--name refresh-2027`, which creates a Preview and does not promote it to production.

**C. Automatic previews for every branch push**

Workers & Pages → `kitesink` → **Settings → Build → Branch control → Enable Preview Builds**.
With that on, every push to a branch other than `main` runs the Preview command instead of
the deploy command. Cloudflare notes that Workers connected to Builds before "Worker
Previews" existed keep the older preview model until a one-time, irreversible switch — read
that prompt before accepting it.

**Things to know**

- Preview and version URLs are **public by default**. Put Cloudflare Access in front if you
  don't want the draft visible. (workers.dev preview URLs are served with `noindex`.)
- Version URLs need `workers_dev` enabled, and they don't run on the custom domain.
- A preview serves the branch's `public/` exactly as production would, including `_headers`.

Sources: [Build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/),
[Build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/),
[Previews](https://developers.cloudflare.com/workers/previews/),
[Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/).

---

## 4. Verify

```bash
curl -I https://kitesink.com            # expect HTTP 200
curl -I https://kitesink.com/about.html # 200
curl -I https://www.kitesink.com        # 301 → https://kitesink.com (with the redirect rule)
curl -I https://vantix.kitesink.com     # 200 (after step 3)
```
Then open `https://kitesink.com` and click through Home → About → Blog → the project pages.
A 404 on a real page means the asset path is wrong; a 404 on a *missing* path correctly serves
`public/404.html`.

---

## Updating later

Put the change on a branch (`git switch -c my-change`), commit it, push that branch
(`git push -u origin HEAD`) and open a pull request. Atlas merges it. Once it is merged, Workers
Builds rebuilds and redeploys each connected Worker automatically (`kitesink` → `public/`,
`kitesink-vantix` → `vantix/`).

## Telling Bing what changed (IndexNow)

Nothing runs this by itself. After a merge has deployed, from an up-to-date `main`:

```bash
python3 scripts/indexnow.py <commit that was live before> --send
```

Leave out `--send` to see the list first. The key file in `public/` is public by design.

## Gotchas

- **Apex / `www` / `vantix` "can't resolve"** = no proxied DNS record yet. Adding the hostname
  as a Custom Domain on the Worker (step 2/3) creates it.
- **Merged but the site didn't update?** Check, in order: the Workers Build ran and is green
  (Deployments tab; if no build triggered, Settings → Builds branch control must watch `main`);
  your browser cache (private tab); and that the hostname you're checking is attached to *this*
  Worker, not an older Worker/Pages project — a Worker route wins over a Pages custom domain.
- **Still 404 after deploy?** Confirm the `kitesink` Worker's latest build is green and that
  `wrangler.jsonc` shows `directory: ./public`. Purge cache: zone → **Caching → Purge
  Everything**.
- **Campground screenshots** still need to be added to `public/site_assets/` (see README); the
  page degrades gracefully without them.
- **Contact email** `hello@kitesink.com` has an enabled forwarding rule to a verified
  destination (routing ready and synced, checked 2026-10-10). See README for verification scope.
