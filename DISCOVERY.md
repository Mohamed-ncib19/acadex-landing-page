# Acadex website rebuild — discovery

**Date:** 2026-11-30  
**Site repository:** `D:\acadex`  
**Working branch:** `content-redesign`, commit `d4dd0a1`, clean and pushed  
**Production branch:** `main`, commit `e29d6e0`  
**Desktop repository read for compatibility only:** `D:\School Management System` (not modified)

This document records what exists today, what the rebuild brief requires, and where the two do not meet. Facts below come from the repository, its generated output, its tests and a read-only inspection of the desktop app’s licence code. No product claim, statistic, testimonial or licence behaviour has been invented.

---

## 1. Executive summary

The current site is a **hand-written static generator** for the French, English and Arabic home pages, plus French/Arabic content pages. It is deployed on Vercel as static files with two small serverless functions (`/api/geo`, `/api/order-notion`). It has no database, no admin, no quiz, no private delivery and no Meta tracking.

The existing stack can serve static marketing pages and serverless endpoints. It does **not** provide SSR or an application runtime. The rebuild adds a stateful funnel, authenticated admin, persistent leads/orders, signed licence delivery, private expiring downloads and deduplicated server-side tracking. Those features would require building a bespoke application layer around the static generator. A migration to **Next.js App Router + TypeScript + Tailwind + next-intl** is therefore recommended; the alternative is recorded in §12.

One constraint is more important than the stack: **the desktop app’s activation codes are not `ACX-L-XXXXXX`.** They are signed, Ed25519, PC-bound codes with the prefix `ACX-A-`, issued from an `ACX-R-` request code shown by the installed app. The website currently has no licence signer. The rebuild must not change that desktop format. §7 and `OPEN_ITEMS.md` record the decision that is needed before the paid-delivery phase.

---

## 2. Current stack and build

| Area | Current state |
| --- | --- |
| Runtime | Node.js on Vercel; no framework |
| Package manifest | **None.** There is no `package.json`, lockfile or installed dependency directory in this repository |
| Build | `node scripts/build.mjs` writes the committed output; `node --test` runs the tests |
| Preview | `node scripts/preview.mjs`, port 4173, emulates Vercel redirects/headers and can fake the order endpoint |
| Rendering | Pre-rendered HTML per language, generated from `src/page.html`, `src/i18n/*.json`, `site.config.json` and Markdown files in `src/pages/` |
| Client JS | Plain ES5/ES2015 scripts under `assets/`; no bundler |
| Serverless | Vercel functions in `/api`: `geo.js`, `order-notion.js` |
| Database | None. Orders go to Notion only |
| Auth | None. `/admin` does not exist |
| Styling | One hand-written CSS file, custom properties, dark-only visual system |
| Tests | `node --test`, **67/67 passing**; the suite also runs the build freshness check |
| Deploy | Vercel project `acadex`; generated files are committed and served with no build step; GitHub `Mohamed-ncib19/acadex-landing-page` |

The published files are part of the repository. Any source change must be followed by a build, test run and commit of the generated files. `.vercelignore` excludes `src/`, `scripts/`, `tests/`, `docs/` and `downloads/` from the host.

### Consequences for the rebuild

- There is no `next`, React, TypeScript, Tailwind, test runner, ORM, auth library or rate-limit store to reuse.
- The current generator uses string replacement and regexes. It is small and well tested, but it is not a suitable base for authenticated server-rendered admin screens.
- The 67 tests encode the old funnel: country/currency selection, old order dialog, public `/download`, download CTAs, nine-step transcript and comparison table. Those tests will be replaced, not merely extended.

---

## 3. Routes and content inventory

### Published today

