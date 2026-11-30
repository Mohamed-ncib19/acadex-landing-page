# Acadex Funnel Rebuild — Design

Date: 2026-11-30
Status: Draft for approval
Repo: `D:\acadex`
Base: `content-redesign` at `43f1476`
Related: `DISCOVERY.md`, `OPEN_ITEMS.md`, `docs/superpowers/specs/2026-11-22-content-page-redesign-design.md`

## 1. Decision log

| Decision | Choice | Made by |
| --- | --- | --- |
| Application stack | Next.js App Router + TypeScript + Tailwind + next-intl | Owner, 2026-11-30 |
| Licence delivery | `ACX-L` is a human-readable lead/order reference, never an activation code. Mark paid sends the private installer link + `ACX-L`; the owner issues `ACX-A` after the customer sends the `ACX-R` shown by the installed app. | Owner, 2026-11-30 |
| Rebuild base | `content-redesign`, which holds the completed content-page redesign; `main` remains the production rollback | Proposed by the builder; no objection recorded |

This document records the design for the rebuild. It does not authorise implementation until approved.

## 2. Intent

The current site is a download-first landing page with multi-currency pricing, a country picker, a name/phone order dialog and a public installer redirect. It asks for a decision before it has earned one, and it leaves the owner with a Notion row and a manual conversation.

The rebuild turns the site into a short, honest diagnosis:

1. The visitor recognises their daily problem.
2. Five questions produce a recommended pack and a lead score.
3. The visitor asks for a callback and receives a clear reference and WhatsApp route.
4. The owner runs a demo, takes payment, and marks the order paid.
5. The customer receives a private, expiring installer link and the exact next step to activate the app.

The website never pretends to activate the desktop app. It hands the owner a qualified conversation and a clean last mile.

## 3. Who it serves

- A private-school director or administrator in Tunisia, running one Windows PC, often offline, comparing paper, Excel and monthly subscriptions.
- A training-centre owner who pays teachers a percentage of collected fees and needs receipts, attendance and payroll in one place.
- A French-, English- or Arabic-speaking visitor who scans the page on a phone before deciding whether a call is worth it.

They are not looking for documentation. They are deciding whether Acadex understands their work and whether the next step is safe.

## 4. Goals

1. A visitor can understand the offer and get a pack recommendation in under two minutes.
2. Every public CTA leads to the quiz; there are no download or order dead ends.
3. Every lead is stored with its quiz answers, score, attribution and consent, even if notification fails.
4. The owner can work a lead from first contact to paid delivery in one authenticated admin.
5. A paid order produces a private, expiring installer link and a WhatsApp message that explains the `ACX-R` → `ACX-A` activation step.
6. French, English and Arabic are complete, with real RTL and TND-only pricing.
7. Meta events are deduplicated, consent-aware and free of raw PII.
8. The site is calm, fast, keyboard-usable and honest.
9. No testimonial, logo, statistic, guarantee, countdown or scarcity claim is invented.

## 5. Non-goals

- Changing the desktop app, its licence format, its activation verifier or its signing key.
- Generating `ACX-A` activation codes on the website.
- Building a payment gateway, card checkout, invoice engine or refund automation.
- Building a general CRM, marketing automation, blog or multi-tenant admin.
- Translating the desktop interface. It remains French.
- A public download, free trial, public installer feed or self-service licence transfer.
- Customer accounts.
- Multi-country pricing or any currency other than TND.
- Publishing the five draft blog articles.

## 6. Anti-goals

- A lead that is lost because the notification provider failed.
- A “private” link that resolves to a public installer feed.
- A fake activation code, or copy implying `ACX-L` activates the app.
- Invented testimonials, client logos, statistics, ratings, guarantees or urgency.
- Popups, carousels, countdowns, emoji badges, struck-through prices or “most popular” ribbons.
- A public admin, an unauthenticated API or PII in logs.
- A layout that only works in LTR or only at 1280 px.
- A payment flow that claims online payment when payment is agreed after the demo.

## 7. Constraints

### 7.1 Desktop licence reality

The desktop repository (read-only for this work) defines the immutable format:

- the installed app shows a request code `ACX-R-…`, derived from the machine and install ID;
- the owner’s offline tool signs an activation code `ACX-A-…` with an Ed25519 private key that currently lives only on the owner’s PC;
- the code is bound to the machine and carries the tier (`essentiel`, `plus`, `complet`);
- another PC is rejected;
- the desktop UI and activation screen are French.

`ACX-L-XXXXXX` is new to the website. It is a reference, not a signed code. The success page and admin must label it as a dossier/order reference, never as an activation code.

### 7.2 Market and pricing

- Tunisia only, TND only, in every language.
- Confirmed current prices: Essentiel 150 DT, Plus 249 DT, Complet 299 DT.
- No struck-through 450/600, no country picker, no conversion, no old-price ratios.
- Payment happens after the demo, not at order time.
- Final refund, licence-duration, invoicing and payment-method wording remain owner/legal decisions (`OPEN_ITEMS.md` A9, A10, B7).

### 7.3 Locales

- `fr` default, `en`, `ar`; URLs `/fr`, `/en`, `/ar`.
- Full RTL Arabic; Arabic uses the Latin word “Acadex”, Latin digits and `DT`.
- Every public string lives in a locale file or a locale-specific content file, never hardcoded in a component.
- `hreflang` and `x-default` on every public page.
- Root `/` chooses the language from the `acadex_lang` cookie, then `Accept-Language`, then French.
- The desktop app is French-only; public copy must not imply a translated app.

### 7.4 Current repository

- No `package.json`; the current build is a zero-dependency Node generator with committed output.
- `node --test` currently passes 67/67, but those tests encode the old funnel and will be replaced.
- The current static site is on `content-redesign`; `main` is production and remains the rollback.
- Existing screenshots can contain a real-looking school name, student names and phone numbers. They must not be published until audited, redacted or re-captured (`OPEN_ITEMS.md` B4).
- `assets/hero.webp` contains invented dashboard metrics. It is retired from marketing.
- Existing FR/AR long-form pages are source material; English versions are new.
- The owner has not supplied a founder photo, testimonials, Meta credentials, installer storage, a database or a final domain.

### 7.5 Hosting

- Vercel is the host.
- Marketing pages should stay statically rendered; quiz, confirmation, admin and APIs are dynamic.
- Serverless functions must not hold in-memory rate limits or rely on fire-and-forget work.

## 8. Approaches considered

### 8.1 Application stack

**A. Next.js App Router + TypeScript + Tailwind + next-intl (chosen).** One runtime for localized pages, server-rendered confirmation, authenticated admin, route handlers, validation and private downloads. Vercel remains the host. The old generator and its 67 tests are retired, not ported.

**B. Keep the custom static generator.** Lowest immediate change: keep the generated pages and add serverless functions plus a client-side admin. Rejected because auth, sessions, CSRF, admin routing, database access and server rendering would all be hand-built around a build system not designed for a stateful product.

### 8.2 Licence delivery

**A. `ACX-L` as a reference (chosen).** The quiz success shows a reference. Mark paid sends the private link + reference. The customer installs, sends the `ACX-R` shown by the app, and the owner issues `ACX-A` with the existing offline tool. This matches the desktop app and keeps the signing key offline.

**B. Collect `ACX-R` before payment.** Rejected because the installer is private until payment; it would require a pre-payment installer or trial that does not exist.

**C. Sign `ACX-A` from the web admin.** Rejected because it moves the private key (or a signing service) off the owner’s PC and needs key-custody, access and rotation approval that has not been given.

**D. Keep manual issuance.** This remains the fallback inside A. A adds a reference, a stored delivery link and a generated WhatsApp message, but the actual `ACX-A` issuance stays manual.

### 8.3 Admin authentication

