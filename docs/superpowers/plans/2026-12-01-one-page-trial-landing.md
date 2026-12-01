# One page around the free trial — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 17-page dark site with one light page per language that tells target → problem → value → result → six steps → plans, and whose order form receives the app's plan link with the machine's request code.

**Architecture:** The existing dependency-free static generator stays: `src/page.html` + `src/i18n/*.json` → `scripts/build.mjs` → `fr/ ar/ en/index.html`, committed with their sources. Everything that decides something (prices, the hash, the request code, the phone, the payload, the confirmation) lives in two small modules that load in the browser and in `node --test`; `assets/site.js` only wires them to the page. The 14 removed addresses get a permanent redirect and a static stub.

**Tech Stack:** Node ≥ 20 (`node --test`, ES modules for scripts, UMD for browser modules), plain HTML/CSS/JS, Vercel static hosting + one Node function (`api/order-notion.js`). No package.json, no dependency.

**Spec:** `docs/superpowers/specs/2026-11-30-one-page-trial-landing-design.md` — read it with this plan; its §5 and §6 tables hold the French that is used verbatim.

## Global Constraints

- No dependency is added: no `package.json`, no framework, no bundler. Tests are `node --test`; the build is `node scripts/build.mjs`.
- After any change to a source: `node scripts/build.mjs`, then `node --test`, then commit the sources **and** the published files (`fr/`, `ar/`, `en/`, `index.html`, `404.html`, `sitemap.xml`, `robots.txt`).
- Branch `landing/one-page-trial`, cut from `main`. Never commit on `main`, never push, never touch another branch (the controller alone does the one commit on `content-redesign` in Task 8).
- The security policy forbids inline code: every `<script>` has a `src`, except JSON data (`type="application/json"`, `type="application/ld+json"`).
- Prices are in dinars only, written `150 DT`, `249 DT` (old `450 DT`), `299 DT` (old `600 DT`) in the three languages — Latin digits and Latin « DT » in Arabic too. No country or currency picker.
- The licence line « un seul paiement, licence à vie » is read in the hero, the six steps, the plans and the order form.
- No button says « commander » or « acheter ». The sentences « pas de période d'essai » and « code d'activation est nécessaire » appear nowhere. No testimonial, client count, rating, deadline, percentage or hours saved.
- Section ids, in page order: `top, who, problem, features, result, how, plans, faq, get, contact`; `id="data"` is on the fifth value card.
- `#order-essentiel`, `#order-plus`, `#order-complet` open the order form on that plan; a bare `#order` opens it on Complet. `/download` is unchanged and public.
- The three dictionaries hold exactly the same keys. Arabic is laid out with logical CSS properties only.
- Nothing is claimed that the app does not do: each plan's list is the app's own (`D:\School Management System\apps\renderer\src\lib\plans.ts`, `PLAN_META` / `planIncludes`).

## Review Focus

1. **A phone typed in another form than eight digits** (`+216 55 518 492`, `0021655518492`, `21655518492`, `+33 6 12 34 56 78`): the number sent is the one the visitor means, never `+216` glued in front of a foreign number. → Task 1, `phoneFromInput` tests.
2. **A damaged `rc`** (lower case, spaces, twice in the address, 2 000 characters, HTML in it) or `from=app` with no `rc`: the form opens and the order goes through; a shape-valid code is sent in canonical form, anything else is dropped; the code is only ever written with `textContent`. → Task 1 tests, Task 2 tests, Task 5 test.
3. **The owner's Notion table has a column « Code d'activation »** (the code they send back) and none for the request code: the request code must never land there. → Task 2 test.
4. **The hash changes after the page is loaded** (a `#order-plus` link clicked on the page, the back button, the same plan chosen twice): the form follows the hash, and closing it clears the hash so a reload does not reopen it. → Task 5 test and the Task 8 walk.
5. **An old address without its trailing slash or with a campaign query** (`/fr/tarifs`, `/fr/tarifs/?utm_source=fb`, the Arabic ones percent-encoded): it still arrives on the page's section. → Task 7 tests.

---

## File map

| File | Responsibility | Task |
| --- | --- | --- |
| `assets/plans.js` (new) | The three plans and their prices, one source for the build, the page script and the tests | 1 |
| `assets/order.js` | Hash → plan, address → request code and source, phone, payload, confirmation | 1 |
| `api/order-notion.js` | Saves the order; now also the request code and the origin | 2 |
| `src/i18n/{fr,ar,en}.json` | Every word of the page | 3, 4 |
| `src/page.html` | The one page | 4 |
| `scripts/build.mjs` | Renders the three pages, the 404, the sitemap; no content pages, no country prices | 4, 7 |
| `assets/site.js` | Wiring only: order dialog, version label, reveal on scroll | 5 |
| `assets/site.css` | The light look | 6 |
| `scripts/shots.mjs` (new) | Screenshots of the three pages at three widths, for the builder and the owner | 6 |
| `scripts/redirects.mjs` (new), `vercel.json` | The 14 moved addresses | 7 |
| `scripts/og.mjs`, `README.md` | Share images, the commands table | 7 |
| Deleted | `scripts/content.mjs`, `src/pages/`, `assets/{localization,countries,rates}.js`, `api/geo.js`, `scripts/generate-{countries,rates}.mjs`, `tests/{countries,geo,localization,rates,landing}.test.js` | 4 |

## Setup (the controller, before Task 1)