| Route | Source | Notes |
| --- | --- | --- |
| `/` | `vercel.json` redirect + `index.html` fallback | Chooses `/ar/`, `/en/` or `/fr/` from `Accept-Language`; falls back to French. No language cookie is read. The root stub uses a meta refresh for hosts that ignore `vercel.json` |
| `/fr/`, `/en/`, `/ar/` | `src/page.html` + `src/i18n/<lang>.json` | Three home pages; Arabic is `dir="rtl"` |
| `/fr/ecoles-privees/`, `/ar/مدارس-خاصة/` | `src/pages/schools.*.md` | Segment page; no English version |
| `/fr/centres-formation-soutien/`, `/ar/مراكز-الدروس-والتكوين/` | `src/pages/centers.*.md` | Segment page; no English version |
| `/fr/fonctionnalites/presences/`, `/ar/الميزات/أوراق-الحضور/` | `attendance.*.md` | Feature page |
| `/fr/fonctionnalites/emploi-du-temps/`, `/ar/الميزات/جدول-الحصص/` | `timetable.*.md` | Feature page |
| `/fr/fonctionnalites/recus-paiements/`, `/ar/الميزات/وصولات-الخلاص/` | `receipts.*.md` | Feature page |
| `/fr/fonctionnalites/paie-professeurs/`, `/ar/الميزات/أجور-الأساتذة/` | `payroll.*.md` | Feature page |
| `/fr/tarifs/`, `/ar/الأسعار/` | `pricing.*.md` + home `#plans` section | No English pricing page |
| `/download` | `vercel.json` redirect | **307**, public, to `https://acadex-backup.zglm.workers.dev/updates/latest` |
| `/api/geo` | `api/geo.js` | Reads Vercel’s country header |
| `/api/order-notion` | `api/order-notion.js` | Writes an order request to Notion |
| `/404.html` | generated | One multilingual noindex page |

The generated sitemap contains **17 URLs**: three home pages plus seven French/Arabic content-page pairs. There is no `/en` content page, no blog index, no legal page and no admin.

### Drafts, not published

Five French/Arabic article pairs are marked `status: draft` and are absent from the build, sitemap and links:

- backup of school data
- checklist for a new private school
- offline versus cloud
- paper/Excel to software
- teacher pay by percentage

They are not required by the rebuild brief. No blog should be invented or published as part of this work unless the owner asks for it.

### Current home structure

`src/page.html` contains, in order:

1. Header: logo, five navigation entries with two dropdowns, language switcher, country/currency chip, public download button, mobile menu button.
2. Hero: download CTA, plans CTA, free-download/activation note, Windows/version metadata, auto-playing demo video with a nine-step transcript.
3. Trust strip: four metrics, including “0 DT” and emoji/icon treatment.
4. “For whom”: private schools and centres, each with an order button.
5. Features: six bento cards with “Essentiel/Plus/Complet” badges and feature-page links.
6. Data safety: four cards.
7. “How it works”: three steps starting with download.
8. Pricing: three cards, crossed-out 450/600, popularity ribbons, guarantee/payment/refund blocks, full comparison table, package buttons.
9. FAQ: seven items.
10. Bottom CTA: public download and order.
11. Founder/about: hidden testimonial placeholder (`hidden`, `TODO_OWNER`) that is not published.
12. Contact: WhatsApp, e-mail, phone.
13. Cinematic video overlay, footer, sticky mobile order/WhatsApp bar.
14. Country-picker dialog and order dialog.

### Content pages

The French and Arabic segment/feature/pricing pages are already editorial, long-form pages with:

- a media hero and breadcrumbs;
- an anchored table of contents and a sticky pack/order rail;
- Markdown-generated FAQ and related links;
- a closing demo/order block;
- `hreflang` pairing between French and Arabic only.

They are useful source material for the rebuild. Their visual shell and their order/demo CTAs must be restyled to the new funnel; their validated product copy should be preserved unless it conflicts with the new brief.

---

## 4. Internationalisation and RTL

| Item | Current implementation |
| --- | --- |
| Locales | `fr` (default), `en`, `ar`; URLs `/fr/`, `/en/`, `/ar/` |
| Direction | `dir="rtl"` for Arabic, `ltr` for French and English |
| Home strings | One flat JSON file per language, **263 keys each**, key-identical |
| Content-page strings | Embedded in each Markdown file; not in the locale JSON files |
| Hreflang | Home pages expose all three locales plus `x-default` = French; content pages expose only their existing siblings |
| Language choice | Language links are plain links. A click writes `localStorage.acadex_lang`, but the root redirect and later visits do not read it |
| Country/currency | Separate client-side system: geo lookup, stored country, country picker, conversion from USD, and old-price ratios |
| Arabic formatting | `Intl` formatting with `ar-TN`/`ar` candidates; current CSS uses Cairo for Arabic; Latin digits are not enforced globally |
| RTL layout | Some logical properties and mirrored arrows exist, but the current CSS also contains many physical left/right values and mirrored transforms |