A single owner account is enough. A bespoke, narrow auth layer is chosen over a full identity framework:

- Node’s built-in `crypto.scrypt` for password hashing, avoiding native addon risk on Vercel;
- TOTP via `otplib`, with one-time recovery codes;
- opaque session tokens hashed in Postgres, so sessions can be revoked;
- CSRF token per session plus origin checks;
- no public signup or password-reset email flow; the owner provisions/resets via a local CLI.

If multiple admin accounts are later required, this can be replaced by a maintained identity provider without changing lead/order data.

### 8.4 Database and rate limiting

PostgreSQL via Drizzle ORM. Rate limits are fixed windows in Postgres rather than a second Redis service. This is sufficient for the expected lead volume and keeps one stateful dependency. If traffic or abuse requires it, the rate-limit interface can move to Upstash Redis without changing the API.

### 8.5 Content model

- UI and short marketing copy: `messages/{fr,en,ar}.json`, type-checked for key parity.
- Long-form segment, feature, pricing and legal copy: locale-specific MDX with validated frontmatter.
- Admin: French-only `messages/admin.fr.json`.

MDX keeps editorial pages editable without turning every paragraph into a React component. UI strings stay in JSON where next-intl can type and validate them.

### 8.6 Rendering and consent

Marketing pages are statically rendered. The language cookie is read only by middleware for the root redirect. The consent choice is a first-party, client-readable cookie; the banner is a client component; Pixel loads client-side only when allowed. The server reads the same cookie to gate CAPI. This keeps public pages static and fast. The tradeoff is that a visitor can tamper with their own consent cookie; that only affects their own analytics, not access or data.

## 9. Architecture

### 9.1 Stack and versions

Pin exact versions in `package.json` and the lockfile:

| Package | Version |
| --- | --- |
| Node.js | 24.x (current local 24.21.0) |
| pnpm | 10.x (current local 10.33.2) |
| next | 16.4.6 |
| react / react-dom | 19.3.1 |
| typescript | 5.9.x (pin the latest 5.9; TypeScript 7 is available but not required for this rebuild) |
| tailwindcss / @tailwindcss/postcss | 4.3.5 |
| next-intl | 4.16.2 |
| drizzle-orm / drizzle-kit | 0.45.4 / 0.31.11 |
| postgres | 4.2.0 |
| zod | 4.6.7 |
| vitest | 5.1.2 |
| @playwright/test | 1.65.1 |
| @axe-core/playwright | 4.14.1 |
| next-mdx-remote | 6.0.0 |
| gray-matter | current stable at install |
| lucide-react | 1.84.0 |
| otplib | 13.6.0 |
| tsx | current stable at install (CLI scripts) |

Use ESLint with `eslint-config-next` and Prettier with the Tailwind plugin. Add `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

### 9.2 Repository layout

The Next application lives at the repository root. The old static site is preserved by git history and `main`, not served beside the new app.

```
app/
  (site)/
    [locale]/
      layout.tsx                 # html lang/dir, fonts, header/footer
      page.tsx                   # home
      schools/page.tsx
      centres/page.tsx
      features/attendance/page.tsx
      features/timetable/page.tsx
      features/receipts/page.tsx
      features/payroll/page.tsx
      pricing/page.tsx
      quiz/page.tsx
      confirmation/[token]/page.tsx
      legal/notice/page.tsx
      legal/privacy/page.tsx
      legal/terms/page.tsx
      [...rest]/page.tsx         # localized 404
      not-found.tsx
      download/route.ts          # 301 to this locale's home
    download/route.ts            # 301 to detected locale home
  (admin)/
    admin/
      layout.tsx                 # html lang="fr", noindex
      login/page.tsx
      (protected)/
        layout.tsx               # requireAdmin()
        page.tsx                 # funnel dashboard
        leads/page.tsx
        leads/[id]/page.tsx
        orders/page.tsx
        orders/[id]/page.tsx
      [...rest]/page.tsx         # admin 404, noindex
  api/
    leads/route.ts
    events/route.ts
    download/[token]/route.ts
    cron/notifications/route.ts
    health/route.ts
src/
  components/                    # UI primitives, site chrome, quiz, admin
  config/                        # site, quiz, packs, claims
  content/                       # MDX loader, claims register
  db/                            # schema, client, repositories, migrations helpers
  lib/                           # auth, csrf, rate-limit, phone, references, meta, notifications
  messages/                      # fr.json, en.json, ar.json, admin.fr.json
  i18n/                          # routing, request config
  styles/                        # globals.css, tokens
