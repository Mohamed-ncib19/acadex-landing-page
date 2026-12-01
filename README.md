# Acadex — landing site

The public site of **Acadex**, the offline school management app for Windows:
https://acadex-rust.vercel.app/

One page per language (`/fr/`, `/ar/`, `/en/`), built around the app's **3-day
free trial**: download, use everything for 3 days, then choose a plan; we call,
the visitor pays once, and receives a code for a licence for life. A static site
with a small build of its own: the published files are committed and the host
serves the folder as it is.

## How it is made

```
src/page.html            the page, with data-i18n hooks
src/i18n/{ar,fr,en}.json every text of the page, the order form and the shared texts
assets/plans.js          the three plans and their prices, in dinars
site.config.json         address of the site, contacts, analytics, verification codes
scripts/redirects.mjs    the 14 old addresses and where they lead
        │
        ▼  node scripts/build.mjs
ar/ fr/ en/              one pre-rendered page per language
ar/… fr/…                a small redirect page at each of the 14 old addresses
index.html 404.html sitemap.xml robots.txt
```

- `assets/site.css`, `assets/site.js` and the other assets are addressed with a
  fingerprint (`?v=…`), so they are cached for a year and never served stale.
- No inline script: the security policy (`vercel.json`) refuses it.
- Fonts are served by the site itself (`assets/fonts/`, licences in its
  `README.txt`): Bricolage Grotesque for headings and Geist for text in French
  and English, Alexandria for Arabic. No request to a font service.
- The page of each language is complete in its raw HTML (texts, prices,
  structured data). The script only adds behaviour: the order form and the
  hash that opens it on a plan, the installer's version label, a reveal on
  scroll. The demo video is a plain player that needs no script.
- Prices are in dinars only (`150 DT`, `249 DT`, `299 DT`), written the same way
  in the three languages. There is no country or currency picker.

## Commands

| Command | What it does |
| --- | --- |
| `node scripts/build.mjs` | Writes the published files |
| `node scripts/build.mjs --check` | Fails when a published file is out of date |
| `node --test` | Runs the tests (they also run the check above) |
| `node scripts/preview.mjs` | Serves the site on http://localhost:4173 with the redirects and headers of `vercel.json` |
| `ORDERS=fake node scripts/preview.mjs` | Same, and the order form succeeds without saving anything |
| `node scripts/shots.mjs` | Screenshots of the pages at phone, tablet and desktop widths, into `.shots/` (run the preview first; needs Chrome) |
| `node scripts/og.mjs` | Redraws the share images `assets/og-{ar,fr,en}.jpg` (needs Chrome); then run the build |

After any change to a source: build, test, commit the sources **and** the
published files together.

## Addresses

| Address | After |
| --- | --- |
| `/` | Redirects to `/ar/`, `/en/` or `/fr/` from the browser's language (`vercel.json`); the query string is kept |
| `/ar/` `/fr/` `/en/` | The page: `src/page.html` + `src/i18n/<lang>.json` |
| `/download` | Redirects to the installer feed; public |
| The 14 addresses of the former site (pricing, four features, two segments, in French and Arabic) | 301 to the matching section of the page (`#plans`, `#features`, `#who`) |
| Anything else | `404.html`, which links to the three languages |

The 14 addresses are listed once, in `scripts/redirects.mjs`. From it come the
42 rules of `vercel.json` (each address with and without its last slash; the
Arabic ones also percent-encoded) and 14 small pages (`noindex`, canonical,
`<meta refresh>`, one link) for a host that ignores `vercel.json`. The sitemap
lists three addresses.

## The app's link

The app opens the site's order form with its own link, on the root:

```
https://acadex-rust.vercel.app/?rc=<request code>&from=app#order-<plan>
```

The host redirects `/` to a language from the browser's language and keeps the
query; the browser re-attaches the fragment. On the page, the logo and the
language links keep the query (and a language link the `#order-…` the page
arrived with), so switching language keeps the request code.

- `#order-essentiel`, `#order-plus` or `#order-complet` opens the form on that
  plan; a bare `#order` opens it on Complet.