The rebuild requires:

- `/fr`, `/en`, `/ar` and full RTL for Arabic;
- a first-party language cookie read by `/` before `Accept-Language`;
- every string in locale files, including quiz, result, legal and admin-facing copy where applicable;
- `hreflang` and `x-default` on every page pair;
- Arabic with Latin “Acadex”, Latin digits, `DT`, logical CSS properties and mirrored direction arrows;
- **no country or currency layer**: Tunisia only, TND only, in all languages.

The current country/rates/prices modules (`assets/countries.js`, `assets/rates.js`, `assets/localization.js`) and their tests are therefore obsolete for the public site. The current prices themselves are confirmed by the repository as **Essentiel 150 DT, Plus 249 DT, Complet 299 DT**.

---

## 5. Visual system and assets

### Current visual system

The CSS is a dark, glassy, blue/gold “ultra-modern” theme:

- background `#07090E`;
- primary `#3B82F6`, gold `#F59E0B`, emerald `#10B981`;
- Plus Jakarta Sans for Latin, Cairo for Arabic;
- gradients, glows, bento cards, gold ribbons, emoji badges, cinematic video overlay, reveal animations.

This does **not** match the brief’s calm Apple-style system, which requires:

- tokens `#07090E`, `#FBFBFD`, `#0A84FF`, pain red `#FF453A`;
- a dark/light rhythm;
- system fonts for Latin and self-hosted Arabic;
- mobile-first at 360 px;
- no popups, no carousels, no emoji badges, no crossed-out prices, no “most popular” ribbon.

### Asset inventory

| Asset | State |
| --- | --- |
| `assets/shots/students.webp` | 1280×710; student list |
| `assets/shots/timetable.webp` | 1280×710; timetable |
| `assets/shots/attendance.webp` | 1280×710; attendance |
| `assets/shots/receipt.webp` | 1280×710; receipts |
| `assets/shots/payroll.webp` | 1280×710; payroll |
| `assets/shots/finance.webp` | 1280×710; finance |
| `assets/demo.mp4` | 1920×1080, H.264, 200.98 s, 18.3 MB, **no audio stream** |
| `assets/demo-poster.webp` | 1920×1080 poster |
| `assets/hero.webp`, `assets/hero-960.webp` | 1536×1024 and 960×640 |
| `assets/og-fr.jpg`, `og-en.jpg`, `og-ar.jpg` | 1200×630 share cards |
| `assets/logo-512.png`, `logo-128.png`, `logo.png` | Brand marks |
| `assets/fonts/` | Plus Jakarta Sans Latin; Cairo Arabic and Latin; OFL licensed |
| `assets/files/*.xlsx` | Two teacher-pay templates |
| Founder photo | **Missing** |
| Testimonials / client logos | **None**; hidden placeholder only |
| Video captions/transcript | **None**; the current nine-step transcript must be removed from the home page |
| Screenshots for every new showcase | Partial: six app screens, no founder/team, no centre-specific or install screens |

The six screenshots and the demo video can be reused if the owner confirms they show the current product. The brief’s “four showcases” can be chosen from these, but the owner must approve which four and whether any new captures are needed. No stock photography or invented customer imagery should be used.

---

## 6. Orders, leads and admin

### What exists