- [ ] `cd D:\Acadex && git switch -c landing/one-page-trial main` (the working tree is on `content-redesign`, clean; its two untracked documents travel along).
- [ ] `node --test` → all pass. Note the count in the ledger as the baseline.
- [ ] Commit the spec and this plan: `git add docs/superpowers/specs/2026-11-30-one-page-trial-landing-design.md docs/superpowers/plans/2026-12-01-one-page-trial-landing.md` → `docs: design and plan of the one page around the free trial`. Leave `docs/superpowers/plans/2026-11-30-foundation.md` untracked.
- [ ] **The fifth screenshot.** The kit has no picture of the backup screen. Capture it from the desktop app (dev build, a scratch data root, school named « Académie Al Amal », one local backup made, Settings → Sauvegardes), 1280 px wide, light theme, and save it as `assets/shots/backup.webp` (quality 85, under 120 KB — encode through Chrome's canvas, as `scripts/og.mjs` does for the share images). Commit: `feat(assets): the backup screen, for the fifth subject of the page`.

---

### Task 1: The plans and the order logic

**Files:**
- Create: `assets/plans.js`, `tests/plans.test.js`
- Modify: `assets/order.js`, `tests/order.test.js`

**Interfaces:**
- Produces `AcadexPlans` (global in the browser, `require("../assets/plans.js")` in Node), same UMD wrapper as `assets/order.js`:
  - `PLAN_KEYS: ["essentiel", "plus", "complet"]`
  - `PLANS: { essentiel: { label: "Essentiel", price: 150, oldPrice: null }, plus: { label: "Plus", price: 249, oldPrice: 450 }, complet: { label: "Complet", price: 299, oldPrice: 600 } }`
  - `planKey(value: unknown): "essentiel" | "plus" | "complet"` — an unknown value gives `"complet"`
  - `priceText(key): string` → `"249 DT"`; `oldPriceText(key): string | null` → `"450 DT"` or `null`; `amountMinor(key): number` → `249000` (a dinar has three decimals)
- Produces `AcadexOrder` (replaces today's exports; `normalizePhone` is removed):
  - `RC_PATTERN: RegExp` = `/^ACX-R-[0-9A-Z]{5}-[0-9A-Z]{5}-[0-9A-Z]{5}-[0-9A-Z]{3}$/`
  - `planFromHash(hash: string): "essentiel" | "plus" | "complet" | null`
  - `requestCodeFrom(search: string): string` — `""` when absent or malformed
  - `sourceFrom(search: string): "app" | "site"`
  - `phoneFromInput(text: string): string | null`
  - `buildOrderPayload({ pack, contactName, phone, amountMinor, amountText, lang, website, requestCode, source }): object | null`
  - `confirmationFor(source: "app" | "site"): { download: boolean, noteKey: "od_done_app" | "od_done_site" }`

- [ ] **Step 1: Write the failing tests**

`tests/plans.test.js`:

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../assets/plans.js");

test("the three plans, in dinars, with the two old prices", () => {
  assert.deepEqual(P.PLAN_KEYS, ["essentiel", "plus", "complet"]);
  assert.deepEqual(P.PLAN_KEYS.map(P.priceText), ["150 DT", "249 DT", "299 DT"]);
  assert.deepEqual(P.PLAN_KEYS.map(P.oldPriceText), [null, "450 DT", "600 DT"]);
  assert.deepEqual(P.PLAN_KEYS.map(P.amountMinor), [150000, 249000, 299000]);
  assert.deepEqual(P.PLAN_KEYS.map((k) => P.PLANS[k].label), ["Essentiel", "Plus", "Complet"]);
});

test("an unknown plan is Complet", () => {
  for (const value of [undefined, null, "", "gold", "PLUS", 3]) assert.equal(P.planKey(value), "complet");
  assert.equal(P.planKey("plus"), "plus");
});
```

`tests/order.test.js` (replaces the file):

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../assets/order.js");
const RC = "ACX-R-7K2MQ-0P9TZ-4HX1B-C3D";

test("the hash names the plan; a bare #order is Complet; anything else opens nothing", () => {
  assert.equal(O.planFromHash("#order-essentiel"), "essentiel");
  assert.equal(O.planFromHash("#order-plus"), "plus");
  assert.equal(O.planFromHash("#order-complet"), "complet");
  assert.equal(O.planFromHash("#order"), "complet");
  for (const hash of ["", "#plans", "#order-gold", "#order-plus-x", "order-plus", "#ORDER-PLUS"]) assert.equal(O.planFromHash(hash), null);
});

test("the request code is read from the address, in canonical form", () => {
  assert.equal(O.requestCodeFrom(`?rc=${RC}&from=app`), RC);
  assert.equal(O.requestCodeFrom(`?from=app&rc=${encodeURIComponent(RC)}`), RC);
  assert.equal(O.requestCodeFrom(`?rc=${RC.toLowerCase()}`), RC);
  assert.equal(O.requestCodeFrom(`?rc=%20${RC}%20`), RC);
  assert.equal(O.requestCodeFrom(`?rc=${RC}&rc=ACX-R-AAAAA-AAAAA-AAAAA-AAA`), RC, "the first one counts");
});

test("a damaged request code is dropped, never an error", () => {
  for (const search of ["", "?from=app", "?rc=", "?rc=ACX-R-7K2MQ", `?rc=${RC}X`, "?rc=ACX-A-7K2MQ-0P9TZ-4HX1B-C3D",
    "?rc=%3Cscript%3Ealert(1)%3C/script%3E", `?rc=${"A".repeat(2000)}`, "?rc=%E0%A4%A", "rc"]) {
    assert.equal(O.requestCodeFrom(search), "", search.slice(0, 40));
  }
});

test("only from=app is the app", () => {
  assert.equal(O.sourceFrom("?rc=x&from=app"), "app");
  for (const search of ["", "?from=", "?from=App", "?from=application", "?utm_source=app"]) assert.equal(O.sourceFrom(search), "site");
});

test("a Tunisian number in any usual form becomes +216 and eight digits", () => {
  for (const typed of ["55518492", "55 518 492", "55.518.492", "21655518492", "+216 55 518 492", "0021655518492"]) {
    assert.equal(O.phoneFromInput(typed), "+21655518492", typed);
  }
});

test("a number typed with another country's prefix is kept as typed", () => {
  assert.equal(O.phoneFromInput("+33 6 12 34 56 78"), "+33612345678");
  assert.equal(O.phoneFromInput("0033612345678"), "+33612345678");
  assert.equal(O.phoneFromInput("+1 (415) 555-0100"), "+14155550100");
});

test("what cannot be a phone number is refused", () => {
  for (const typed of ["", "1234", "+12", "abcdefgh", "0612345678", "5551849", "555184921", "+1234567890123456"]) {
    assert.equal(O.phoneFromInput(typed), null, typed);
  }
});

test("the payload carries the plan, the price in dinars, the request code and the origin", () => {
  const input = { pack: "plus", contactName: "  École Les Jasmins ", phone: "+21655518492", amountMinor: 249000, amountText: "249 DT",
    lang: "fr", website: "", requestCode: RC, source: "app" };
  assert.deepEqual(O.buildOrderPayload(input), {
    pack: "plus", billing: "once", school_name: "École Les Jasmins", contact_name: "École Les Jasmins", phone: "+21655518492",
    country: "TN", currency: "TND", amount_minor: 249000, amount_text: "249 DT", lang: "fr", website: "", request_code: RC, source: "app",
  });
  assert.equal(O.buildOrderPayload({ ...input, requestCode: "", source: "site" }).request_code, "");
  assert.equal(O.buildOrderPayload({ ...input, requestCode: "nope" }).request_code, "", "a malformed code is dropped, the order stays");
  assert.equal(O.buildOrderPayload({ ...input, source: "elsewhere" }).source, "site");
  for (const bad of [{ pack: "gold" }, { contactName: "A" }, { phone: "55518492" }, { amountMinor: 249.5 }, { amountMinor: -1 }]) {
    assert.equal(O.buildOrderPayload({ ...input, ...bad }), null);
  }
  assert.equal(O.buildOrderPayload(), null);
});

test("the confirmation depends on where the visitor came from", () => {
  assert.deepEqual(O.confirmationFor("site"), { download: true, noteKey: "od_done_site" });
  assert.deepEqual(O.confirmationFor("app"), { download: false, noteKey: "od_done_app" });
  assert.deepEqual(O.confirmationFor("anything"), { download: true, noteKey: "od_done_site" });
});
```

- [ ] **Step 2: Run them** — `node --test tests/plans.test.js tests/order.test.js` → FAIL (`Cannot find module '../assets/plans.js'`, `O.planFromHash is not a function`).

- [ ] **Step 3: Implement `assets/plans.js` and the new `assets/order.js`**

Both keep the UMD wrapper of today's `order.js` and run in a browser without `URLSearchParams` polyfill worries: use `URLSearchParams` inside a `try` (a malformed escape such as `%E0%A4%A` must give `""`, not throw). `requestCodeFrom`: first `rc`, trimmed, spaces removed, upper-cased, kept only when it matches `RC_PATTERN`. `phoneFromInput`: a leading `+` or `00` means the number is international as typed (8 to 15 digits); otherwise 8 digits, or 11 digits starting with `216`, are Tunisian; everything else is `null`. `order.js` does not require `plans.js`: the caller passes the amounts.

- [ ] **Step 4: Run them** — same command → PASS. Then `node --test` → all pass. The old `assets/site.js` still names `normalizePhone` and the old payload: leave it, no test runs it and Task 5 rewrites it. If a test of `tests/landing.test.js` fails because of the new `order.js`, name it in the report and do not edit that file (Task 4 replaces it).

- [ ] **Step 5: Commit** — `git add assets/plans.js assets/order.js tests/plans.test.js tests/order.test.js` → `feat(order): the plans in dinars, and the order read from the app's link`

---

### Task 2: The order route keeps the request code

**Files:**
- Modify: `api/order-notion.js`, `tests/order-api.test.js`

**Interfaces:**
- Consumes: the body Task 1 builds (`request_code`, `source` added to today's fields).
- Produces: nothing new for the page — the answer stays `201 { ok, reference }`.

- [ ] **Step 1: Write the failing tests** — in `tests/order-api.test.js`, give `fakeNotion` an option `properties` (default: today's three columns) and add:

```js
const RC = "ACX-R-7K2MQ-0P9TZ-4HX1B-C3D";
const saved = (notion) => JSON.parse(notion.calls.find((entry) => entry.url.endsWith("/v1/pages")).body);
const pageText = (body) => body.children[0].callout.rich_text[0].text.content;

test("an order from the app stores the request code in the table's own column, and in the page's text", async () => {
  const properties = { Nom: { type: "title" }, Téléphone: { type: "phone_number" }, Pack: { type: "select" }, "Code de demande": { type: "rich_text" } };
  await withNotion({ properties }, async (notion) => {
    const answer = await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.31" });
    assert.equal(answer.status, 201);
    const body = saved(notion);
    assert.deepEqual(body.properties["Code de demande"], { rich_text: [{ text: { content: RC } }] });
    assert.ok(pageText(body).includes(`• Code de demande : ${RC}`));
    assert.ok(pageText(body).includes("• Origine : application"));
  });
});

test("a table with no column for it still receives the request code, in the page's text", async () => {
  await withNotion({}, async (notion) => {
    await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.32" });
    const body = saved(notion);
    assert.equal(Object.keys(body.properties).some((name) => /code|demande|request/i.test(name)), false);
    assert.ok(pageText(body).includes(`• Code de demande : ${RC}`));
  });
});

test("the column of the activation code never receives the request code", async () => {
  const properties = { Nom: { type: "title" }, Téléphone: { type: "phone_number" }, Pack: { type: "select" }, "Code d'activation": { type: "rich_text" }, "Référence": { type: "rich_text" } };
  await withNotion({ properties }, async (notion) => {
    await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.33" });
    const body = saved(notion);
    assert.equal(body.properties["Code d'activation"], undefined);
    assert.match(body.properties["Référence"].rich_text[0].text.content, /^ACX-O-/);
    assert.ok(pageText(body).includes(RC));
  });
});

test("a damaged request code is dropped and the order is still saved", async () => {
  await withNotion({}, async (notion) => {
    for (const [i, code] of ["<script>alert(1)</script>", "A".repeat(2000), "ACX-A-7K2MQ-0P9TZ-4HX1B-C3D", 42, { a: 1 }].entries()) {
      const answer = await call(order({ request_code: code, source: "app" }), { ip: `203.0.113.${40 + i}` });
      assert.equal(answer.status, 201);
    }
    for (const entry of notion.calls.filter((c) => c.url.endsWith("/v1/pages"))) {
      assert.equal(/Code de demande|script|AAAAAAAA/.test(entry.body), false);
    }
  });
});

test("an order from the site says so and carries no code line", async () => {
  await withNotion({}, async (notion) => {
    await call(order(), { ip: "203.0.113.50" });
    await call(order({ source: "<b>" }), { ip: "203.0.113.51" });
    for (const entry of notion.calls.filter((c) => c.url.endsWith("/v1/pages"))) {
      const text = pageText(JSON.parse(entry.body));
      assert.ok(text.includes("• Origine : site"));
      assert.equal(text.includes("Code de demande"), false);
    }
  });
});

test("the route and the page check the request code with the same pattern", () => {
  assert.equal(handler.RC_PATTERN.source, require("../assets/order.js").RC_PATTERN.source);
});
```

- [ ] **Step 2: Run** — `node --test tests/order-api.test.js` → the six new tests FAIL, the seven existing ones pass.

- [ ] **Step 3: Implement in `api/order-notion.js`**

`handler.RC_PATTERN` is the route's own copy of the pattern (the function must not depend on a file of `assets/`). `request_code`: a string, trimmed and upper-cased, kept only when it matches; `source`: `"app"` only when the body says exactly `"app"`. In `buildProperties`, the request-code column is the first column whose lower-cased name contains `demande` or `request`, or else contains `code` — and in both cases contains neither `activ` nor `ref`/`réf`; it is tested before the other columns of the chain and written as `rich_text`. The callout gains `• Code de demande : <code>` (only when there is one) and `• Origine : application` or `• Origine : site`.

- [ ] **Step 4: Run** — `node --test tests/order-api.test.js` → 13 pass.

- [ ] **Step 5: Commit** — `git add api/order-notion.js tests/order-api.test.js` → `feat(order): the request code and the origin reach Notion`

---

### Task 3: The words, in three languages

**Files:**
- Modify: `src/i18n/fr.json`, `src/i18n/ar.json`, `src/i18n/en.json` (new keys are **added**; a key of the table below whose name already exists is rewritten in place; every other old key stays until Task 4, so the old page still builds)
- Create: `tests/words.test.js`

**Interfaces:**
- Produces these keys, in the three files (Task 4's template and Task 5's script use these names):

| Family | Keys |
| --- | --- |
| Head | `meta_title`, `meta_desc`, `og_title`, `og_desc`, `og_kicker`, `og_chip1`, `og_chip2`, `og_chip3`, `ld_app_desc` |
| Header | `nav_who`, `nav_value`, `nav_how`, `nav_plans`, `nav_faq`, `nav_cta` |
| Hero | `hero_title`, `hero_sub`, `hero_lead`, `hero_dl`, `hero_plans`, `hero_note`, `hero_after`, `hero_shot_alt` |
| Target | `who_title`, `who_kind1`…`who_kind4`, `who_people_title`, `who_people` |
| Story | `problem_title`, `value_title`, `value_plan`, `result_title`, `result_before`, `result_after`, and for N = 1…5: `sN_name`, `sN_problem`, `sN_value`, `sN_result`, `sN_shot_alt` |
| Video | `demo_title`, `demo_alt` |
| Steps | `how_title`, `how_motto`, and for N = 1…6: `stepN_title`, `stepN_line` |
| Plans | `plans_title`, `plans_once`, `plans_note`, `plan_choose_essentiel`, `plan_choose_plus`, `plan_choose_complet`, `ribbon_complet`, `cmp_summary`, `cmp_col_feature`, and for P = 1…3: `pP_tag`, `pP_f1`…`pP_f5` (rewritten in place: these names exist) and the comparison rows `cmp_r1`…`cmp_rK` |
| Questions | `faq_title`, and for N = 1…7: `faqN_q`, `faqN_a` |
| Last call | `get_title`, `get_text`, `contact_title`, `contact_wa`, `contact_phone`, `contact_email`, `wa_msg`, `footer_note` |
| Order form | `od_title`, `od_once`, `od_name`, `od_phone`, `od_phone_ph`, `od_rc`, `od_submit`, `od_sending`, `od_foot`, `od_err_name`, `od_err_phone`, `od_err_rate`, `od_done_title`, `od_done_ref`, `od_copy`, `od_copied`, `od_done_site`, `od_done_app`, `od_dl`, `od_close`, `od_fb_title`, `od_fb_sub`, `od_fb_retry` |
| Phone bar | `bar_dl`, `bar_plans` |
| Kept as they are | `nf_title`, `nf_text`, `nf_home`, and the `aria_*` keys the new page still needs |

- Texts with a variable: `od_once` = « {price}, une seule fois », `od_rc` = « Poste reconnu : {code} ».

- [ ] **Step 1: Write the failing test** — `tests/words.test.js`:

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LANGS = ["ar", "fr", "en"];
const dict = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "i18n", `${l}.json`), "utf8"))]));
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const STORY = range(5).flatMap((n) => ["name", "problem", "value", "result", "shot_alt"].map((part) => `s${n}_${part}`));
const STEPS = range(6).flatMap((n) => [`step${n}_title`, `step${n}_line`]);
const FAQ = range(7).flatMap((n) => [`faq${n}_q`, `faq${n}_a`]);
const BUTTONS = ["nav_cta", "hero_dl", "hero_plans", "plan_choose_essentiel", "plan_choose_plus", "plan_choose_complet", "od_submit", "od_dl", "bar_dl", "bar_plans"];
const NEW = [...STORY, ...STEPS, ...FAQ, ...BUTTONS, "hero_title", "hero_sub", "hero_lead", "hero_note", "hero_after", "who_title", "who_kind1", "who_kind2",
  "who_kind3", "who_kind4", "who_people", "problem_title", "value_title", "value_plan", "result_title", "result_before", "result_after", "how_title", "how_motto",
  "plans_title", "plans_once", "plans_note", "cmp_summary", "faq_title", "get_title", "od_title", "od_once", "od_rc", "od_foot", "od_done_title", "od_done_site", "od_done_app"];