- `rc` is the machine's request code (`ACX-R-…`). The form checks its shape,
  shows it as one quiet line (« Poste reconnu : … ») and sends it as
  `request_code`. A malformed `rc` is dropped silently: the order still goes
  through.
- `from=app` only changes the words of the confirmation: the visitor is told to
  keep Acadex open and paste the code under « J'ai mon code » (no download
  button, since the app is already installed).
- `api/order-notion.js` writes the request code into the Notion column whose
  name says « demande » or « request » (else one whose name contains « code »,
  leaving aside activation code, reference, licence, key, postal and promo
  codes). When the table has no such column, the code is written in the page's
  text, with the origin (`application` or `site`). Nothing has to be prepared in
  Notion.

## Prices

Prices come from `assets/plans.js`: Essentiel 150 DT, Plus 249 DT (before 450 DT),
Complet 299 DT (before 600 DT), one payment, licence for life. The texts carry
placeholders (`{p1}`, `{p2}`, `{p3}`) that the build fills; the page never reads a
live service.

## Orders

Every plan button opens the order form (`<dialog id="order-dialog">`); a link
can open it too (`/fr/#order-plus`). Nothing is paid at this step: we call first.
The form asks for a name and a phone and posts to `api/order-notion.js`, a Vercel
function that writes the request into a Notion database and answers with a
reference (`ACX-O-…`). If the request cannot be saved, the visitor can try
again or reach us directly by WhatsApp, phone or e-mail; the WhatsApp link opens
on a message that names the chosen plan and, for a visitor from the app, the
request code.

Environment variables on Vercel: `NOTION_API_KEY`, `NOTION_DATABASE_ID`,
`NOTION_PAGE_ID`.

What the endpoint refuses (`tests/order-api.test.js`):

- a request whose hidden trap field is filled (only a bot fills it): 400, nothing saved;
- more than 5 saved requests a minute, or 20 an hour, from one visitor: 429 — the
  form then shows its « too many requests » message;
- a request over 4 KB: 413.

When Notion refuses a request, its answer goes to the function's log on Vercel
(without the visitor's name or phone) and the browser only learns that the
request was not saved.

Limits to know: the count of requests lives in the memory of the running
function — it starts again when Vercel restarts it, and each running copy counts
on its own. It stops a loop or a crude bot; a shared counter (Vercel KV, Upstash)
would be the next step if spam appears. Default database and page identifiers
are written in the file; they are not secrets (the key is `NOTION_API_KEY`, only
on Vercel).

## Measurement

`assets/analytics.js` records these events, with one naming scheme:
`download_click`, `plan_request_open`, `order_submit_success`,
`order_submit_failure`, `whatsapp_click`, `phone_click`, `email_click`,
`language_switch`, `demo_video_play`. Each carries the language
and, when the visit came from a campaign link, `utm_source`, `utm_medium`,
`utm_campaign`. The order form is observed from the outside; its code is not
touched.

**With no provider set, nothing leaves the browser.** In the console,
`acadexEvents` lists what was measured and `acadexSource()` shows the campaign.

### Analytics: turning a provider on

1. In `site.config.json`:
   `"analytics": { "provider": "plausible", "site": "acadex-rust.vercel.app", "script": "" }`
   (`plausible`, `umami` or `ga4`; `site` is the domain for Plausible, the
   website id for Umami, the measurement id for GA4; `script` only for a
   self-hosted or per-site script address).
2. In `vercel.json`, add the provider's origins to the `Content-Security-Policy`:

   | Provider | `script-src` | `connect-src` |
   | --- | --- | --- |
   | Plausible | `https://plausible.io` | `https://plausible.io` |
   | Umami | `https://cloud.umami.is` | `https://cloud.umami.is https://api-gateway.umami.dev` |
   | GA4 | `https://www.googletagmanager.com` | `https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com` |

3. `node scripts/build.mjs`, `node --test` (a test fails if the policy does not
   allow the provider), commit, publish.
4. In the provider's dashboard, declare the events above as goals / custom events.

Plausible and Umami use no cookie. GA4 does: the site has no consent banner, so
GA4 should not be turned on without adding one.

### Search engines

`"verification": { "google": "<code>", "bing": "<code>" }` in `site.config.json`
adds the two ownership tags to every page. Then submit
`https://acadex-rust.vercel.app/sitemap.xml` in Google Search Console and Bing
Webmaster Tools.

### Campaign links

`docs/marketing/campaign-links.md`. The campaign is attached to the measured
events; it is **not** stored with the order itself (owner's decision,
2026-11-22: analytics only, the order request is not changed).

## Tests

```
node --test
```

The logic modules (plans, order form), the order route, the words (the three
dictionaries hold the same keys, the fixed French is used word for word, no
forbidden sentence), the page (one `h1`, the sections in order, the plan
buttons, no inline script), its script, the look, the published files, the
fourteen old addresses, the sitemap, the 404 page, security headers, caching and
measurement.

The order dialog's behaviour (the hash at load and when it changes, closing,
the back button, the language switch) is proven by a manual walk in a browser;
the script's tests only pin that the wiring exists.