content/
  fr/{schools,centres,features,pricing,legal}/*.mdx
  en/...
  ar/...
drizzle/                         # SQL migrations + metadata
public/
  media/                         # approved images, video poster, logos, OG
  fonts/                         # self-hosted Arabic
scripts/                         # admin:create, admin:reset, db:migrate, content:check
tests/                           # unit + integration
e2e/                             # Playwright + axe
docs/                            # this design, plans, runbooks
```

Move the old `src/page.html`, `src/i18n`, `src/pages`, `scripts/`, `api/`, `tests/`, generated `fr/ en/ ar/`, `sitemap.xml`, `robots.txt` and old `vercel.json` out of the served path. Tag `pre-rebuild` before the move so the exact pre-migration tree is recoverable. `main` remains the production rollback.

Do not copy `assets/` wholesale into `public/`. Copy only audited assets into `public/media/`. In particular, do not publish the current `hero.webp` or any screenshot containing real names, phone numbers or a real school name.

### 9.3 Routing

Use next-intl pathnames so each locale has readable URLs while existing French/Arabic slugs are preserved.

| Page | French | English | Arabic |
| --- | --- | --- | --- |
| Home | `/fr` | `/en` | `/ar` |
| Private schools | `/fr/ecoles-privees` | `/en/private-schools` | `/ar/مدارس-خاصة` |
| Training centres | `/fr/centres-formation-soutien` | `/en/training-centres` | `/ar/مراكز-الدروس-والتكوين` |
| Attendance | `/fr/fonctionnalites/presences` | `/en/features/attendance` | `/ar/الميزات/أوراق-الحضور` |
| Timetable | `/fr/fonctionnalites/emploi-du-temps` | `/en/features/timetable` | `/ar/الميزات/جدول-الحصص` |
| Receipts | `/fr/fonctionnalites/recus-paiements` | `/en/features/receipts` | `/ar/الميزات/وصولات-الخلاص` |
| Payroll | `/fr/fonctionnalites/paie-professeurs` | `/en/features/payroll` | `/ar/الميزات/أجور-الأساتذة` |
| Pricing | `/fr/tarifs` | `/en/pricing` | `/ar/الأسعار` |
| Quiz | `/fr/quiz` | `/en/quiz` | `/ar/تشخيص` |
| Confirmation | `/fr/confirmation/[token]` | `/en/confirmation/[token]` | `/ar/تأكيد/[token]` |
| Legal notice | `/fr/mentions-legales` | `/en/legal-notice` | `/ar/المعلومات-القانونية` |
| Privacy | `/fr/confidentialite` | `/en/privacy` | `/ar/الخصوصية` |
| Terms | `/fr/conditions-generales` | `/en/terms` | `/ar/الشروط-العامة` |

`trailingSlash: false`. Next handles the old trailing-slash URLs with a permanent redirect. Preserve the existing French/Arabic slugs to avoid unnecessary redirects.

`/download` and `/{locale}/download` are route handlers that return **301** to the visitor’s locale home, preserving query parameters. There is no public installer route, no download section and no download CTA anywhere.

Admin is `/admin` (French, no locale prefix), with a separate root layout in the `(admin)` route group. Public site and admin therefore have independent `<html lang dir>` values without making marketing pages dynamic.

### 9.4 Locales, root redirect and RTL

- next-intl middleware with `localePrefix: 'always'` and `localeDetection: true`.
- Locale cookie `acadex_lang`, one year, `Path=/`, `SameSite=Lax`, `Secure` on HTTPS. It is client-readable because the language switcher writes it.
- `/` chooses cookie → `Accept-Language` → `fr`; redirect is 307 so a future header/cookie change can apply. Query parameters are preserved.
- The language switcher sets `acadex_lang` and uses next-intl’s pathname map to land on the same page in the chosen language. Arabic slugs are preserved.
- `<html lang="fr|en|ar" dir="ltr|rtl">`.
- Use CSS logical properties throughout: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`, `rounded-s-*`. No physical `left`/`right` for layout. Mirror arrows with `rtl:-scale-x-100` or a locale-aware icon.
- Arabic font: self-hosted Cairo Arabic variable (existing OFL file) via `next/font/local`, loaded only for Arabic. Latin uses the system stack. No external font request.
- All numbers use Latin digits. `formatTnd()` uses `Intl.NumberFormat('en-US')` and appends `DT`; it never uses Arabic-Indic digits. Dates use `Intl.DateTimeFormat` with `ar-TN-u-nu-latn` for Arabic.
- Arabic copy uses the Latin word “Acadex” and `DT`, never a translated brand or currency symbol.

### 9.5 Content model and claim policy

Public messages:

- `messages/fr.json` is the source of truth for the message shape.
- `messages/en.json` and `messages/ar.json` are typed against it; a test compares every key and array length.
- No public copy is hardcoded in a component. Even button labels, error messages, quiz reactions and delivery templates live in messages.
- Long-form content lives in `content/{locale}/…/*.mdx` with frontmatter validated by zod: `title`, `description`, `h1`, `updatedAt`, `status` (`draft|approved`), `faq`, `related`, `seo`.

Claim policy:

- `src/config/claims.ts` is a typed register of product claims, each with `id`, `status` (`approved|verified|pending|rejected`), `ownerApprovedAt`, `verifiedAt` and source.
- `approved` means the owner has approved the public wording. `verified` means the builder has checked the factual feature against the current desktop code or an approved capture, and the public wording is neutral. `verified` claims may not make a comparison, statistic, guarantee or legal statement. `pending` and `rejected` claims never render.
- A `<Claim id="…">` renders `approved` and `verified`; `pnpm content:check` fails if a published page references `pending` or `rejected`.
- Existing FR/AR copy is source material, not approval. The builder seeds the register: facts that can be verified in the desktop code become `verified` with the evidence; anything comparative, statistical, guaranteed or legal stays `pending` until the owner approves it. Phase 3 can publish verified facts without waiting for a blanket approval.
- No statistics, percentages, customer counts, savings, ratings, awards, “best”, “#1”, “leader”, “trusted by” or guarantees unless the owner has supplied them with permission.
- No testimonials, client names or logos by default. `src/content/testimonials.ts` starts empty; the section renders only when it contains permitted entries.
- No founder photo until supplied. The founder section uses a neutral panel and an approved factual paragraph.
- No “lifetime” wording, no refund promise and no payment-method claim until `OPEN_ITEMS.md` A9/A10/B7 are answered. The default is “licence pour un PC” and “paiement après la démo”.
- The desktop app is French-only. Do not imply a translated interface.

### 9.6 Design system

**Tone.** Calm, editorial, confident. Large type, generous space, quiet surfaces, one accent, no noise. Apple-style rhythm, not an Apple imitation.

**Tokens.**

- Ink `#07090E`; paper `#FBFBFD`; accent `#0A84FF`; pain red `#FF453A`.
- Neutral ramp derived from ink/paper; borders at 8–12% opacity; no gradients, glows or glass.
- Section tones alternate via `data-tone="dark|light"`: dark for hero, relief, safety, founder, final CTA, footer; light for pains, showcases, pricing, FAQ. CSS variables are scoped per tone so the same components work in both.
- Accent is used for primary actions, focus rings and small highlights. Pain red is used for problem icons and short labels, not large text blocks.

**Typography.**

- Latin: system stack (`ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`). No Latin webfont download.
- Arabic: Cairo Arabic variable (existing OFL), loaded only on `ar` pages.
- Hero `clamp(2.5rem, 6vw, 4.5rem)`, section titles `clamp(2rem, 4vw, 3rem)`, body 17–19 px, line-height 1.55–1.7. Headings `text-wrap: balance`; body `text-wrap: pretty`.
- Eyebrows are small, uppercase, tracked; no decorative script.

**Components.**

- `Container` (max 1120 px, 20 px gutters at 360), `Section`, `SectionHeader`, `Button` (primary/secondary/ghost/whatsapp), `Card`, `Pill`, `Accordion` (native `details/summary`), `Breadcrumbs`, `ScreenshotFrame`, `DemoVideo`, `LocaleSwitcher`, `MobileCta`, `ConsentBanner`, `MetaPixel`, `JsonLd`, `Claim`.
- Icons: lucide-react, 1.75 stroke; WhatsApp custom path. No emoji.
- Buttons: 44 px minimum height, 2 px focus ring, clear disabled state.
- Cards: 1 px border, 16–24 px radius, subtle shadow; no glass.
- Images: `next/image` with width/height, responsive sizes, lazy except hero; rounded frame, 1 px border.

**Motion.** 150–250 ms ease-out for color/transform/progress. No scroll-reveal library. `prefers-reduced-motion` removes transitions and auto-advance delay.

**Mobile.** Design at 360 first. Header: logo, language, menu, no crowded nav. Sticky bottom CTA on marketing pages only: primary “Trouver mon pack” + WhatsApp; safe-area padding; body bottom padding so it never covers content. Hide the sticky bar on quiz and confirmation to keep the form focused.

**Home rhythm.**

```
header: logo · nav · FR/EN/AR · [Trouver mon pack] · WhatsApp
hero (dark): headline, subhead, 2 CTAs, approved screenshot
pains (light): 5 problem cards
relief (dark): 4 gains
showcases (light): 4 alternating screenshot rows
safety (dark): offline/data-safety cards
pricing (light): 3 TND cards + compare link
founder (dark): photo if supplied + approved bio
FAQ (light): native accordions
final CTA (dark): quiz
footer (dark): minimal, legal, contact, language
sticky mobile CTA (marketing pages only)
```

No popups, carousels, countdowns, stats band, transcript or home comparison table.

### 9.7 Page inventory

**Home.** Hero; five pains; relief/gains; four showcases (students, timetable, receipts, payroll) linking to feature pages; offline/data safety; pricing; founder; FAQ; final CTA. All CTAs to the quiz. Pricing cards show `150 DT`, `249 DT`, `299 DT`, no strike-through, no ribbon.

**Segment pages.** Private schools and training centres. Segment-specific hero, five pains, relief, relevant showcases, safety, pricing summary, founder/FAQ and final CTA. The CTA links to the quiz with `?profil=ecole` or `?profil=centre`, which preselects question 1 and starts at question 2. French/Arabic copy comes from the existing pages; English is new.

**Feature pages.** Attendance, timetable, receipts, payroll. Preserve the validated FR/AR long-form material and the editorial shell (breadcrumbs, hero, anchored table of contents, related links, FAQ), restyled to the new system. Every CTA goes to the quiz. No order dialog, no download.

**Pricing.** Three pack cards, TND, full comparison table, payment/terms summary, FAQ and quiz CTA. The comparison table stays on this page only. It is a real `<table>` with a caption, scope attributes and a keyboard-scrollable container; at 360 it scrolls horizontally with a visible hint. No “most popular” column; check/dash icons have screen-reader text.

**Quiz.** Focused layout: logo, language, WhatsApp help; no nav or primary CTA. Five single-choice questions, one per screen, progress bar, Back, auto-advance, micro-reaction. The result/contact screen follows the five questions; it is the conversion step and the only place PII is collected. It shows the recommended pack, one-line reason and price, then asks for name, phone and consent. Submit creates the lead and redirects to the confirmation page.

**Confirmation.** Server-rendered by token. Shows first name, `ACX-L-XXXXXX` labelled “référence de dossier”, recommended pack and price, `CALLBACK_PROMISE`, WhatsApp button and the four next steps. No download link and no activation code. Includes an explicit line that the private installer link and activation instructions arrive after the demo and payment. Invalid/expired token shows a friendly contact page.

**Legal.** Legal notice, privacy (including cookies) and terms, in FR/EN/AR. Until owner/lawyer copy is approved, pages are `noindex` and show a short “contenu en cours de validation” notice with a contact link. No invented legal text.

**Admin.** See §13.

### 9.8 Quiz configuration

The quiz is config-driven in `src/config/quiz.ts`, shared by client and server. The client uses it for labels and progress; the server recomputes score and pack from the same config, ignoring any client-supplied score.

| # | Question intent | Options |
| --- | --- | --- |
| 1 | Profile | private school / training centre / both |
| 2 | Size | under 50 / 50–150 / 150–300 / over 300 students or trainees |
| 3 | Biggest time drain | attendance / receipts and payments / teacher pay / timetable / Excel and backups |
| 4 | Current organisation | paper / Excel / another software / a mix |
| 5 | Desired start | this week / this month / this quarter / still comparing |

Scoring weights sum to 100:

- horizon 30 (this week 30, this month 22, this quarter 12, comparing 0);
- priority 20 (payroll 20, receipts 16, attendance 16, Excel/backups 14, timetable 10);
- size 20 (300+ 20, 150–300 15, 50–150 10, under 50 5);
- current tool 15 (paper 12, Excel 12, mix 8, software 0);
- profile 15 (both 15, school 10, centre 10).

Bands: hot ≥ 70, warm 40–69, cold < 40.

Pack rules, first match wins:

1. size 300+ → Complet
2. priority payroll → Complet
3. profile both + tool Excel/mix → Complet
4. size 50–300 → Plus
5. priority receipts/attendance/timetable → Plus
6. tool Excel/mix → Plus
7. otherwise → Essentiel

Each rule has a short, factual reason in messages, built from the selected labels. No “best for you” guarantee. The owner can change weights, rules and copy in one file; tests cover the matrix.

Micro-reactions are neutral acknowledgements (“C’est noté.”, “Un point très fréquent.”, “Merci, ça m’aide à cibler.”). They make no claims.

Quiz state persists answers in `sessionStorage` only; no PII is stored before submission. On refresh, answers restore. On success, state clears.

### 9.9 Lead API

`POST /api/leads` accepts JSON:

```json
{
  "eventId": "uuid",
  "locale": "fr",
  "answers": {
    "profile": "school",
    "size": "50-150",
    "priority": "receipts",
    "tool": "excel",
    "horizon": "month"
  },
  "name": "Nom",
  "phone": "55 123 456",
  "consent": true,
  "website": ""
}
```

`website` is the honeypot. The server does not trust client scores, pack recommendations or attribution. A retry may also send `confirmationToken`, the raw token the client received from the first successful response; it is optional and never persisted in the request log.

Server sequence:

1. Reject wrong method/content type and bodies over 8 KB.
2. Check `Origin` against the site origin, the current Vercel URL and localhost in development; reject cross-origin requests.
3. Rate limit by hashed IP: 5 submissions/hour and 20/day per IP hash. Return 429 with `Retry-After`.
4. Validate with zod: UUID event id, locale enum, all five answer ids, name 2–80 characters without control characters, Tunisian phone, consent true, honeypot empty.
5. Normalise the phone to `+216XXXXXXXX` (accept local 8 digits, `+216`, `00216`, spaces, dashes; reject other country codes).
6. Recompute score, band and pack from `quiz.ts`.
7. Insert lead, `created`/`quiz_completed` lead events and notification outbox rows in one transaction. `event_id` is unique; a duplicate does not create another lead.
8. On a duplicate, if the client sent a `confirmationToken` whose SHA-256 matches the stored hash and the token has not expired, return the existing reference and the same URL. Otherwise rotate the confirmation token, update its hash and expiry, and return the new URL; the previous confirmation link stops working. This keeps the raw token out of the database while making a network retry safe.
9. Commit. Then attempt owner notification with a short timeout. A provider failure updates the outbox to pending/failed and never rolls back the lead.
10. Return `201` with `reference`, `confirmationUrl`, `recommendedPack` and `scoreBand`. A duplicate returns `200` with the same shape.

`ACX-L-XXXXXX` uses the Crockford alphabet `0123456789ABCDEFGHJKMNPQRSTVWXYZ`, six characters, generated with `crypto.randomBytes` and a unique constraint with retry.

The confirmation URL contains a 32-byte base64url token. Only its SHA-256 hash and a 30-day expiry are stored. The page shows no phone number and no full attribution. The client may keep the raw token in memory/`sessionStorage` for a retry, but it is never logged or stored server-side.

Error responses are `{ ok: false, error: { code, message } }`; messages are localized by the client from the code, and no PII or stack trace is returned. If the database is unavailable, the API returns 503 and the quiz shows a direct WhatsApp fallback.

### 9.10 Data model

PostgreSQL with Drizzle migrations. Closed sets use `pgEnum`; open event names use text.

**`leads`**

- `id` uuid pk
- `reference` text unique (`ACX-L-XXXXXX`)
- `event_id` uuid unique (idempotency and Meta Lead event id)
- `public_token_hash` text unique
- `public_token_expires_at` timestamptz
- `locale` enum (`fr`,`en`,`ar`)
- `name` text
- `phone_e164` text
- `answers` jsonb
- `score` integer
- `score_band` enum (`hot`,`warm`,`cold`)
- `recommended_pack` enum (`essentiel`,`plus`,`complet`)
- `status` enum (`new`,`contacted`,`demo_booked`,`demo_done`,`won`,`lost`,`spam`)
- `source` jsonb (UTM, fbclid, referrer, landing path)
- `meta_consent` boolean (effective analytics permission at submission)
- `meta_consent_mode` enum (`notice`,`opt-in`)
- `meta_consent_at` timestamptz nullable (null when permission came from the notice default, not an explicit choice)
- `consent_at` timestamptz (contact consent, separate from analytics)
- `consent_version` text
- `notification_status` enum (`pending`,`sent`,`failed`,`skipped`)
- `created_at`, `updated_at`, `last_contacted_at`, `demo_at`

Indexes: created_at desc, status, score_band, recommended_pack, phone_e164, locale.

**`lead_events`**

- `id` bigserial pk
- `lead_id` uuid fk
- `type` text (`created`, `quiz_completed`, `contacted`, `demo_booked`, `demo_done`, `whatsapp_clicked`, `order_created`, `paid`, `delivered`, `status_changed`, `note_added`, `notification_failed`, `purchase_sent`, `purchase_failed`)
- `payload` jsonb
- `actor_admin_id` uuid nullable
- `created_at`

Indexes: lead_id + created_at, type.

**`lead_notes`**

- `id` uuid pk, `lead_id` fk, `author_admin_id` fk, `body` text (max 4,000), `created_at`.
- Append-only in the application; no edit/delete UI. Legal erasure is a separate documented procedure.

**`orders`**

- `id` uuid pk
- `reference` text unique (`ACX-O-XXXXXX`)
- `lead_id` fk
- `pack` enum (`essentiel`,`plus`,`complet`)
- `amount_millimes` integer (150000, 249000, 299000)
- `currency` text default `TND` with check
- `status` enum (`pending`,`paid`,`delivered`,`refunded`,`cancelled`)
- `payment_method` text, `payment_reference` text, `paid_at` timestamptz
- `delivery_token_hash` text, `delivery_token_expires_at` timestamptz
- `delivery_download_count` integer default 0, `delivery_first_downloaded_at` timestamptz, `delivery_last_download_at` timestamptz
- `request_code` text nullable (the customer’s `ACX-R-…`, validated for shape, never decoded or signed by the website)
- `activation_issued_at` timestamptz nullable (owner issued `ACX-A` offline)
- `activation_confirmed_at` timestamptz nullable (customer confirmed the app is activated)
- `delivered_at` timestamptz nullable (admin marked the order delivered)
- `purchase_event_id` uuid unique, `purchase_sent_at` timestamptz
- `notes` text
- `created_at`, `updated_at`

Indexes: lead_id, status, created_at.

**`notification_outbox`**

- `id` uuid pk, `lead_id` fk nullable, `order_id` uuid nullable
- `topic` text (`lead_created`, `order_paid`, `delivery_ready`)
- `channel` text (`email`, `telegram`)
- `status` enum (`pending`,`sent`,`failed`,`skipped`)
- `attempts` integer, `last_error` text, `next_attempt_at` timestamptz, `sent_at` timestamptz, `created_at`
- The message is rendered from the lead/order at send time, so PII is not duplicated in the outbox.

**`admin_users`**

- `id` uuid pk, `email` text unique, `password_hash` text, `totp_secret_enc` text
- `totp_enabled` boolean, `recovery_code_hashes` jsonb
- `disabled_at`, `last_login_at`, `created_at`, `updated_at`

**`admin_sessions`**

- `id` uuid pk, `admin_id` fk, `token_hash` text unique, `csrf_token` text
- `expires_at`, `last_seen_at`, `ip_hash`, `user_agent`, `revoked_at`, `created_at`

**`audit_log`**

- `id` bigserial, `actor_admin_id`, `action`, `entity_type`, `entity_id`
- `ip_hash`, `user_agent`, `payload` jsonb (no secrets), `created_at`

**`rate_limits`**

- `key` text pk (hashed IP + action + window), `count` integer, `expires_at` timestamptz.
- A cleanup routine deletes expired rows.

Retention periods are configurable and remain an owner decision. Default: leads/events 24 months, admin sessions 30 days, audit 12 months; erasure is a documented CLI/SQL procedure.

### 9.11 Notifications

- Owner email via Resend HTTP API (`RESEND_API_KEY`, `FROM_EMAIL`, `OWNER_EMAIL`) and/or Telegram Bot API (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
- On lead creation, outbox rows are written in the same transaction as the lead. The API attempts delivery immediately with a short timeout. Failure is recorded; the lead remains.
- Vercel Cron calls `/api/cron/notifications` every 5 minutes with `CRON_SECRET`, retrying pending rows up to five attempts. If the Vercel plan cannot run a 5-minute cron, a GitHub Actions scheduled workflow calls the same endpoint.
- The admin dashboard shows failed notifications and allows a resend.
- No customer auto-email in v1. The admin sends the WhatsApp delivery message manually, after reviewing it.
- Notification payload: reference, name, phone, pack, score band, locale, answer labels, source, confirmation URL and admin URL. No PII in logs.

### 9.12 Orders, payment and private delivery

- Orders are created by the admin from a lead, with pack and amount prefilled from the confirmed prices. An order reference is `ACX-O-XXXXXX`.
- Payment is agreed after the demo. The admin marks paid only after confirming receipt, recording method, reference and paid date.
- Mark paid is idempotent: the first transition to paid inserts the `paid` lead event, updates the lead to `won`, writes the audit entry and sends Purchase once. A retry reuses the stored `purchase_event_id`; `purchase_sent_at` prevents duplicates.
- Purchase is sent to Meta CAPI with value (TND), currency, pack content id and order reference. If the lead did not consent to analytics, Purchase is skipped and recorded as such; the order still completes.
- Delivery link: 32-byte token, SHA-256 hash stored, 72-hour expiry, maximum three downloads, `no-store`, `noindex`. Regenerating invalidates the previous hash.
- The download route verifies the hash, increments the count and redirects to a short-lived signed storage URL. If storage is not configured, the admin page disables delivery and explains what is missing; mark paid still works.
- Storage adapter: `local` for development and S3-compatible private storage (Cloudflare R2/S3) for production, selected by env. Vercel Blob can be added behind the same interface after the owner chooses a provider. The public Worker installer feed is not used.
- **The public feed is a launch blocker.** The current `https://acadex-backup.zglm.workers.dev/updates/latest` feed remains independently reachable even after the website stops linking to it. Private delivery is only true when the owner disables or rotates that public feed and points desktop CI at the private storage. That is an external ops change in the desktop project, not something this website can do alone. Until it happens, the site must not claim the installer is private; the launch checklist stays blocked.
- The admin generates a locale-specific WhatsApp message containing the customer name, `ACX-O` order reference, private link, `ACX-L` lead reference and the exact instruction: install, open Acadex, send the `ACX-R` shown on the activation screen, then receive `ACX-A`. The admin reviews and sends; the token is never logged.
- Licence record: the admin pastes the customer’s `ACX-R` into the order (shape-validated only; the website never decodes or signs it), records when the owner issued `ACX-A` offline, and records when the customer confirms activation. The full `ACX-A` is not stored; it can be reissued from the request code with the owner’s offline tool.
- “Mark delivered” means the customer confirmed the app is installed **and activated**. A downloaded installer alone is not delivered; the order remains `paid` until activation is confirmed. The funnel’s delivered stage uses `activation_confirmed_at`/`delivered_at`, not the download count.

### 9.13 Admin

- `/admin/login`: email, password, TOTP; generic errors; rate limit 5 attempts per 15 minutes per IP hash + email; no user enumeration.
- Session: opaque 32-byte token, SHA-256 stored; `__Host-acx_admin` cookie in production (Secure, HttpOnly, SameSite=Lax, Path=/); 12-hour absolute and 2-hour idle expiry; revocation supported.
- CSRF: random token stored in the session row, rendered as a hidden field in every mutating form, compared timing-safely, plus origin checks.
- Provisioning: `pnpm admin:create` prompts for email/password, generates a TOTP secret and recovery codes, prints the otpauth URL once and stores only hashes/encrypted secret. `pnpm admin:reset` resets password/TOTP. No public signup or email reset.
- All admin routes are `noindex, nofollow`, `Cache-Control: no-store`, and protected by a server-side layout check plus per-action checks. Admin is French-only with strings in `messages/admin.fr.json`.
- Dashboard: two distinct views. **Pipeline** is a current-status snapshot (new, contacted, demo booked, demo done, won, lost) for the leads currently in that state. **Funnel** is a cohort view: leads created in the selected date range, counted once per stage they actually reached (via `lead_events`), even if an admin skipped a status. Conversion is stage leads / cohort leads; skipped stages are not backfilled. Revenue is reported separately as the sum of `orders.amount_millimes` with `paid_at` in the range, so a lead with multiple orders counts once in the funnel but all paid orders count in revenue. Source and pack breakdowns use the cohort.
- Leads: filter by status, pack, score band, locale and date; search by name, phone or reference; paginated; phone masked in the list, full in detail. Detail: answers, score, recommendation, source, consent, timeline, notes, status change, create order, WhatsApp, resend notification, mark spam.
- Orders: list/filter; detail with payment details, mark paid, generate/regenerate delivery link, copy WhatsApp message, licence panel (paste `ACX-R`, record `ACX-A` issued, record activation confirmed), mark delivered, mark refunded/cancelled.
- CSV export: leads and orders, filter-aware, UTF-8 BOM, formula-injection protection, `no-store`, audited.
- Funnel view: new → contacted → demo booked → demo done → paid → delivered, using the cohort definition above. No PII in aggregate views.

### 9.14 Meta measurement and consent

The six events share one deduplication model: the browser Pixel fires the five browser events with a generated `event_id`, CAPI receives the same event id, and Purchase is server-only because it happens after the demo.

| Event | Trigger | Pixel | CAPI | Event id | Notes |
| --- | --- | --- | --- | --- | --- |
| `PageView` | route change | yes | yes | client UUID per view | admin excluded |
| `QuizStart` | quiz mount | yes | yes | client UUID stored in quiz state | no PII |
| `QuizComplete` | fifth answer | yes | yes | client UUID | pack/score band only |
| `Lead` | successful lead API | yes | yes | client UUID = `leads.event_id` | hashed name/phone |
| `Contact` | WhatsApp click on confirmation | yes | yes | client UUID per page view | lead reference |
| `Purchase` | first mark-paid transition | no | yes | server UUID stored on order | value/currency TND |

Implementation:

- Client helper generates a UUID, calls `fbq('track', name, data, { eventID })` when Pixel is allowed, and posts `{ eventName, eventId, locale, sourceUrl }` to `/api/events` for CAPI. The lead endpoint handles Lead itself.
- `/api/events` validates event name, UUID, locale and body size; checks origin; rate limits 60/hour per IP hash; reads the consent cookie; sends CAPI only when allowed; returns 204.
- CAPI client posts to the configured Graph API version with `action_source: website`, `event_source_url`, `client_ip_address`, `client_user_agent`, `fbc`/`fbp`, hashed `em`/`ph` where applicable, and `test_event_code` in non-production. Timeout 5 seconds; failures are logged without PII and never break the user flow.
- Hashing: SHA-256 of lowercased/trimmed names and E.164 digits for phone. No raw phone/name in CAPI logs.
- Attribution: first-party `acx_attr` cookie, 30 days, HttpOnly/Secure/SameSite=Lax, stores UTM fields, `fbclid`, `gclid`, referrer, landing path and first/last seen. Middleware captures it. A `_fbc` cookie is set from `fbclid`; a first-party `_fbp` is generated if absent. The lead stores the source object; the admin displays it.
- Consent state is explicit. The `acx_consent` cookie is first-party, 6 months, `granted|denied`, and absent means no choice yet:

  | Cookie | `CONSENT_MODE=notice` | `CONSENT_MODE=opt-in` |
  | --- | --- | --- |
  | absent | allowed; notice is shown | denied; banner is shown |
  | `granted` | allowed | allowed |
  | `denied` | denied | denied |

  The banner sets the cookie and reloads so the Pixel cannot remain loaded after a refusal. The lead stores `meta_consent` (effective permission), `meta_consent_mode` and `meta_consent_at` (null when the notice default, not an explicit choice, granted permission). Contact consent is separate: `consent_at` and `consent_version`.
- Pixel loading: a first-party `/meta-pixel.js` loader is injected only when analytics is allowed. It reads its pixel id/event id from data attributes, loads `https://connect.facebook.net/en_US/fbevents.js`, initializes and calls the event. There is no inline third-party bootstrap. CAPI endpoints read the same consent cookie and apply the same defaults.
- CSP strategy: static marketing pages use `script-src 'self' 'unsafe-inline' https://connect.facebook.net` because Next injects its bootstrap inline and the page has no user-generated HTML. Quiz, confirmation and admin are dynamic and use a per-request nonce (`'nonce-…'`, no `'unsafe-inline'`). `style-src` allows `'self' 'unsafe-inline'`; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`. If the owner later requires a nonce everywhere, marketing pages must become dynamic; that tradeoff is recorded in §10.
- The old Plausible/Umami/GA4 layer is retired. A secondary provider can be added later behind the same consent gate.

### 9.15 SEO, metadata and redirects

- `generateMetadata` per page/locale: title, description, canonical, `alternates.languages` for fr/en/ar, `x-default` = the French page, Open Graph and Twitter cards.
- `metadataBase` from `NEXT_PUBLIC_SITE_URL`; preview deployments are `noindex` via middleware.
- JSON-LD: Organization (only owner-confirmed contact details), SoftwareApplication with three TND Offers, FAQPage only where the visible FAQ matches, BreadcrumbList on content pages. No aggregateRating, review, downloadUrl or invented award.
- `sitemap.ts` enumerates all approved public pages in all locales, excluding admin, API, download, confirmation, draft legal pages and noindex pages.
- `robots.ts` allows public pages and disallows `/admin`, `/api`, `/download`, `/*/confirmation/*`; sitemap URL included.
- `/download` and `/{locale}/download` return 301 to the locale home, preserving query.
- Existing FR/AR slugs are preserved. If any URL must change, add an explicit 301 map; never rely on a soft 404.
- 404 is localized with links to home, pricing and quiz.
- Canonical host and final domain remain owner decisions; until then, use the current Vercel origin from env.

### 9.16 Security and privacy

- Secrets only in env: `DATABASE_URL`, `AUTH_SECRET`, `RATE_LIMIT_SALT`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_TEST_EVENT_CODE`, `CONSENT_MODE`, `RESEND_API_KEY`, `OWNER_EMAIL`, `FROM_EMAIL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CRON_SECRET`, installer storage credentials. `.env.example` documents names, not values.
- Password hashing with Node `crypto.scrypt` (per-user salt, 64-byte output, timing-safe compare). TOTP secret encrypted at rest with AES-256-GCM using `AUTH_SECRET`; recovery codes hashed and one-time.
- All mutations validate with zod, check same-origin, and re-check the admin session. Public endpoints have body caps, honeypots and rate limits.
- SQL through Drizzle parameterised queries. Admin notes rendered as text, never HTML. MDX is repository content, not user input.
- Security headers: HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'`, and the hybrid CSP described in §9.14 (static marketing allowlist, dynamic nonce for quiz/confirmation/admin). Admin and API `no-store`.
- No PII in logs, error messages or analytics. IP addresses are hashed for rate limiting. Phone/name are hashed before CAPI.
- CSV exports are authenticated, audited, `no-store`, and protected against formula injection.
- Data retention and erasure procedures are documented; automatic deletion is not enabled until the owner approves a retention period.
- Dependency updates: pinned versions, lockfile, `pnpm audit` in CI, Dependabot/Renovate.

### 9.17 Accessibility and performance

Targets (owner can tighten in `OPEN_ITEMS.md` C6):

- WCAG 2.2 AA.
- Lighthouse mobile ≥ 90 Performance, ≥ 95 Accessibility, ≥ 95 Best Practices, ≥ 95 SEO on home, pricing, quiz and Arabic home.
- LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms on a mid-tier mobile profile.
- Initial public route JS ≤ 170 KB gzip; quiz ≤ 200 KB; no route above 250 KB. CSS ≤ 60 KB gzip.
- Hero image ≤ 200 KB; each screenshot ≤ 150 KB; Arabic font ≤ 35 KB.
- Axe: no serious or critical violations on key pages.
- Full funnel completable by keyboard; visible focus; Escape closes menus; no focus traps.
- Reduced motion respected; no autoplay; video poster only until tap.
- RTL tested at 360, 768 and 1280; no clipped Arabic text or mirrored layout errors.
- Images have width/height and meaningful alt text; decorative images are empty-alt.
- Tables have captions/scope; quiz options are a fieldset/legend radio group; progress uses `role="progressbar"`; micro-reactions use `aria-live`.

Performance strategy: static marketing pages, system Latin fonts, Arabic font only on Arabic routes, `next/image`, no animation/chart libraries, video loaded on click, server-rendered MDX, minimal client components (menu, language, quiz, consent, WhatsApp event, video).

### 9.18 Testing and CI

- Unit (Vitest): quiz scoring/pack matrix, phone/name validation, TND formatting, reference/token generation, CSV escaping, CAPI hashing/payload/dedup, consent gating, pathname mapping, content key parity/frontmatter/claim checks.
- Integration (Vitest + real PostgreSQL test database): lead creation/idempotency/rate limit/honeypot/origin, duplicate token echo/rotation, consent defaults in both modes, notification failure does not roll back, confirmation token lookup/expiry, admin login/TOTP/session/CSRF, mark paid + Purchase once, delivery token hash/expiry/download count, `ACX-R` recording/activation states, CSV export, pipeline/funnel cohort queries.
- E2E (Playwright): quiz → lead → confirmation; invalid token; WhatsApp Contact event; admin login → lead → order → mark paid → delivery link; CSV; locale switching/cookie/root redirect; `/download` 301; no public download; RTL and mobile layouts; axe scans.
- Visual checks: screenshots at 360/768/1280 for fr/en/ar; light/dark section contrast.
- Lighthouse CI against a production build for home, pricing, quiz and Arabic home.
- Content check: every public page has one h1, metadata, canonical, hreflang/x-default; every CTA points to the quiz; no banned claim phrases; no `TODO_OWNER`; no download link.
- CI: GitHub Actions with pnpm cache, Postgres service, migrations, lint, typecheck, unit, integration, build, E2E and Lighthouse. Branch protection requires the checks.
- Local: `docker compose up -d db` (Postgres 17) or `DATABASE_URL_TEST` to an existing database; `pnpm db:migrate`; `pnpm dev`.

### 9.19 Deployment and operations

- Vercel Next.js preset, Node 24, `pnpm install --frozen-lockfile`, `pnpm build`.
- Migrations are not run inside `next build`; run `pnpm db:migrate` in CI/manual release after a backup.
- Vercel Cron: `/api/cron/notifications` every 5 minutes (Pro plan) or a GitHub Actions schedule hitting the same endpoint with `CRON_SECRET`.
- Environment-specific databases; preview deployments use a staging database, never production PII.
- Backups/PITR depend on the chosen provider; document a restore drill.
- Runbook: create/reset admin, upload installer, configure storage, test Meta events with `META_TEST_EVENT_CODE`, mark paid, regenerate delivery link, resend notification, export CSV, erase a lead, rotate secrets, revoke sessions.
- Monitoring: `/api/health` (DB/config check, no secrets), Vercel logs, failed-notification panel, optional Sentry.
- Launch: verify `/download` 301, no public installer, sitemap/robots, hreflang, admin noindex, Meta test events, a real end-to-end paid order in staging.

### 9.20 Migration from Notion

The current leads/orders live only in Notion. The default is **no automatic import**: the new admin starts with new leads and orders, and the old Notion database remains a read-only archive. This avoids inventing statuses, preserving stale references, or firing Meta events for historical purchases.

If the owner wants continuity, a one-time import script can map exported Notion rows into `leads`/`orders`, preserve `ACX-O` references where they exist, deduplicate by reference/phone, mark `source.imported = true`, and import notes as `lead_notes`. It must not send notifications or Meta events, and it must be reviewed on staging before touching production. This is a separate scope decision, not part of the default build.

## 10. Builder calls to check

These are implementation decisions I made because the brief or the project leaves them open. They are not owner facts; correct any you disagree with.

1. Base the work on `content-redesign`; tag `pre-rebuild`; keep `main` as rollback. Build the Next app at the repository root and retire the old generated output.
2. Pin TypeScript 5.9.x rather than the newly published 7.x, for ecosystem compatibility; revisit after launch.
3. Preserve existing French/Arabic slugs; use new English slugs; use `/ar/تشخيص` and `/ar/تأكيد/[token]`.
4. Use route groups with separate root layouts for the public site and admin, so both can set `<html lang dir>` correctly.
5. Keep marketing pages static; make only quiz, confirmation, admin and APIs dynamic. Use a client-readable consent cookie so the layout never becomes dynamic.
6. Use the home section order and design rhythm in §9.6; no theme toggle, only alternating dark/light sections.
7. Use the five quiz questions, weights and pack rules in §9.8 as the default config.
8. Treat `ACX-L` as a dossier reference and label it explicitly; never generate or imply an activation code.
9. Use the lead/order status sets in §9.10; allow free admin transitions with audit, auto-set lead `won` on paid.
10. Use Postgres-backed fixed-window rate limits rather than Redis.
11. Use Node `scrypt` + TOTP + database sessions for the single owner account; CLI provisioning/reset, no email reset.
12. Pixel fires the five browser events; CAPI receives all six with shared event ids; Purchase is server-only.
13. Default `CONSENT_MODE=notice`; no Pixel until the owner supplies a Pixel ID and chooses the legal mode.
14. Default `CALLBACK_PROMISE` to a no-time-guarantee sentence until the owner supplies exact wording.
15. Default legal pages to draft/noindex until owner/lawyer copy is approved.
16. Retire `hero.webp` and any screenshot with identifiable data; publish only audited assets.
17. Use Cairo Arabic (existing OFL) and the system Latin stack; no new Latin webfont.
18. Use a claims register; render `approved` and builder-`verified` factual claims, never pending/rejected. No testimonials/stats by default.
19. Implement delivery storage as a `local|s3` adapter; Vercel Blob can be added later.
20. Use an outbox + immediate attempt + cron retry for owner notifications; no customer auto-email in v1.
21. Static marketing pages use an allowlist CSP with `'unsafe-inline'` for Next’s bootstrap; quiz/confirmation/admin use a nonce and are dynamic. If nonce everywhere is required, marketing pages become dynamic.
22. Idempotent lead retries may echo the raw confirmation token; a matching hash returns the same URL, otherwise the token rotates and the old link dies. Only the hash is stored.
23. Consent defaults: absent cookie is allowed in `notice`, denied in `opt-in`; the banner reloads after a choice.
24. Record the customer’s `ACX-R`, `ACX-A` issue date and activation confirmation on the order; “delivered” means activated, not merely downloaded.
25. Funnel reporting uses a lead cohort created in the date range and stage-reached events; pipeline is a separate current-status view; revenue is summed by `paid_at`.
26. Start with no Notion import; the old database is a read-only archive. A one-time import is separate scope if requested.
27. Treat the public Worker installer feed as a launch blocker until the owner disables/rotates it and repoints desktop CI.

## 11. Owner decisions still open

`OPEN_ITEMS.md` remains the full register. The rebuild can start on the defaults above, but these must be answered before the phase that depends on them:

- Before Phase 3 (public pages): final contact details (A14), callback promise (A11), demo method (A12), founder photo/bio (B1), testimonials or explicit “none” (B2), claim verification (B3), screenshot/video approval and PII anonymisation (B4/B5), pricing/pack confirmation (B7), content/blog scope (B9), legal page scope (B10).
- Before Phase 4 (leads): database provider/retention (A4), notification channels (A5), quiz copy/weights approval (A13).
- Before Phase 5 (paid delivery): installer hosting and public-feed shutdown/CI ownership (A3), admin account/security details (A8), payment methods/invoicing (A9), second-PC policy (B8), existing Notion data decision (A15).
- Before Phase 6 (measurement): Pixel ID/CAPI token/domain verification, consent mode and banner copy (A6, C8), attribution storage details (C3).
- Before Phase 7 (launch): final domain/redirects (A7), legal copy/lawyer review (A10), native Arabic/English review (B6), performance/accessibility budgets (C6), hosting/CI plan (C7).

The builder seeds the claims register and publishes only builder-verified facts during Phase 3. The owner still reviews the `pending` claims list before launch; a pending claim is never published just because the page exists.

Where an item is unanswered, the build uses a visible draft placeholder, a feature flag, or omits the claim. It never publishes an invented fact.

## 12. Phases and commit boundaries

**Phase 2 — Foundation.** Branch `rebuild/funnel` from `content-redesign`; tag `pre-rebuild`. Scaffold Next, tokens, fonts, layout, route groups, i18n, pathname map, UI primitives, header/footer, locale switcher, mobile CTA, SEO helpers, test/CI harness, asset audit, legacy move. Deliverable: shell renders in fr/en/ar; build and smoke tests pass. Commit.

**Phase 3 — Public pages.** Home, two segment pages, four feature pages, pricing, legal shells, FR/AR content migration, EN drafts, claims register, no public download, every CTA to quiz, metadata/hreflang/sitemap/robots/JSON-LD, 360/RTL design QA. Commit.

**Phase 4 — Quiz, leads, confirmation.** Schema/migrations, quiz config and UI, lead API, rate limits/origin/honeypot/idempotency, confirmation page, notification outbox, lead/quiz events, tests. Commit.

**Phase 5 — Admin, orders, delivery.** Auth/session/CSRF/CLI, admin dashboard/leads/orders/notes/status, order creation, mark paid, Purchase CAPI, private delivery token/storage, WhatsApp message, CSV, funnel, audit. Commit.

**Phase 6 — Measurement and hardening.** Pixel/CAPI for all events, consent banner, 30-day attribution, `_fbc`/`_fbp`, dedup tests, CSP, security review, privacy/retention runbook, dependency audit. Commit.

**Phase 7 — Launch QA.** Legal copy, native AR/EN review, final claims/assets, Lighthouse/axe/E2E, domain/redirects, staging paid-order test, production migration and admin seed, installer upload, Meta live test, README/runbook. Commit and tag release.

Each phase ends with `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and the relevant E2E checks, plus a commit.

## 13. Acceptance criteria

1. `/fr`, `/en`, `/ar` exist for home, both segments, four features, pricing, quiz, confirmation and legal pages; RTL, hreflang and `x-default` are correct; root uses cookie → `Accept-Language` → French.
2. All public copy is in locale files/MDX; no hardcoded strings; Arabic uses Latin “Acadex”, Latin digits and `DT`; TND is the only currency.
3. No public download from the website: `/download` is 301 to the locale home; no download section, CTA or schema URL; the website installer route is reachable only through a hashed, expiring token. The separate public Worker feed is disabled/rotated before launch; until then, criterion 3 is not met and the launch is blocked.
4. The quiz has five questions, progress, Back, auto-advance, micro-reactions and no PII before result/contact; recommendation and score are server-recomputed from config.
5. A successful lead returns `ACX-L-XXXXXX`, shows `CALLBACK_PROMISE` and WhatsApp, and no download; the confirmation page is clear that `ACX-L` is a reference, not an activation code.
6. `POST /api/leads` has zod validation, honeypot, per-IP rate limit, origin check and `event_id` idempotency; a notification failure never loses the lead.
7. Admin is noindex, authenticated with password + TOTP + revocable sessions + CSRF; it lists/filters/opens leads, notes, status, orders, marks paid, generates the private link, generates the WhatsApp message, exports CSV and shows the funnel.
8. Mark paid fires Purchase exactly once, sends the private link, and stores only the token hash; the delivery link expires and has a download cap. The order records the customer’s `ACX-R`, when `ACX-A` was issued offline and when activation was confirmed; “delivered” means activated.
9. The browser Pixel fires PageView, QuizStart, QuizComplete, Lead and Contact; CAPI receives those five plus the server-only Purchase, all with shared event ids; 30-day UTM/fbclid attribution is stored; phone/name are hashed; consent mode is honored.
10. The design uses the tokens, calm dark/light rhythm, system Latin + self-hosted Arabic, 360-first layout, logical properties, no popups/carousels/emoji/struck prices/ribbons/stats/transcript/home comparison.
11. Feature pages and pricing are restyled in all three languages; every CTA goes to the quiz.
12. Lighthouse/axe budgets in §9.17 pass on key pages; the funnel works by keyboard and at 360 in all locales.
13. No invented claims, testimonials, logos, statistics, guarantees or scarcity; claims render only from the `approved` or builder-`verified` register, and pending claims are never published.
14. The desktop app, licence format, activation logic and signing key are untouched.
15. `README.md`, `.env.example`, migrations, runbook and the admin provisioning instructions are current.
16. The Notion migration decision is recorded; if no import is chosen, the old database remains a read-only archive, and no historical Meta events or notifications are fired.
17. The public Worker feed is disabled or rotated, and desktop CI publishes to private storage, before the launch is declared complete.

## 14. Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Customers expect `ACX-L` to activate the app | Support confusion | Label it “référence de dossier”; explain the `ACX-R` → `ACX-A` step on the confirmation page, in the admin message and in the FAQ |
| Installer storage is not truly private | Public installer leak | Token gate + private S3/R2 signed URL; disable/rotate the public Worker feed and repoint desktop CI; verify with an unauthenticated request in staging; launch blocker until then |
| Existing screenshots contain real PII | Privacy harm | Asset audit; re-capture with demo data or redact; do not copy to `public/` until approved |
| Current copy contains unverified claims | Misleading marketing | Claims register; builder-verified facts publish, pending/legal claims wait for owner approval; content check |
| Existing Notion data is stranded | Lost follow-ups | Owner decides: read-only archive or one-time reviewed import; no historical Meta events/notifications |
| Static marketing CSP allows inline scripts | Weaker XSS defense | No user-generated HTML; dynamic nonce on quiz/confirmation/admin; revisit if the owner requires nonce everywhere |
| Next/TypeScript ecosystem churn | Build failures | Pin versions; lockfile; CI compatibility check; TypeScript 5.9 |
| Marketing pages become dynamic through cookies | Slower pages | Only middleware reads the locale cookie; consent is client-side; static generation with `setRequestLocale` |
| CAPI consent cookie is tamperable | Weak consent evidence | Accepted risk: consent is user-controlled; server gates on the cookie and stores `meta_consent`; no security boundary depends on it |
| Vercel cron plan limits | Delayed notifications | Immediate attempt + admin resend; GitHub Actions fallback scheduler |
| Single admin loses TOTP/password | Lockout | Recovery codes; `pnpm admin:reset`; documented owner procedure |
| Manual payment discipline | Unpaid delivery | Mark paid requires method/reference/date; audit; delivery link separate action |
| Arabic/English copy quality | Trust | Native review before launch; drafts marked; no machine copy published as final |
| Legal copy missing | Compliance | Draft/noindex pages until owner/lawyer approval; no invented terms |
| Old URLs lose SEO | Traffic drop | Preserve FR/AR slugs; explicit 301 map; sitemap resubmission; monitor |
| Desktop app is French-only | Wrong expectation | State it in FAQ and feature copy only after owner confirmation; never imply translated UI |
| Data retention/erasure undefined | Privacy risk | Configurable retention; documented erasure procedure; owner sign-off |
| Notification provider outage | Missed leads | Lead saved first; outbox retry; admin failure panel; WhatsApp fallback |

## 15. What the builder still decides

- Exact component APIs, CSS class structure, MDX component set and test fixtures.
- The final SQL migration files and repository query shapes.
- The exact copy of the quiz questions, reasons and micro-reactions in FR/EN/AR (within the intents and rules above, and subject to native review).
- The precise visual composition of each section within the tokens and rhythm above.
- The redaction/re-capture of screenshots and the final OG image set.
- The implementation details of the S3-compatible storage adapter, once the owner chooses a provider.

Nothing in this list changes the product decisions above without coming back for approval.