- Every plan button opens a `<dialog id="order-dialog">` on the home page.
- The form asks for pack, name and phone, with a hidden honeypot field.
- It posts to `/api/order-notion`.
- The function validates the pack, name and phone; enforces a 4 KB body cap; applies in-memory per-IP limits (5/minute, 20/hour); rejects the honeypot; writes to a Notion database; returns an `ACX-O-XXXXXX` reference.
- If Notion fails, the dialog shows a fallback (retry/close), and the page offers direct contact links.
- There is no payment at order time.
- There is **no** `leads` table, `lead_events` table, `orders` table, admin UI, CSV export, funnel view, notes, status history, order marking, private delivery or WhatsApp delivery-message generator.
- The order endpoint has no idempotency key and no origin check. Its rate limit lives in the memory of one serverless instance.
- Notion environment variables: `NOTION_API_KEY`, `NOTION_DATABASE_ID`, `NOTION_PAGE_ID`.
- The current analytics source is stored only in `sessionStorage` and is not sent with the order.

### What the brief requires

A real funnel:

1. landing page;
2. five-step quiz;
3. result and contact form;
4. confirmation + WhatsApp + owner notification;
5. owner demo;
6. payment after the demo;
7. admin marks the order paid;
8. private expiring installer link + activation code.

The backend must provide `POST /api/leads` with zod validation, a honeypot, per-IP rate limiting, origin checking and idempotency by `event_id`. A lead and its events must be stored even if the notification channel fails. The admin needs filtered lists, detail/notes/status, orders, “Mark paid”, private-link generation with only a token **hash** stored, a WhatsApp message generator, CSV export and a funnel view.

The current Notion-only endpoint is not sufficient. A real database and a shared rate-limit store are new infrastructure.

---

## 7. Licence and private delivery — critical compatibility finding

### What the desktop app accepts

The desktop repository contains the existing licence system. It is **not** in the website repo and must not be changed by this rebuild.

- A fresh install shows a **request code**: `ACX-R-` followed by Crockford-base32 groups, derived from the machine GUID and an install ID.
- The owner’s offline tool decodes that request code and issues a signed **activation code**: `ACX-A-…`.
- Activation codes are Ed25519-signed, carry a 6-byte licence id, the 10-byte machine fingerprint, issue/expiry days and a tier byte (`essentiel`, `plus` or `complet`).
- The private signing key currently lives only on the owner’s PC (`%USERPROFILE%\AcadexLicence\private.pem`); the public key is embedded in the desktop app.
- The app rejects a code issued for another machine.
- A licence is for one PC. Upgrading the pack means issuing a new code; the app accepts it without losing data.
- The desktop UI and activation screen are French. The app shows the request code and a WhatsApp button prefilled with that code.

### What the brief says

- The quiz success screen shows `ACX-L-XXXXXX`.
- After payment, the admin marks the order paid and the system produces a private download link + activation code.

### The conflict

`ACX-L-XXXXXX` is **not** an existing desktop activation code and cannot activate the app. The actual activation code requires:

1. the installed app’s `ACX-R-…` request code; and
2. the owner’s private signing key.

The quiz does not ask for a request code before the last step, and the customer cannot install the app from a private link until after payment. Therefore the flow “mark paid → private link + ready activation code” cannot be completed by the website as written unless one of these is chosen:

| Option | Flow | Consequence |
| --- | --- | --- |
| A. `ACX-L` is only a human-readable lead/licence reference | Mark paid → send private installer link + `ACX-L` reference; customer installs, sends `ACX-R`; admin issues `ACX-A` | Closest to the current desktop reality; adds one support step |
| B. Collect `ACX-R` before payment | After the demo, ask the customer for the request code (e.g. they install a trial or run the app), then mark paid and issue `ACX-A` | Requires making the installer available before payment or a separate setup step |
| C. Sign `ACX-A` at “Mark paid” with the owner’s key held by the web app | Admin server holds `private.pem` or a signing service | Convenient, but moves the signing key off the owner’s PC; needs key-custody/rotation approval |
| D. Keep manual licence issuance | Admin marks paid and sends the private link; owner issues the code with the existing local CLI | Safest for the key, least automated; does not meet the “admin produces activation code” wording literally |

**This must be decided before the paid-delivery phase.** The website must not invent its own code format or alter the desktop verifier.

### Private installer

The current installer feed is public:

- `/download` → 307 → `https://acadex-backup.zglm.workers.dev/updates/latest`
- The feed redirects to the current installer published by desktop CI.
- The site has no private object storage, token table or expiring-link logic.