test("the three languages hold the same keys, none empty", () => {
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(dict[lang]).sort(), Object.keys(dict.fr).sort(), lang);
    for (const key of NEW) assert.ok(typeof dict[lang][key] === "string" && dict[lang][key].trim(), `${lang}.${key}`);
  }
});

test("the French the design fixes is used word for word", () => {
  const fr = dict.fr;
  assert.equal(fr.hero_title, "Toute votre école sur votre PC.");
  assert.equal(fr.hero_sub, "Essayez tout pendant 3 jours, gardez-le à vie.");
  assert.equal(fr.hero_dl, "Télécharger — 3 jours gratuits");
  assert.equal(fr.hero_plans, "Voir les plans");
  assert.equal(fr.hero_note, "Sans carte · sans code · sans inscription · Windows 10 / 11");
  assert.equal(fr.hero_after, "Ensuite : un seul paiement, licence à vie.");
  assert.equal(fr.nav_cta, "Essayer 3 jours gratuits");
  assert.equal(fr.how_motto, "Un seul paiement. Une licence à vie.");
  assert.deepEqual(range(6).map((n) => fr[`step${n}_title`]),
    ["Installez", "Utilisez 3 jours", "Choisissez votre plan", "Nous vous appelons", "Vous réglez une fois", "Vous recevez votre code"]);
  assert.equal(fr.step5_line, "Un seul paiement. Pas d'abonnement, pas de renouvellement.");
  assert.equal(fr.step6_line, "Collez-le dans Acadex : il est à vous, à vie. Tout ce que vous avez saisi reste en place.");
  assert.equal(fr.s1_result, "Vous savez chaque jour qui a payé et ce qui reste à encaisser.");
  assert.equal(fr.s5_problem, "Un PC en panne, et l'année est perdue.");
  assert.equal(fr.od_submit, "Envoyer ma demande");
  assert.equal(fr.od_foot, "Rien n'est payé maintenant. Nous vous appelons d'abord.");
  assert.equal(fr.od_once, "{price}, une seule fois");
  assert.equal(fr.od_rc, "Poste reconnu : {code}");
  assert.equal(fr.od_done_title, "Demande reçue");
  assert.equal(fr.od_done_app, "Gardez Acadex ouvert : vous collerez votre code sous « J'ai mon code ».");
  assert.deepEqual(range(7).map((n) => fr[`faq${n}_q`]), ["Y a-t-il un essai ?", "Que se passe-t-il après les 3 jours ?", "Mes données sont-elles conservées ?",
    "Comment se passe le paiement ?", "Y a-t-il un abonnement ?", "Puis-je l'utiliser sur plusieurs PC ?", "Faut-il Internet ?"]);
});

