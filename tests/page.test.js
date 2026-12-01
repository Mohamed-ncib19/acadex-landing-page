const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const LANGS = ["ar", "fr", "en"];
const dict = Object.fromEntries(LANGS.map((lang) => [lang, JSON.parse(read(`src/i18n/${lang}.json`))]));
const page = Object.fromEntries(LANGS.map((lang) => [lang, read(`${lang}/index.html`)]));
const slice = (html, id) => new RegExp(`<section[^>]*\\sid="${id}"[\\s\\S]*?</section>`).exec(html)[0];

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
    // Every mark of the comparison says in words what it means; Essentiel, Plus, Complet hold 6, 9 and 14 rows.
    const compare = /<details class="compare">[\s\S]*?<\/details>/.exec(plans)[0];
    const rows = [...compare.matchAll(/<tr>\s*<th scope="row">[\s\S]*?<\/tr>/g)].map((m) => [...m[0].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]));
    assert.equal(rows.length, 14);
    for (const cells of rows) for (const cell of cells) assert.ok(cell.includes(dict[lang].cmp_yes) || cell.includes(dict[lang].cmp_no), `${lang}: ${cell}`);
    const yes = (cell) => cell.includes(`>${dict[lang].cmp_yes}<`);
    assert.deepEqual([0, 1, 2].map((col) => rows.filter((cells) => yes(cells[col])).length), [6, 9, 14], lang);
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
    assert.ok(dialog.includes(dict[lang].plans_once), `${lang}: the order form says the licence is for life`);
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
    // Only the form shows when the stylesheet or the script is missing.
    const hidden = [...dialog.matchAll(/<[a-z]+\b[^>]*data-od-step="([a-z]+)"[^>]*>/g)].filter((m) => /\shidden[\s>]/.test(m[0])).map((m) => m[1]);
    assert.deepEqual(hidden, ["done", "fallback"]);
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
  // The order form's texts (od_*) are all embedded for the page script by scripts/build.mjs → runtimeKeys().
  for (const key of Object.keys(dict.fr)) assert.ok(key.startsWith("od_") || sources.includes(key), `unused text: ${key}`);
  for (const lang of LANGS) for (const [img] of page[lang].matchAll(/<img\b[^>]*>/g)) assert.ok(/\salt="/.test(img) && /\swidth="\d+"/.test(img) && /\sheight="\d+"/.test(img), img);
});

test("the page outline: one h1, no skipped heading level, landmarks present", () => {
  for (const lang of LANGS) {
    const body = page[lang].slice(page[lang].indexOf("<body>"));
    const levels = [...body.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(levels.filter((level) => level === 1).length, 1, `${lang}: exactly one h1`);
    assert.equal(levels[0], 1, `${lang}: the first heading is the h1`);
    for (let i = 1; i < levels.length; i += 1) {
      assert.ok(levels[i] - levels[i - 1] <= 1, `${lang}: h${levels[i - 1]} is followed by h${levels[i]}`);
    }
    for (const tag of ["header", "nav", "main", "footer"]) assert.ok(body.includes(`<${tag}`), `${lang}: missing <${tag}>`);
    // Every image says what it is, or says it is decoration.
    for (const [img] of body.matchAll(/<img\b[^>]*>/g)) assert.ok(/\salt="/.test(img), `${lang}: image without alt: ${img}`);
  }
});