A tokenized link is only private if the installer itself is served from private storage (or through a private proxy) and the public feed is not exposed. The owner must choose a storage/provider model and provide the installer/object-store credentials. Storing only a hash of the download token is required by the brief.

---

## 8. Analytics and consent

### Current measurement

`assets/analytics.js` provides a small event layer. It supports optional Plausible, Umami or GA4; **no provider is configured** in `site.config.json`, so nothing leaves the browser today.

Current events: `download_click`, `plan_request_open`, `order_submit_success`, `order_submit_failure`, `whatsapp_click`, `phone_click`, `email_click`, `language_switch`, `demo_video_play`, `file_download`.

The visit source is read from `utm_*`, `fbclid`/`gclid` and the referrer, but stored only in `sessionStorage` for the tab session. It is not persisted for 30 days, not stored with the lead, and no `event_id` is sent.

### What is missing for the brief

- Meta Pixel in the browser and Meta Conversions API server-side.
- `PageView`, `QuizStart`, `QuizComplete`, `Lead`, `Contact`, `Purchase` events.
- Deduplication by a shared `event_id` between Pixel and CAPI.
- Hashing of phone/name before CAPI.
- Consent flag `CONSENT_MODE=notice|opt-in`.
- Brand/domain, Pixel ID, CAPI token.
- CSP allowances for Meta endpoints (current policy allows only `'self'` scripts and a single Worker connect-src).
- A first-party 30-day UTM/`fbclid` store.
- Any consent banner or consent state.
- Analytics of the quiz steps, result, contact, demo and payment.

The existing provider layer is not the same as the required Meta measurement plan. It can be retired or kept as a secondary analytics provider; that is an owner decision, not a safe assumption.

---

## 9. Security, privacy and environment

### Current security posture

- Vercel headers include HSTS, `nosniff`, referrer policy, `X-Frame-Options: DENY`, a restrictive Permissions Policy and a CSP.
- CSP: `script-src 'self'`; `style-src 'self' 'unsafe-inline'`; no external analytics; `connect-src 'self' https://acadex-backup.zglm.workers.dev`; `frame-ancestors 'none'`.
- No inline scripts (the build enforces external scripts).
- The order endpoint has a body cap, honeypot, validation, per-instance in-memory rate limits and no PII in logs.
- No admin surface, no login, no session, no CSRF protection, no audit log.
- No cookie consent, no lead retention policy, no data-erasure path.
- No `robots.txt` disallow for `/admin` (no admin exists); `/api/` and `/download` are disallowed.

### Environment variables found

| Variable | Used by | Secret? |
| --- | --- | --- |
| `NOTION_API_KEY` | `api/order-notion.js` | Yes |
| `NOTION_DATABASE_ID` | `api/order-notion.js` | No (default in source) |
| `NOTION_PAGE_ID` | `api/order-notion.js` | No (default in source) |

No `.env.example` exists. The new deployment will need additional secrets for the database, admin sessions, notification channels, Meta CAPI and licence signing (decision §7), but none are present or documented yet.

### Privacy implications of the new funnel

The brief requires storing names, phone numbers, quiz answers, UTM/`fbclid`, lead scores, notes and order status. This needs:

- a lawful basis and retention period;
- a privacy notice and contact/erasure route;
- access control and audit logging for admin;
- hashing of phone/name before sending to Meta;
- no PII in serverless logs;
- a consent decision for the Pixel;
- safe CSV export (access-controlled, no public URL).

These are owner/legal decisions, not implementation guesses.

---

## 10. Testing, quality and deployment

### Current tests

`node --test` → **67 passing**. The suite covers:

- generated-file freshness;
- per-language HTML, direction, titles, descriptions, canonical/hreflang;
- raw-text completeness, no inline script;
- structured data, share cards, headers, 404;
- content pages, links, drafts;
- prices, rates, formatting, country resolution;
- phone normalization and order payload;
- the Notion endpoint’s validation, honeypot, size cap and rate limit;
- the geo endpoint.