test("the app's own label is quoted as the app shows it, in every language", () => {
  for (const lang of LANGS) assert.ok(dict[lang].od_done_app.includes("J'ai mon code"), lang);
});

test("no button sells, and the two old sentences are gone from the new words", () => {
  const selling = { fr: /command|achet/i, en: /\b(buy|purchase|order)\b/i, ar: /اشتر|شراء|اطلب الآن/ };
  for (const lang of LANGS) {
    for (const key of BUTTONS) assert.equal(selling[lang].test(dict[lang][key]), false, `${lang}.${key}`);
    for (const key of NEW) assert.equal(/pas de période d'essai|code d'activation est nécessaire|no trial period|لا توجد فترة تجريبية/i.test(dict[lang][key]), false, `${lang}.${key}`);
  }
});

test("the results promise no figure, and no emoji stands in for an icon", () => {
  for (const lang of LANGS) {
    for (const n of range(5)) assert.equal(/[0-9٠-٩%]/.test(dict[lang][`s${n}_result`]), false, `${lang}.s${n}_result`);
    for (const [key, value] of Object.entries(dict[lang])) if (NEW.includes(key) || /^(p\d_|ribbon_|cmp_)/.test(key)) assert.equal(/\p{Extended_Pictographic}/u.test(value), false, `${lang}.${key}`);
  }
});

test("Arabic keeps Latin digits and « DT »; French and English hold no Arabic", () => {
  for (const key of NEW) {
    assert.equal(/[٠-٩]|د\.ت/.test(dict.ar[key]), false, `ar.${key}`);
    assert.equal(/[؀-ۿ]/.test(dict.fr[key]) || /[؀-ۿ]/.test(dict.en[key]), false, key);
  }
  for (const key of [...STORY, ...STEPS, ...FAQ]) assert.ok(/[؀-ۿ]/.test(dict.ar[key]), `ar.${key} is not in Arabic`);
});

