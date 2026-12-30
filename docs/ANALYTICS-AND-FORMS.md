# Analytics and forms

Analytics, forms and tool counts. This page says where each is switched on and how to check it.

---

## 1. Analytics (Cloudflare Web Analytics)

Cookie-free, with no personal data collected, so no consent banner is needed.

It is switched on in the Cloudflare dashboard, not in this repository: **Web Analytics →
Add a site → `kitesink.com`**, using the automatic setup. Cloudflare then adds its script
to each page as it serves it. There is no token in `public/ks.js` and nothing to deploy.

- **Do not paste a snippet or token into the site as well.** Two scripts would count every
  visit twice.
- **No header change is needed.** The CSP in `public/_headers` allows the script from
  `https://static.cloudflareinsights.com`, and automatic setup reports to the site's own
  origin (`/cdn-cgi/rum`), which `connect-src 'self'` covers. Only a hand-pasted snippet
  reports to `cloudflareinsights.com`, which the CSP does not allow.
- **Checking it.** Open the site in a browser, then DevTools → Network, and look for a
  `POST` to `/cdn-cgi/rum`. `curl` will not show the script: Cloudflare adds it for
  browsers only.

Source: https://developers.cloudflare.com/web-analytics/faq/

---

## 2. Forms (Web3Forms)

Five forms post to email through one shared helper, `ksSubmitForm` in `public/ks.js`:

| Form | Where |
|---|---|
| Consulting enquiry | `consulting.html`, `#contact` |
| Vantix list | `vantix.html`, `#join` |
| Listening Club question | `listening-club.html` |
| Campground suggestion box | `campground-tycoon/roadmap.html` |
| Song of the Day support | `song-of-the-day/support.html` |

The access key is `KS_FORM_KEY` at the top of `public/ks.js`. Every form emails the inbox
that key was registered with at https://web3forms.com. To change the inbox, register a new
key there and replace the constant. An empty key puts the forms in a demo mode that
confirms to the visitor and sends nothing.

The helper sends a JSON `POST` to `https://api.web3forms.com/submit`, which `connect-src`
in `public/_headers` names explicitly.

**Built in:**
- **Honeypot.** Each form has a hidden `botcheck` field; a submission that fills it is dropped.
- **States.** Sending, success and error messages, announced to screen readers.
- **Where an enquiry came from.** The consulting form records `?via=` from the address in a
  "Found via" line, which is how enquiries from the plain-text pages are counted.

**After any deploy that touches `ks.js`,** send one real consulting enquiry from
`/consulting?via=ai-assistant#contact` and confirm it arrives with that line.

---

## 3. Privacy page and Worker logs

`/privacy` (`public/privacy.html`) says what the site counts and keeps. Change it in the same
pull request as anything that changes what is true there: a new third-party embed, a new
form, a new count.
Whoever embeds a new outside player (such as the club's Spotify playlist) updates `/privacy`
section 05 in the same change.

`wrangler.jsonc` keeps Workers Logs on with `invocation_logs: false`, so no record of each
request (which can include the visitor's IP address) is kept. Errors are still logged.

---

## 4. Tool counts (Workers Analytics Engine)

How often each tool is used. Only the tool's name is sent and stored: nothing typed, no
cookie, no id, no address and nothing in browser storage.

**What counts,** at most once per tool per page load:

- **Split sheet and press kit:** a copy that worked, or their Print button. A cancelled
  print still counts, and Ctrl+P / ⌘P does not.
- **Calculators and checklists:** the visitor's first change or button press inside the tool.
- Opening a page counts nothing.

**Names:** `split-sheet`, `press-kit`, `royalty-rate`, `unclaimed-checklist`, `id-check`, and
`fitness-` plus `macros`, `reps`, `sets`, `loads`, `comeback`, `zones`, `travel`, `attempts`,
`bodyfat`, `ffmi`, `supplements`, `activity`, `plan` (the attempt calculator and
return-to-lifting pages use `attempts` and `comeback`). The list is in `public/ks.js` and in
`worker/tool-count.js`: change both together.

**How it works.** `ksCount(name)` in `public/ks.js` sends the name with
`navigator.sendBeacon("/", name)`. `worker/tool-count.js` answers every `POST /` with 204 and
writes one point only when the host is `kitesink.com`, the browser says the request is
same-origin and the body is exactly a listed name. Blockers, closed tabs and errors lose
counts, so read the numbers as a minimum. Anyone can fake one, so use them only to guide
choices.

**Switched on in:** `wrangler.jsonc` (`analytics_engine_datasets`, binding `TOOL_USES`,
dataset `kitesink_tool_uses`). Analytics Engine must also be enabled on the Cloudflare
account, or publishing fails with error 10089.

**Reading it.** Cloudflare keeps the points for three months. Uses per tool per Central day:

```sql
SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY, 'America/Chicago') AS day,
       blob1 AS tool, SUM(_sample_interval) AS uses
FROM kitesink_tool_uses
WHERE timestamp >= NOW() - INTERVAL '35' DAY
GROUP BY day, tool ORDER BY day, tool
```

Send it to the
[Analytics Engine SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/)
with `CLOUDFLARE_ANALYTICS_TOKEN` (permission: Account Analytics, Read):

```sh
curl "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/analytics_engine/sql" \
  --header "Authorization: Bearer $CLOUDFLARE_ANALYTICS_TOKEN" --data-binary @query.sql
```

**Checking it.** Only possible on the live site: use one tool, wait a few minutes, run the
query, and that tool shows under today.