There is no browser test, no accessibility test, no Lighthouse budget, no API integration test against a real database, and no test for auth/admin/private delivery.

### Current performance/accessibility facts

- The demo is 18.3 MB and is not loaded until needed (`preload="none"`), with a poster.
- The current CSS includes `prefers-reduced-motion` handling and focus-visible styles.
- The current site uses no third-party fonts or scripts.
- The current site has not been measured against the brief’s Lighthouse/accessibility budgets; those budgets still need concrete numeric targets.

### Deployment

- Vercel project `acadex` (framework “None”, no build command).
- Production is served from `main`; a push to `main` publishes if the Git integration is connected.
- `api/` functions are deployed beside the static files.
- `.vercelignore` excludes source, scripts, tests, docs and downloads.
- Custom domain is not configured in the repo; the origin is `https://acadex-rust.vercel.app`.
- The desktop installer is hosted on a Cloudflare Worker, outside this Vercel project.
- The current `/download` redirect is permanent? **No:** 307. The brief requires **301** to the visitor’s language home.
- The current root redirect is 307 and keeps campaign parameters; it ignores the language cookie.

A Next.js rebuild changes deployment: a build step, a framework preset, environment variables, migrations, and no committed generated HTML. The Vercel project settings and `.vercelignore` will need updating.

---

## 11. Gap against the rebuild brief

| Brief requirement | Current state | Gap |
| --- | --- | --- |
| Home + 2 segment pages + quiz + result/contact | Static home + FR/AR segments; no quiz/result | Build funnel |
| 3 locales, full RTL, `/fr /en /ar` | 3 home locales; FR/AR content only; RTL partial | Translate all content; enforce RTL rules |
| Root language redirect + remembered choice | Header-only blank cookie/localStorage write | Implement cookie-first routing |
| Hreflang + x-default | Home yes; content only FR/AR | All pages, all locales |
| Tunisia/TND only | Multi-country picker, EUR/SAR/USD, old prices | Remove country/rates/old-price system |
| No public download / 301 `/download` | Public 307 redirect + CTAs + schema URL | Remove public access; private delivery |
| Remove order modal, struck prices, emoji, “most popular”, stats, 9-step transcript, home comparison | All present | Remove/restyle |
| Keep/restyle feature pages + `/tarifs` in 3 languages | FR/AR exist; EN missing | Translate + restyle |
| Every CTA to quiz | CTAs go to download/order | Rewire |
| 5-step quiz, auto-advance, progress, back, micro-reactions, no PII before last step | None | Build |
| Pack recommendation + lead score from config | None | Build and configure |
| Success: `ACX-L-XXXXXX`, callback promise, WhatsApp, no download | None | Build; resolve licence conflict §7 |
| `POST /api/leads` validation/honeypot/rate limit/origin/idempotency | Notion order endpoint only | Build DB + endpoint |
| `leads`, `lead_events`, `orders` model | Notion only | Build schema/migrations |
| Admin auth/list/filters/detail/notes/status/orders/mark paid/private link/WhatsApp/CSV/funnel | None | Build |
| Meta Pixel + CAPI dedup, 6 events, 30-day source, hashed PII, consent | Custom provider, no Meta, session-only source, no consent | Build |
| Calm Apple-style dark/light design, mobile 360 | Dark glass/gold theme | Redesign |
| Header logo/lang/CTA/WhatsApp, sticky mobile CTA | Header has country/download; sticky bar order/WhatsApp | Rework |
| Video poster only until tap | Poster + preload none, but auto-play overlay | Keep poster, remove auto-play/transcript |
| No popups/carousels | Order/country dialogs + video overlay | Remove/replace |
| Legal pages | None | Build; owner copy needed |
| Lighthouse/accessibility budgets | Not measured | Define and enforce |
| No invented claims/témoignages/stats | Current copy contains unverified claims; testimonials hidden | Audit claims with owner |

---

## 12. Stack decision

### Option A — recommended: Next.js App Router + TypeScript + Tailwind + next-intl

Use the same repository and Vercel project, with a new application directory. Keep the existing French/Arabic Markdown copy as source material, migrate it into typed content modules or MDX, and restyle it.