test("the licence for life is said in the hero, the steps, the plans and the form", () => {
  const life = { fr: /à vie|une seule fois/i, en: /for life|lifetime|only once|one payment/i, ar: /مدى الحياة|مرة واحدة/ };
  for (const lang of LANGS) for (const key of ["hero_after", "how_motto", "plans_once", "od_once"]) assert.ok(life[lang].test(dict[lang][key]), `${lang}.${key}`);
});
```

- [ ] **Step 2: Run** — `node --test tests/words.test.js` → FAIL (missing keys).

- [ ] **Step 3: Write the words**

French first: the fifteen story cells, the twelve step strings and the form lines are the spec's §5 and §6, word for word; `sN_name` are the row names of the spec's table. The rest follows spec §9 (« essayer », « garder », « choisir », « à vie », « une seule fois ») and these facts for the seven answers: three days with everything open; after them the app is read-only, the data stays readable and can be backed up; nothing typed during the trial is lost when the code is entered; the payment is agreed by phone, made once (in Tunisia: cash or D17, as today's `p_pay` says); no subscription, no renewal; one licence is for one PC; no Internet is needed, cloud backup opens with the Plus plan. `who_kind1…4` are « École privée », « Centre de formation », « Centre de soutien », « Centre de langues ». `plan_choose_*` are « Choisir Essentiel », « Choisir Plus », « Choisir Complet ». `pP_fK` and the `cmp_r*` rows are rewritten from the app's `PLAN_META` / `planIncludes` (see Global Constraints): drop any line the app does not list. Then Arabic and English say the same, sentence for sentence; in Arabic « Acadex », « DT », « Excel », « Windows » and « J'ai mon code » stay in Latin letters and « à vie » is « مدى الحياة ».

- [ ] **Step 4: Run** — `node --test tests/words.test.js` → PASS; `node scripts/build.mjs --check` → still up to date (no published text changed) — if a rewritten `pP_*` key changed a published page, run `node scripts/build.mjs` and commit the pages too.

- [ ] **Step 5: Commit** — `git add src/i18n tests/words.test.js` (+ the published pages if rebuilt) → `feat(words): the trial, the story and the six steps, in three languages`

---

### Task 4: The page and its build

**Files:**
- Rewrite: `src/page.html`
- Modify: `scripts/build.mjs`, `scripts/preview.mjs`, `src/i18n/*.json` (remove every key nothing uses any more), `site.config.json` (remove `pricingCountry`)
- Delete: the files of the File map's last row, and the 14 published content pages (the build's own orphan sweep removes them)
- Create: `tests/page.test.js`, `tests/site.test.js` (they replace `tests/landing.test.js`)

**Interfaces:**
- Consumes: `AcadexPlans` (Task 1) for every price the build writes; the keys of Task 3.
- Produces — the hooks Tasks 5, 6 and 7 rely on:
  - `<html lang dir>` with no `class="dark"` and no `data-country`; scripts, all `defer` and fingerprinted, in this order: `assets/analytics.js`, `assets/plans.js`, `assets/order.js`, `assets/site.js`.
  - `<section id>` in the order of Global Constraints. In `#problem`, `#features` and `#result`, five items carrying `data-subject="payments|payroll|timetable|attendance|data"` in that order; the `#features` item of `data` also has `id="data"`. Screenshots: `receipt`, `payroll`, `timetable`, `attendance`, `backup` (`/assets/shots/<name>.webp`, with `width`, `height`, `loading="lazy"`, `alt` from `sN_shot_alt`); the hero shows `/assets/hero.webp`.
  - `#features` ends with the demo: one `<video controls preload="none" poster="/assets/demo-poster.webp">`.
  - `#how`: `<ol class="steps">` with six `<li data-step="1…6">`, then the motto.
  - `#plans`: three `<article data-plan="…">`; price in `<span data-price="plus">`, old price in `<del data-old-price="plus">` (absent for Essentiel); one `<a class="btn" href="#order-plus" data-order-plan="plus">` per card whose text is `plan_choose_plus`; under the cards `<details class="compare">` (closed) with the comparison table.
  - `#faq`: seven `<details>`; `#get` and `#contact` as in the spec; `<nav class="bottom-bar">` with a `/download` link and a `#plans` link.
  - Every download link is `<a href="/download" data-download>`; the version label is `[data-version]`. Every link that looks like a button carries the class `btn`; the first one inside `#top` is the download.
  - `<dialog id="order-dialog">`: `<form id="order-form" novalidate>` with three radios `name="pack"` (`essentiel`, `plus`, `complet`; Complet checked), `#od-price`, `#od-name` (`name="contact_name"`), `#od-phone` (`name="phone"`, `type="tel"`), the trap field `name="website"`, `<p id="od-rc" hidden>`, `#od-error` (`role="alert"`), `#od-submit` with `#od-submit-label`, and the `od_foot` line. Three panels `data-od-step="form|done|fallback"`. In `done`: `#od-ref`, `#od-copy`, `<ol class="steps">` with `<li data-step="4|5|6">` (the titles of steps 4 to 6), `<p id="od-done-note">`, `<a id="od-done-dl" href="/download" data-download>`. In `fallback`: `#od-fb-retry` and the WhatsApp, phone and e-mail links. Close buttons carry `data-od-close`.
  - The build's hooks are unchanged (`data-i18n`, `data-i18n-aria`, `data-i18n-alt`, `data-i18n-ph`, `data-wa-msg`, `data-lang`, `{{HOME}}`); `data-price` / `data-old-price` are filled from `AcadexPlans`; `{p1}`, `{p2}`, `{p3}`, `{diff}` stay available inside texts.
  - `outputs()` returns exactly: `ar/index.html`, `fr/index.html`, `en/index.html`, `index.html`, `404.html`, `sitemap.xml`, `robots.txt` (Task 7 adds the stubs).

- [ ] **Step 1: Write the failing tests**

`tests/site.test.js` — port from `tests/landing.test.js`, unchanged in intent, the tests named: published files up to date · each language has its page · texts in the raw HTML · title and description per language · canonical and hreflang · French is the default · language links · every runtime text embedded · every hook names a text that exists · `/download` · fonts and fingerprints · security headers · one language per page · share tags · 404 page · the three measurement tests · verification tags. Change only what the new site changes:

```js
test("the sitemap lists the three pages and nothing else", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, LANGS.map((lang) => `${config.origin}/${lang}/`));
});

test("the pages load one stylesheet and four scripts in order, nothing inline", () => {
  for (const lang of LANGS) {
    const sources = [...page[lang].matchAll(/<script src="\/(assets\/[a-z.]+)\?v=[0-9a-f]+" defer[^>]*><\/script>/g)].map((m) => m[1]);
    assert.deepEqual(sources, ["assets/analytics.js", "assets/plans.js", "assets/order.js", "assets/site.js"]);
    const inline = [...page[lang].matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]).filter((attrs) => !/\ssrc=/.test(attrs));
    for (const attrs of inline) assert.ok(/type="application\/(ld\+)?json"/.test(attrs));
    assert.equal(/\son[a-z]+="/.test(page[lang]), false, "no inline event handler");
  }
});

test("structured data: three offers in dinars, and the questions exactly as shown", () => {
  for (const lang of LANGS) {
    const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(page[lang])[1]);
    const graph = data["@graph"] || [data];
    const offers = graph.flatMap((node) => node.offers || []);
    assert.deepEqual(offers.map((o) => [o.price, o.priceCurrency]), [["150", "TND"], ["249", "TND"], ["299", "TND"]]);
    const faq = graph.find((node) => node["@type"] === "FAQPage").mainEntity;
    assert.deepEqual(faq.map((q) => q.name), [1, 2, 3, 4, 5, 6, 7].map((n) => dict[lang][`faq${n}_q`]));
    assert.equal(JSON.stringify(data).includes("aggregateRating"), false);
  }
});

test("no file of the old site is rendered or left behind", async () => {
  const { outputs } = await import(pathToFileURL(path.join(root, "scripts", "build.mjs")).href);
  assert.deepEqual(Object.keys(outputs()).sort(), ["404.html", "ar/index.html", "en/index.html", "fr/index.html", "index.html", "robots.txt", "sitemap.xml"]);
  for (const gone of ["scripts/content.mjs", "src/pages", "assets/localization.js", "assets/countries.js", "assets/rates.js", "api/geo.js"]) {
    assert.equal(fs.existsSync(path.join(root, gone)), false, gone);
  }
});
```

`tests/page.test.js` — same helpers (`read`, `page`, `dict`, `LANGS`), plus `const slice = (html, id) => new RegExp(`<section[^>]*\\sid="${id}"[\\s\\S]*?</section>`).exec(html)[0]`:

```js
const SUBJECTS = ["payments", "payroll", "timetable", "attendance", "data"];
const subjects = (html) => [...html.matchAll(/data-subject="([a-z]+)"/g)].map((m) => m[1]);

test("the sections come in the order of the story", () => {
  for (const lang of LANGS) {
    assert.deepEqual([...page[lang].matchAll(/<section[^>]*\sid="([a-z]+)"/g)].map((m) => m[1]),
      ["top", "who", "problem", "features", "result", "how", "plans", "faq", "get", "contact"]);
  }
});

test("the same five subjects, in the same order, in the problem, the value and the result", () => {
  for (const lang of LANGS) {
    for (const [id, part] of [["problem", "problem"], ["features", "value"], ["result", "result"]]) {
      const html = slice(page[lang], id);
      assert.deepEqual(subjects(html), SUBJECTS, `${lang} #${id}`);
      SUBJECTS.forEach((_, i) => assert.ok(html.includes(dict[lang][`s${i + 1}_${part}`]), `${lang} #${id} subject ${i + 1}`));
    }
    assert.ok(/<[a-z]+[^>]*\sid="data"[^>]*data-subject="data"|data-subject="data"[^>]*\sid="data"/.test(slice(page[lang], "features")));
    assert.equal(/[0-9]+\s?%|\d+\s?(heures|hours|ساعات)/.test(slice(page[lang], "result")), false);
  }
});

test("the six steps, numbered and in order, end on the licence for life", () => {
  for (const lang of LANGS) {
    const how = slice(page[lang], "how");
    assert.deepEqual([...how.matchAll(/<li[^>]*data-step="(\d)"/g)].map((m) => m[1]), ["1", "2", "3", "4", "5", "6"]);
    const at = [1, 2, 3, 4, 5, 6].map((n) => how.indexOf(dict[lang][`step${n}_title`]));
    assert.ok(at.every((pos, i) => pos > 0 && (i === 0 || pos > at[i - 1])));
    assert.ok(how.includes(dict[lang].how_motto));
  }
});

test("each plan shows its price in dinars and a button that names it and opens its form", () => {
  for (const lang of LANGS) {
    const plans = slice(page[lang], "plans");
    for (const [plan, price, old] of [["essentiel", "150 DT", null], ["plus", "249 DT", "450 DT"], ["complet", "299 DT", "600 DT"]]) {
      const card = new RegExp(`<article[^>]*data-plan="${plan}"[\\s\\S]*?</article>`).exec(plans)[0];
      assert.ok(new RegExp(`data-price="${plan}"[^>]*>${price}<`).test(card));
      if (old) assert.ok(new RegExp(`<del[^>]*data-old-price="${plan}"[^>]*>${old}<`).test(card)); else assert.equal(/<del/.test(card), false);
      const button = new RegExp(`<a[^>]*href="#order-${plan}"[^>]*data-order-plan="${plan}"[^>]*>([\\s\\S]*?)</a>`).exec(card);
      assert.ok(button && button[1].includes(dict[lang][`plan_choose_${plan}`]), `${lang} ${plan}`);
    }
    assert.ok(/<details class="compare">/.test(plans) && !/<details class="compare"[^>]*\sopen/.test(plans));
    assert.equal(/د\.ت|€|\$|EUR|USD|[٠-٩]/.test(page[lang].replace(/<script[\s\S]*?<\/script>/g, "")), false, "dinars only, Latin digits");
  }
});

test("the first button of the page starts the trial", () => {
  for (const lang of LANGS) {
    const first = /<a[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>/.exec(slice(page[lang], "top"))[0];
    assert.ok(first.includes('href="/download"'));
    assert.ok(slice(page[lang], "top").includes(dict[lang].hero_dl));
  }
});

test("the licence for life is read in the hero, the steps, the plans and the order form", () => {
  for (const lang of LANGS) {
    assert.ok(slice(page[lang], "top").includes(dict[lang].hero_after));
    assert.ok(slice(page[lang], "how").includes(dict[lang].how_motto));
    assert.ok(slice(page[lang], "plans").includes(dict[lang].plans_once));
    const dialog = /<dialog[^>]*id="order-dialog"[\s\S]*?<\/dialog>/.exec(page[lang])[0];
    assert.ok(dialog.includes('id="od-price"') && dialog.includes(dict[lang].od_foot));
  }
});

test("the order form asks a plan, a name and a phone, and says nothing is paid now", () => {
  for (const lang of LANGS) {
    const dialog = /<dialog[^>]*id="order-dialog"[\s\S]*?<\/dialog>/.exec(page[lang])[0];
    assert.deepEqual([...dialog.matchAll(/<input[^>]*type="radio"[^>]*name="pack"[^>]*value="([a-z]+)"/g)].map((m) => m[1]), ["essentiel", "plus", "complet"]);
    for (const hook of ['id="od-name"', 'name="contact_name"', 'id="od-phone"', 'type="tel"', 'name="website"', 'id="od-error"', 'id="od-ref"', 'id="od-done-note"', 'id="od-done-dl"', 'id="od-fb-retry"']) assert.ok(dialog.includes(hook), hook);
    assert.ok(/<p[^>]*id="od-rc"[^>]*\shidden/.test(dialog), "the request code line is hidden until there is one");
    assert.ok(dialog.includes(dict[lang].od_submit));
    assert.deepEqual([...dialog.matchAll(/<li[^>]*data-step="(\d)"/g)].map((m) => m[1]), ["4", "5", "6"]);
    assert.deepEqual([...dialog.matchAll(/data-od-step="([a-z]+)"/g)].map((m) => m[1]), ["form", "done", "fallback"]);
  }
});

test("what the design removes is gone", () => {
  for (const lang of LANGS) {
    assert.equal(/pas de période d'essai|code d'activation est nécessaire|no trial period|لا توجد فترة تجريبية/i.test(page[lang]), false);
    for (const gone of ["country-dialog", "trust-strip", "about-sec", "data-country", "cinema", 'class="dark"']) assert.equal(page[lang].includes(gone), false, gone);
    const videos = [...page[lang].matchAll(/<video\b[^>]*>/g)].map((m) => m[0]);
    assert.equal(videos.length, 1);
    assert.ok(/\scontrols\b/.test(videos[0]) && /preload="none"/.test(videos[0]) && !/\sautoplay\b/.test(videos[0]) && /poster="\/assets\/demo-poster\.webp/.test(videos[0]));
  }
});

test("every word of the dictionaries is used, and every screenshot is described", async () => {
  const sources = read("src/page.html") + read("assets/site.js") + read("scripts/build.mjs") + read("scripts/og.mjs");
  for (const key of Object.keys(dict.fr)) assert.ok(sources.includes(key), `unused text: ${key}`);
  for (const lang of LANGS) for (const [img] of page[lang].matchAll(/<img\b[^>]*>/g)) assert.ok(/\salt="/.test(img) && /\swidth="\d+"/.test(img) && /\sheight="\d+"/.test(img), img);
});
```

Keep, from `landing.test.js`, « the page outline: one h1, no skipped heading level, landmarks present » in this file.

- [ ] **Step 2: Run** — `node --test tests/page.test.js tests/site.test.js` → FAIL (old page).

- [ ] **Step 3: Rewrite `src/page.html`** to the Interfaces above and the spec's §5 sketch. Class names are yours; Task 6 styles them. No `style=""`, no inline handler. Read the header comment of `assets/analytics.js` first and keep on the new buttons whatever markup it listens to.

- [ ] **Step 4: Adapt `scripts/build.mjs`**: prices from `assets/plans.js` (`priceTable`, `Localization`, `RATES`, the country hooks and `data-page` links go); `content()` and everything that calls it go; `renderPage` writes `<html lang dir>` only; `runtimeKeys` keeps collecting the keys `assets/site.js` asks for; `structuredData` writes the organisation, the software with the three offers (`price` as a string, `priceCurrency: "TND"`) and the seven questions from `faqN_q` / `faqN_a`; `theme-color` becomes `#FFFFFF`. In `scripts/preview.mjs` remove `/api/geo` and the drafts mode; the fake order endpoint stays. Remove from the three dictionaries every key that nothing uses.

- [ ] **Step 5: Delete** the files of the File map's last row; run `node scripts/build.mjs` (it writes the three pages and removes the 14 old ones).

- [ ] **Step 6: Run** — `node --test` → every test passes (the page is unstyled and its script is still the old one: both come next).

- [ ] **Step 7: Commit** — `git add -A src scripts tests assets api fr ar en index.html 404.html sitemap.xml robots.txt site.config.json` → `feat(page): one page per language — target, problem, value, result, six steps, plans`

---

### Task 5: The page's script

**Files:**
- Rewrite: `assets/site.js`
- Create: `tests/script.test.js`

**Interfaces:**
- Consumes: `AcadexPlans`, `AcadexOrder` (Task 1), the hooks of Task 4, the runtime dictionary `#acadex-i18n`.
- Produces: no global.

- [ ] **Step 1: Write the failing test** — `tests/script.test.js`:

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const script = fs.readFileSync(path.join(root, "assets", "site.js"), "utf8");
const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));

test("the script decides nothing itself: it asks the two tested modules", () => {
  for (const call of ["AcadexOrder.planFromHash(", "AcadexOrder.requestCodeFrom(", "AcadexOrder.sourceFrom(", "AcadexOrder.phoneFromInput(",
    "AcadexOrder.buildOrderPayload(", "AcadexOrder.confirmationFor(", "AcadexPlans.priceText(", "AcadexPlans.amountMinor("]) {
    assert.ok(script.includes(call), call);
  }
  assert.equal(/#order|ACX-R|\+216|216/.test(script.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")), false, "no rule of its own about the hash, the code or the phone");
});

test("the form follows the hash after the page is loaded, and closing it clears the hash", () => {
  assert.ok(/addEventListener\("hashchange"/.test(script));
  assert.ok(/history\.replaceState\(/.test(script));
});

test("what comes from the address is written as text, never as markup", () => {
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(script), false);
});

test("the script talks to the order route and the update feed, nothing else, and keeps nothing on the PC", () => {
  const called = [...script.matchAll(/fetch\(\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(called.sort(), ["/api/order-notion", "https://acadex-backup.zglm.workers.dev/updates/latest.yml"]);
  assert.equal(/localStorage|sessionStorage|document\.cookie/.test(script), false);
  const csp = vercel.headers.find((rule) => rule.source === "/(.*)").headers.find((h) => h.key === "Content-Security-Policy").value;
  assert.ok(csp.includes("https://acadex-backup.zglm.workers.dev"));
});

test("motion is switched off for visitors who ask for less of it", () => {
  assert.ok(script.includes("prefers-reduced-motion"));
});
```

- [ ] **Step 2: Run** — `node --test tests/script.test.js` → FAIL.

- [ ] **Step 3: Rewrite `assets/site.js`** (aim under 250 lines). Behaviour:
  - **Open:** a click on `[data-order-plan]` lets the link change the hash; one function, run at load and on `hashchange`, asks `planFromHash(location.hash)` and opens the dialog on that plan (checks the radio, shows the `form` panel, focuses the first empty field). A plain click on the same plan twice still opens it (the hash was cleared at close).
  - **Close** (`[data-od-close]`, Escape, a click on the backdrop; refused while sending): closes the dialog and removes the hash with `history.replaceState(null, "", location.pathname + location.search)`.
  - **Price line:** on open and on every radio change, `#od-price` = `od_once` with `{price}` = `priceText(plan)`.
  - **Request code:** once, `requestCodeFrom(location.search)`; when not empty, `#od-rc` gets `od_rc` with `{code}` through `textContent` and loses `hidden`.
  - **Send:** `phoneFromInput` (a `null` shows `od_err_phone` on the field), a name of at least two characters (`od_err_name`), `buildOrderPayload` with `amountMinor(plan)`, `priceText(plan)`, the page's language, the trap field, the request code and `sourceFrom(location.search)`; `POST /api/order-notion` as today: 12 s limit, one request at a time, `400` with a known `field` shows that field's error, `429` shows `od_err_rate`, anything else shows the `fallback` panel.
  - **Received:** `#od-ref` = the reference; `confirmationFor(source)` fills `#od-done-note` with its `noteKey` and hides `#od-done-dl` when `download` is false. `#od-copy` copies the reference; `#od-fb-retry` returns to the form with what was typed.
  - **Also:** the version label on `[data-version]` from the update feed, as today; a short reveal on scroll with `IntersectionObserver`, not started under `prefers-reduced-motion: reduce`.
  - Without `<dialog>` support (`showModal` missing) the dialog is shown with the `open` attribute, as today.

- [ ] **Step 4: Run** — `node scripts/build.mjs && node --test` → all pass (the build re-embeds the runtime texts the new script asks for).

- [ ] **Step 5: Commit** — `git add assets/site.js tests/script.test.js fr ar en` → `feat(page): the order form follows the app's link — plan, request code, confirmation`

---

### Task 6: The look

**Files:**
- Rewrite: `assets/site.css`
- Create: `scripts/shots.mjs`, `tests/look.test.js`
- Modify: `.gitignore` (add `.shots/`), `scripts/build.mjs` only if the 404 page needs a class renamed

**Interfaces:**
- Consumes: the classes and hooks of `src/page.html` (Task 4) — add or rename classes there freely, then rebuild.
- Produces: `node scripts/shots.mjs [--port 4173]` writes `.shots/<lang>-<width>.png` for `fr`, `ar`, `en` at 360, 768 and 1280 px (full page), driving the local Chrome the way `scripts/og.mjs` does (reuse its `findChrome`: export it from `og.mjs`).

**REQUIRED SUB-SKILL:** use the `frontend-design` skill for this task; the direction is fixed by the spec's §8 and the tokens below.

- [ ] **Step 1: Write the failing test** — `tests/look.test.js`:

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "assets", "site.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

test("light by default: dark text on a light page, the app's blue, large type", () => {
  const tokens = rules.find((r) => r.selector === ":root").body;
  for (const token of ["--bg: #FFFFFF", "--text: #0F172A", "--muted: #475569", "--accent: #2563EB", "--accent-strong: #1D4ED8", "--gold: #B45309"]) assert.ok(tokens.includes(token), token);
  assert.ok(/body\s*\{[^}]*font-size:\s*(18px|1\.125rem)/.test(css));
  assert.equal(/prefers-color-scheme/.test(css), false, "one look: no second theme to keep in step");
});

test("gold belongs to the Complet plan only", () => {
  for (const rule of rules) if (/var\(--gold/.test(rule.body)) assert.ok(/complet/.test(rule.selector), rule.selector);
});

test("Arabic is laid out with logical properties: nothing is pinned to the left or the right", () => {
  for (const rule of rules) {
    const physical = /(^|[;\s])(margin|padding|border)-(left|right)\b|(^|[;\s])(left|right)\s*:|text-align\s*:\s*(left|right)|float\s*:/.exec(rule.body);
    assert.equal(physical, null, `${rule.selector} → ${physical && physical[0]}`);
  }
});

test("motion stops for visitors who ask for less of it, and every font swaps", () => {
  assert.ok(/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css));
  assert.equal(css.split("font-display: swap").length - 1, css.split("@font-face").length - 1);
});

test("every class the pages use has a rule", () => {
  const html = fs.readFileSync(path.join(root, "fr", "index.html"), "utf8") + fs.readFileSync(path.join(root, "404.html"), "utf8");
  const used = new Set([...html.matchAll(/\sclass="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)));
  for (const name of used) assert.ok(new RegExp(`\\.${name.replace(/[-]/g, "\\-")}(?![\\w-])`).test(css), `no rule for .${name}`);
});

test("the stylesheet stays small", () => {
  assert.ok(Buffer.byteLength(css) < 45_000, `${Buffer.byteLength(css)} bytes`);
});
```

- [ ] **Step 2: Run** — `node --test tests/look.test.js` → FAIL.

- [ ] **Step 3: Write `scripts/shots.mjs`**, then rewrite `assets/site.css`. Fixed: the tokens of the test (white page, `#0F172A` text, `#475569` secondary text, `#2563EB` for links, buttons and the step numbers, `#B45309` gold with a pale gold tint on the Complet card only); the three `@font-face` blocks of today; body at 18 px, line length under 70 characters, no paragraph over three lines at 360 px; the six steps as one horizontal numbered line with a connector from 1 000 px up and a vertical timeline below — the same numbered circles for steps 4 to 6 in the order confirmation; the screenshots framed as app windows; the plans as three cards, Complet set apart; the phone bar fixed at the bottom under 760 px, with the page's bottom padding making room for it; a visible focus ring on every link, button and field; logical properties everywhere (`margin-inline`, `padding-inline`, `inset-inline`, `text-align: start`). The reveal on scroll never hides content when the script does not run.

- [ ] **Step 4: Look at it** — `ORDERS=fake node scripts/preview.mjs` in the background, `node scripts/shots.mjs`, read the nine pictures, and correct until: nothing overflows at 360 px, the Arabic page mirrors (the steps run right to left, the numbers stay Latin), every button's text has a contrast of at least 4.5 to 1, the order dialog fits a 360 × 640 screen with its button in view. Stop the preview.

- [ ] **Step 5: Run** — `node scripts/build.mjs && node --test` → all pass.

- [ ] **Step 6: Commit** — `git add assets/site.css scripts/shots.mjs scripts/og.mjs tests/look.test.js .gitignore src/page.html fr ar en 404.html` → `feat(look): a light page, the app's blue, the six steps as its signature`

---

### Task 7: The old addresses, the share images, the manual

**Files:**
- Create: `scripts/redirects.mjs`, `tests/addresses.test.js`
- Modify: `scripts/build.mjs` (the stubs), `vercel.json`, `scripts/og.mjs`, `assets/og-{fr,ar,en}.jpg`, `README.md`

**Interfaces:**
- Produces, in `scripts/redirects.mjs`:
  - `MOVED: { from: string, to: string }[]` — the 14 addresses:

    | from | to |
    | --- | --- |
    | `/fr/tarifs/` | `/fr/#plans` |
    | `/fr/fonctionnalites/emploi-du-temps/`, `/fr/fonctionnalites/paie-professeurs/`, `/fr/fonctionnalites/presences/`, `/fr/fonctionnalites/recus-paiements/` | `/fr/#features` |
    | `/fr/ecoles-privees/`, `/fr/centres-formation-soutien/` | `/fr/#who` |
    | `/ar/الأسعار/` | `/ar/#plans` |
    | `/ar/الميزات/أجور-الأساتذة/`, `/ar/الميزات/أوراق-الحضور/`, `/ar/الميزات/جدول-الحصص/`, `/ar/الميزات/وصولات-الخلاص/` | `/ar/#features` |
    | `/ar/مدارس-خاصة/`, `/ar/مراكز-الدروس-والتكوين/` | `/ar/#who` |

  - `redirectRules(): { source: string, destination: string, permanent: true }[]` — for each address, the path with and without its trailing slash, and for the Arabic ones each of those also percent-encoded (`encodeURI`): 7 × 2 + 7 × 4 = 42 rules.
  - `stubFiles(): Record<string, string>` — for each address, `<from without the leading slash>index.html`: a page with `<meta name="robots" content="noindex">`, a canonical link to the page, `<meta http-equiv="refresh" content="0; url=<to>">` and one plain link — what a host that ignores `vercel.json`, or a spelling the rules miss, still serves.

- [ ] **Step 1: Write the failing test** — `tests/addresses.test.js`:

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const root = path.join(__dirname, "..");
const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
const load = () => import(pathToFileURL(path.join(root, "scripts", "redirects.mjs")).href);

test("the fourteen removed addresses, each sent to its section", async () => {
  const { MOVED } = await load();
  assert.equal(MOVED.length, 14);
  assert.deepEqual([...new Set(MOVED.map((m) => m.to))].sort(), ["/ar/#features", "/ar/#plans", "/ar/#who", "/fr/#features", "/fr/#plans", "/fr/#who"]);
  for (const { from, to } of MOVED) {
    const [file, id] = to.split("#");
    assert.ok(fs.readFileSync(path.join(root, file, "index.html"), "utf8").includes(`id="${id}"`), to);
    assert.equal(from.slice(0, 4), to.slice(0, 4), "a visitor stays in their language");
  }
});

test("each one is a permanent redirect — with or without its last slash, typed or percent-encoded", async () => {
  const { MOVED, redirectRules } = await load();
  const rules = redirectRules();
  assert.equal(rules.length, 42);
  for (const rule of rules) assert.ok(vercel.redirects.some((r) => r.source === rule.source && r.destination === rule.destination && r.permanent === true), rule.source);
  for (const { from, to } of MOVED) {
    for (const source of [from, from.slice(0, -1), encodeURI(from), encodeURI(from).slice(0, -1)]) {
      assert.equal(vercel.redirects.find((r) => r.source === source).destination, to, source);
    }
  }
  assert.equal(vercel.redirects.filter((r) => r.source === "/download").length, 1, "/download is untouched");
  assert.ok(vercel.redirects.every((r) => !r.destination.includes("?")), "a destination without a query: the host keeps the visitor's own (utm_…)");
});

test("each one also has a page that sends the visitor on, for a host or a spelling the rules miss", async () => {
  const { MOVED } = await load();
  for (const { from, to } of MOVED) {
    const html = fs.readFileSync(path.join(root, from, "index.html"), "utf8");
    assert.ok(html.includes(`<meta http-equiv="refresh" content="0; url=${to}">`), from);
    assert.ok(html.includes('<meta name="robots" content="noindex">'));
    assert.ok(html.includes(`href="${to}"`));
    assert.equal(/<script/.test(html), false);
  }
});

test("the sitemap still lists three pages, and every link of the pages leads somewhere", () => {
  assert.equal(fs.readFileSync(path.join(root, "sitemap.xml"), "utf8").split("<loc>").length - 1, 3);
  for (const lang of ["fr", "ar", "en"]) {
    const html = fs.readFileSync(path.join(root, lang, "index.html"), "utf8");
    for (const [, href] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:)/.test(href) || href === "/download") continue;
      const [file, id] = href.split("#");
      if (/^#order(-(essentiel|plus|complet))?$/.test(href)) continue;
      const target = file ? fs.readFileSync(path.join(root, file, "index.html"), "utf8") : html;
      if (id) assert.ok(target.includes(`id="${id}"`), `${lang}: ${href}`);
    }
  }
});
```

Update « no file of the old site is rendered » in `tests/site.test.js`: `outputs()` now also lists the 14 stubs (`Object.keys(stubFiles())`).

- [ ] **Step 2: Run** — `node --test tests/addresses.test.js` → FAIL.

- [ ] **Step 3: Implement** `scripts/redirects.mjs`; in `scripts/build.mjs`, `outputs()` merges `stubFiles()` (the orphan sweep then keeps them); add the 42 rules to `vercel.json` after the `/download` rule and before the `/` rules; `node scripts/build.mjs`.

- [ ] **Step 4: Redraw the share images** — adapt the card of `scripts/og.mjs` to the light look (white ground, `#2563EB`, `og_title`, `og_kicker`, the three chips) and run `node scripts/og.mjs` (needs the local Chrome). Read the three pictures.

- [ ] **Step 5: Update `README.md`**: one page per language; the commands table without the drafts, country and rates lines and with `node scripts/shots.mjs`; a section « The app's link » (`?rc=<request code>&from=app#order-<plan>`, what the form and Notion do with it); a section « Publishing » with the two conditions of the spec's §10. Remove what describes the content pages and the blog.

- [ ] **Step 6: Run** — `node --test` → all pass; `node scripts/build.mjs --check` → up to date.

- [ ] **Step 7: Commit** — `git add -A scripts tests vercel.json README.md assets/og-fr.jpg assets/og-ar.jpg assets/og-en.jpg fr ar` → `feat(addresses): the fourteen old pages lead into the page; share images and manual redone`

---

### Task 8: The walk in a real browser, and the hand-over (the controller)

**Files:** none in the repository, except the one commit on `content-redesign` below.

- [ ] **Step 1: Walk** — `ORDERS=fake node scripts/preview.mjs`, then in a real Chrome (requests to `/api/order-notion` recorded):
  1. `/?rc=ACX-R-7K2MQ-0P9TZ-4HX1B-C3D&from=app#order-plus` → lands on `/fr/` with the form open on Plus, « 249 DT, une seule fois », « Poste reconnu : ACX-R-7K2MQ-0P9TZ-4HX1B-C3D ». Send with `55 518 492` → the request body has `pack: "plus"`, `phone: "+21655518492"`, `request_code`, `source: "app"`; the confirmation shows the reference, steps ④⑤⑥, the « J'ai mon code » sentence and no download button.
  2. `/fr/#order` → Complet. `/fr/?rc=<img src=x>#order-essentiel` → Essentiel, no code line, the order goes with `request_code: ""`, `source: "site"`, and the download button shows.
  3. Each plan button opens its plan; Escape closes and the address loses its hash; the same button opens again; the back button does not reopen a closed form.
  4. A wrong phone shows the phone error on the field; with the preview stopped mid-send the fallback panel shows the contact links and « Réessayer » keeps what was typed.
  5. `/ar/` at 360 px: mirrored, no horizontal scroll, the bottom bar present; `/en/` at 1280 px.
  6. `/fr/tarifs`, `/fr/tarifs/?utm_source=fb`, `/ar/الأسعار/` and its percent-encoded form → the page's `#plans`, the query kept; `/fr/nowhere/` → the 404 page.
  7. The browser console shows no error and no refused-by-policy line on any of the three pages.
- [ ] **Step 2: Final checks** — `node --test` and `node scripts/build.mjs --check`, both clean; `git status` clean.
- [ ] **Step 3: Mark the funnel draft** — `git switch content-redesign`; add as first line of `docs/superpowers/specs/2026-11-30-funnel-rebuild-design.md` and of the untracked `docs/superpowers/plans/2026-11-30-foundation.md`: `> Superseded on 2026-11-30 by docs/superpowers/specs/2026-11-30-one-page-trial-landing-design.md (branch landing/one-page-trial). Nothing in this document is built.`; commit the first one (`docs: the funnel rebuild is superseded by the one page around the free trial`); `git switch landing/one-page-trial`.
- [ ] **Step 4: Hand over to the owner** — the preview command, the nine pictures of `node scripts/shots.mjs`, the eight calls of the spec's §12 to confirm, and what only the owner can check: a real order from the app's link arriving in Notion with its request code (it needs the published site). Nothing is pushed: publishing waits for the app release with the trial on the feed **and** the owner's go.
