const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LANGS = ["ar", "fr", "en"];
// The dictionaries use no-break spaces (3 days, Windows 10 / 11, French punctuation); the wording is compared without them.
const plain = (text) => text.replace(/[  ]/g, " ");
const dict = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "i18n", `${l}.json`), "utf8"))).map(([k, v]) => [k, plain(v)]))]));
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

test("no-break spaces where French punctuation and the fixed groups need them (read from the raw files)", () => {
  const raw = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "i18n", `${l}.json`), "utf8"))]));
  for (const [key, value] of Object.entries(raw.fr)) {
    const visible = value.replace(/<[^>]*>/g, "").replace(/\bhttps?:\/\/\S+/g, "");
    assert.equal(/ [:;?!»]|« /.test(visible), false, `fr.${key}: a plain space next to « : ; ? ! » or after «`);
  }
  const NB = " ";
  for (const lang of LANGS) {
    for (const [key, value] of Object.entries(raw[lang])) {
      if (/^hero_/.test(key) || BUTTONS.includes(key)) {
        for (const [, space] of value.matchAll(/3(\s)(jours|days|أيام)/g)) assert.equal(space, NB, `${lang}.${key}: « 3 days » with U+00A0`);
      }
      for (const found of value.matchAll(/Windows(\s)10(\s)\/(\s)11/g)) assert.deepEqual(found.slice(1), [NB, NB, NB], `${lang}.${key}: « Windows 10 / 11 » with U+00A0 only`);
    }
    assert.ok(raw[lang].hero_note.includes(`Windows${NB}10${NB}/${NB}11`), `${lang}.hero_note`);
  }
  const page = fs.readFileSync(path.join(__dirname, "..", "src", "page.html"), "utf8");
  assert.ok(page.includes(`Windows${NB}10${NB}/${NB}11`), "the footer of the page");
  assert.equal(/Windows 10 \/ 11/.test(page), false, "no plain-space « Windows 10 / 11 » left in the page");
});

test("the licence for life is said in the hero, the steps, the plans and the form", () => {
  const life = { fr: /à vie|une seule fois/i, en: /for life|lifetime|only once|one payment/i, ar: /مدى الحياة|مرة واحدة/ };
  for (const lang of LANGS) for (const key of ["hero_after", "how_motto", "plans_once", "od_once"]) assert.ok(life[lang].test(dict[lang][key]), `${lang}.${key}`);
});

test("the hero title turns through the four audiences, starting with the title itself", () => {
  for (const lang of LANGS) {
    const marked = dict[lang].hero_rotate.split("|").map((frame) => frame.trim().split(" / "));
    const noun = marked[0].findIndex((text) => text.startsWith("*"));
    assert.ok(noun >= 0, `${lang}: the audience line is marked with *`);
    assert.ok(marked.every((frame) => frame.length === marked[0].length && frame[noun].startsWith("*") && frame.filter((text) => text.startsWith("*")).length === 1),
      `${lang}: every frame has the same lines, the audience on the same one`);
    const frames = marked.map((frame) => frame.map((text) => text.replace(/^\*/, "")));
    assert.equal(frames.length, 4, `${lang}: école, soutien, formation, langues`);
    assert.ok(dict[lang].hero_title.startsWith(frames[0].join(" ")), `${lang}: the first frame is the start of hero_title`);
    assert.equal(new Set(frames.map((frame) => frame.join(" "))).size, 4, `${lang}: four different frames`);
  }
  assert.ok(/[؀-ۿ]/.test(dict.ar.hero_rotate) && !/[؀-ۿ]/.test(dict.fr.hero_rotate + dict.en.hero_rotate));
  const script = fs.readFileSync(path.join(__dirname, "..", "assets", "site.js"), "utf8");
  assert.ok(/"hero_rotate"/.test(script) && /reducedMotion \|\|/.test(script), "site.js reads hero_rotate and stays still for less motion");
});