Why:

1. **The site is no longer static-only.** It needs server-rendered anonymous result pages, authenticated admin pages, session cookies, database-backed filters, private token routes and Meta CAPI. Next.js provides these in one runtime.
2. **The add-ons are security-critical.** Auth, sessions, CSRF, route handlers, input validation and rate limiting are better built on a maintained framework than on a bespoke string generator.
3. **TypeScript + zod + Drizzle** satisfy the “typed, validated, tested” requirement and make the lead/order model explicit.
4. **next-intl** handles locale routing, message catalogues, `dir`, hreflang and localized metadata; Tailwind supports the dark/light token system and logical properties.
5. **Vercel is already the host**, so the deployment target does not change.
6. **The current 67 tests are tied to the old funnel.** Replacing them with unit/API/browser/a11y tests is necessary either way.

Estimated migration cost: moderate. The pages are content-led and the current generated output gives a complete URL/copy inventory. The custom build and its country/currency/order code can be retired rather than ported.

### Option B — keep the custom static generator

This is technically possible:

- static marketing/quiz pages generated as today;
- serverless functions for leads, admin APIs, private downloads and CAPI;
- a client-side admin SPA and a database;
- additional TS/validation/test tooling.

It has the lowest immediate migration cost and preserves the exact output. But it requires building and securing a custom admin/auth/session layer, a client-side router, form state and server-side rendering conventions by hand. It also keeps a build system that is not designed for the new stateful product. It is not recommended.

**Decision requested:** Option A or B, plus approval to base the work on `content-redesign` (the branch holding the completed content-page redesign) or on `main`.

---

## 13. Constraints and risks

1. **Licence compatibility is the highest risk.** See §7. Do not write an activation-code generator until the owner chooses how the signing key is held and how `ACX-R` is collected.
2. **Private installer hosting is unresolved.** The current installer feed is public. A tokenized Vercel route does not make a public object private.
3. **No real client proof exists.** Testimonials, logos, statistics and guarantees must remain absent unless the owner supplies them with permission.
4. **The current copy contains product claims that need owner verification** (encrypted cloud backup, daily local snapshots, audit log, whiteboard, Excel import, update behaviour, Windows support, installer size, response times).
5. **The desktop UI is French-only.** The site must not imply a translated desktop interface; the English/Arabic pages can market the product, but the app itself remains French unless the owner changes that separately.
6. **The existing analytics is session-only and provider-neutral.** The new Meta measurement plan, consent mode and CAPI need new credentials and a new CSP.
7. **Legal copy, refund wording, invoicing details and payment method are not available.** They must not be drafted as final legal text without the owner/lawyer.
8. **No English content pages, no legal pages and no admin exist.** These are net-new work, not restyling.
9. **The current branch is ahead of production.** `content-redesign` is pushed but not merged into `main`; the rebuild branch base must be chosen deliberately.
10. **Node/Vercel versions are not pinned.** A Next.js migration should pin the Node major and dependency versions.

---

## 14. Evidence and commands used

- `git status --short --branch`, `git log`, branch comparison
- `node --test` → 67 tests, 67 passing
- `node scripts/build.mjs --check` (run inside the test suite) → published files current
- source files: `src/page.html`, `src/i18n/{fr,en,ar}.json`, `src/pages/*.md`, `scripts/build.mjs`, `scripts/content.mjs`, `assets/site.js`, `assets/analytics.js`, `assets/localization.js`, `assets/order.js`, `api/*.js`, `vercel.json`, `site.config.json`, `README.md`
- generated output: `fr/`, `en/`, `ar/`, `404.html`, `sitemap.xml`, `robots.txt`
- asset inspection with `ffprobe`
- read-only inspection of `D:\School Management System`:
  - `packages/core/src/licence/licence-code.ts`
  - `apps/desktop/src/licence.ts`
  - `apps/desktop/scripts/licence.ts`
  - `apps/renderer/src/pages/activation.tsx`
  - `docs/refactor/DEVIATIONS.md` (licence decisions D-022, D-034)
- no file in `D:\School Management System` was modified