## Publishing

Work happens on a branch from `main`, shown on the local preview
(`node scripts/preview.mjs`) before anything else. Merging to `main` and pushing
it publishes the site, and it is done only when **both** are true:

1. the app release that carries the trial is on the installer feed (the page
   promises a 3-day trial and its download button must give it);
2. the owner says go.

- GitHub: `Mohamed-ncib19/acadex-landing-page`. Vercel (framework « None », no
  build command) serves the `main` branch at https://acadex-rust.vercel.app/.
- A push to `main` publishes when the repository is connected in Vercel
  (*Settings → Git*). Otherwise: `vercel --prod` from this folder.
- `.vercelignore` keeps `src/`, `scripts/`, `tests/`, `docs/`, `.shots/` and
  `.superpowers/` off the host.
- A custom domain: change `origin` in `site.config.json`, rebuild, publish, then
  redirect the old address to the new one.

After a deploy, check:

```
curl -sI https://acadex-rust.vercel.app/ | grep -i -E "^HTTP|^location"           # 307 to a language
curl -sI "https://acadex-rust.vercel.app/?utm_source=test" | grep -i "^location"  # the query is kept
curl -sI https://acadex-rust.vercel.app/fr/tarifs/ | grep -i -E "^HTTP|^location" # permanent redirect to /fr/#plans
curl -sI "https://acadex-rust.vercel.app/fr/tarifs/?utm_source=test" | grep -i "^location" # expect /fr/?utm_source=test#plans
curl -sI https://acadex-rust.vercel.app/fr/ | grep -i -E "content-security|strict-transport"
curl -s  https://acadex-rust.vercel.app/sitemap.xml | grep -c "<loc>"             # 3
```

The local preview places a kept query before the destination's anchor
(`/fr/?utm_source=test#plans`); how the real host joins a query to a destination
that has an anchor is only known from the `tarifs` check above, after the first
deploy.

## The app's download and version

The download button goes to `/download`, which redirects to the update feed
(`https://acadex-backup.zglm.workers.dev/updates/latest`); the feed redirects to
the current installer, published by the app's CI on every push to its
`production` branch. The version shown on the page is read from the same feed;
if it cannot be reached, or the feed holds a pre-release (alpha, beta, rc), the
label stays hidden.

`downloads/` (ignored by git and by the host) may hold a local installer. Files
offered by the site itself live in `assets/files/`.

## Off-page material

`docs/marketing/`: video texts, directory listing, review request, campaign
links, screenshots. `scripts/list_to_csv.py` converts a published list of
schools (PDF, Excel) to CSV. `scripts/make_pay_template.py` rebuilds the pay
spreadsheets of `assets/files/`.

## À propos

Fourniture de services de conception et de développement de solutions et de produits numériques au profit des particuliers et des entreprises dans différents secteurs d’activité, notamment la création et le développement de sites web, d’applications mobiles, de plateformes numériques et de systèmes informatiques sur mesure, ainsi que la fourniture de services d’exploitation, de maintenance, de mise à jour et de gestion des infrastructures techniques à l’aide des équipements informatiques (ordinateurs).
