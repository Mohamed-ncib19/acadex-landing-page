const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const LANGS = ["ar", "fr", "en"];
const template = read("src/page.html");
const script = read("assets/site.js");
const config = JSON.parse(read("site.config.json"));
const vercel = JSON.parse(read("vercel.json"));
const Plans = require("../assets/plans.js");
const dict = Object.fromEntries(LANGS.map((lang) => [lang, JSON.parse(read(`src/i18n/${lang}.json`))]));
const page = Object.fromEntries(LANGS.map((lang) => [lang, read(`${lang}/index.html`)]));
const ARABIC = /[؀-ۿ]/;
const escapeText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const loadBuild = () => import(pathToFileURL(path.join(root, "scripts", "build.mjs")).href);

// ── The published files ─────────────────────────────────────────

test("the published files are up to date with their sources", () => {
  const result = spawnSync(process.execPath, [path.join(root, "scripts", "build.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("each language has its own page, with its language and direction", () => {
  assert.ok(page.ar.includes('<html lang="ar" dir="rtl">'));
  assert.ok(page.fr.includes('<html lang="fr" dir="ltr">'));
  assert.ok(page.en.includes('<html lang="en" dir="ltr">'));
});

test("each page carries its texts in the raw HTML, not behind a script", () => {
  for (const lang of LANGS) {
    for (const key of ["hero_title", "hero_lead", "who_title", "value_title", "s5_value", "how_motto", "plans_title", "faq1_q", "faq1_a", "get_title"]) {
      assert.ok(page[lang].includes(escapeText(dict[lang][key])), `${lang} page misses ${key}`);
    }
    assert.equal(/data-i18n-(ph|aria|title|alt)=|data-wa-msg=|\{\{[A-Z_]+\}\}/.test(page[lang]), false, `${lang} page has an unresolved hook`);
  }
  assert.equal(page.fr.includes(dict.ar.hero_title), false, "the French page must not carry the Arabic headline");
  assert.equal(page.ar.includes(dict.fr.hero_title), false, "the Arabic page must not carry the French headline");
});

test("each page has its own title and description, in its own language", () => {
  const seen = new Set();
  for (const lang of LANGS) {
    const title = /<title>([^<]+)<\/title>/.exec(page[lang])[1];
    const description = /<meta name="description" content="([^"]+)">/.exec(page[lang])[1];
    assert.ok([...title].length >= 30 && [...title].length <= 60, `${lang} title is ${[...title].length} characters`);
    assert.ok([...description].length >= 120 && [...description].length <= 160, `${lang} description is ${[...description].length} characters`);
    assert.equal(ARABIC.test(title), lang === "ar", `${lang} title mixes languages`);
    assert.equal(ARABIC.test(description), lang === "ar", `${lang} description mixes languages`);
    assert.equal(seen.has(title), false);
    seen.add(title);
  }
});

test("canonical and hreflang: every page names itself and its two siblings", () => {
  for (const lang of LANGS) {
    const canonical = [...page[lang].matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(canonical, [`${config.origin}/${lang}/`], `${lang} canonical`);
    for (const other of LANGS) {
      assert.ok(page[lang].includes(`<link rel="alternate" hreflang="${other}" href="${config.origin}/${other}/">`), `${lang} → ${other}`);
    }
    assert.ok(page[lang].includes(`<link rel="alternate" hreflang="x-default" href="${config.origin}/${config.defaultLang}/">`));
  }
});

test("French is the default language, and the old single address leads to a language page", () => {
  assert.equal(config.defaultLang, "fr");
  const rootRules = vercel.redirects.filter((rule) => rule.source === "/");
  assert.ok(rootRules.length >= 1, "missing the redirect of the old address /");
  const fallback = rootRules[rootRules.length - 1];
  assert.equal(fallback.has, undefined, "the last rule for / must apply to everyone");
  assert.equal(fallback.destination, "/fr/");
  for (const rule of rootRules) assert.equal(rule.permanent, false, "a language choice is never a permanent redirect");
  assert.ok(read("index.html").includes("url=fr/"), "the root stub must lead to the default language");
});

test("the root page carries the default language's description, share preview and icon", () => {
  const stub = read("index.html");
  const tag = (pattern) => (stub.match(pattern) || [])[0];
  for (const pattern of [/<meta name="description"[^>]*>/, /<meta property="og:title"[^>]*>/, /<meta property="og:description"[^>]*>/,
    /<meta property="og:image"[^>]*>/, /<meta name="twitter:card"[^>]*>/, /<link rel="icon"[^>]*>/]) {
    assert.ok(tag(pattern), `the root page lacks ${pattern}`);
    assert.equal(tag(pattern), (page.fr.match(pattern) || [])[0], `${pattern} differs from the French page`);
  }
  assert.ok(stub.includes('<meta name="robots" content="noindex">'), "the root page itself stays out of search results");
});

test("language links are plain links, the page's own marked as current", () => {
  for (const lang of LANGS) {
    for (const other of LANGS) {
      const link = new RegExp(`<a class="lang-btn( active)?" data-lang="${other}" href="/${other}/" hreflang="${other}" lang="${other}"( aria-current="page")?>`).exec(page[lang]);
      assert.ok(link, `${lang} page misses the ${other} link`);
      assert.equal(Boolean(link[1] && link[2]), other === lang, `${lang} page: wrong current language`);
    }
  }
});

test("the pages load one stylesheet and four scripts in order, nothing inline", () => {
  for (const lang of LANGS) {
    const sources = [...page[lang].matchAll(/<script src="\/(assets\/[a-z.]+)\?v=[0-9a-f]+" defer[^>]*><\/script>/g)].map((m) => m[1]);
    assert.deepEqual(sources, ["assets/analytics.js", "assets/plans.js", "assets/order.js", "assets/site.js"]);
    assert.equal([...page[lang].matchAll(/<link rel="stylesheet" href="\/assets\/site\.css\?v=[0-9a-f]+">/g)].length, 1);
    const inline = [...page[lang].matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]).filter((attrs) => !/\ssrc=/.test(attrs));
    for (const attrs of inline) assert.ok(/type="application\/(ld\+)?json"/.test(attrs));
    assert.equal(/\son[a-z]+="/.test(page[lang]), false, "no inline event handler");
  }
});

test("every text the script asks for is embedded in the page", () => {
  const asked = [...script.matchAll(/\btr\("([a-z0-9_]+)"/g)].map((m) => m[1]).filter((key) => key in dict.fr);
  const orderTexts = Object.keys(dict.fr).filter((key) => key.startsWith("od_"));
  assert.ok(orderTexts.length > 5);
  for (const lang of LANGS) {
    const embedded = JSON.parse(/<script type="application\/json" id="acadex-i18n">(.*?)<\/script>/s.exec(page[lang])[1]);
    for (const key of new Set([...asked, ...orderTexts])) assert.equal(embedded[key], dict[lang][key], `${lang} page misses runtime text ${key}`);
  }
});

// ── The template and its hooks ──────────────────────────────────

test("every hook of the template names a text that exists", () => {
  const used = [...template.matchAll(/(?:data-i18n(?:-ph|-aria|-title|-alt)?|data-wa-msg)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(used.length > 100);
  for (const key of new Set(used)) assert.ok(key in dict.fr, `missing dictionary key: ${key}`);
});

test("order saves through server Notion endpoint without exposing secrets", () => {
  for (const source of [template, script, ...Object.values(page)]) {
    assert.equal(source.includes("NOTION_API_KEY"), false);
    assert.equal(source.includes("api.notion.com"), false);
    assert.equal(source.includes("saveOrderToNotion"), false);
  }
  assert.ok(script.includes("/api/order-notion"));
});

test("owner placeholders never reach a visitor", async () => {
  // The build leaves out a comment or a hidden block that holds a placeholder, and refuses one anywhere else…
  const { dropPlaceholders } = await loadBuild();
  assert.equal(typeof dropPlaceholders, "function");
  const source = ["<p>a</p>", "<!-- TODO_OWNER: a name -->", '<div class="x" hidden>', "  <div>TODO_OWNER</div>", "</div>", "<!-- kept -->", "<p>b</p>", ""].join("\n");
  assert.equal(dropPlaceholders(source), ["<p>a</p>", "<!-- kept -->", "<p>b</p>", ""].join("\n"));
  assert.throws(() => dropPlaceholders("<p>TODO_OWNER</p>"), /TODO_OWNER/);
  // …so none is published, not even hidden or in a comment.
  for (const [lang, html] of Object.entries(page)) assert.equal(html.includes("TODO_OWNER"), false, `${lang}: a placeholder is published`);
  // No text of the dictionaries may carry a placeholder: those are shown as they are.
  for (const lang of LANGS) assert.equal(JSON.stringify(dict[lang]).includes("TODO_OWNER"), false);
});

test("every download button goes through the site's own /download", () => {
  const rule = vercel.redirects.find((r) => r.source === "/download");
  assert.ok(rule, "missing /download redirect");
  assert.equal(rule.destination, "https://acadex-backup.zglm.workers.dev/updates/latest");
  assert.equal(rule.permanent, false, "the installer changes with every release: never a permanent redirect");
  assert.equal(/href="https:\/\/acadex-backup\.zglm\.workers\.dev\/updates\/latest"/.test(template), false);
  for (const lang of LANGS) {
    const downloads = [...page[lang].matchAll(/<a\b[^>]*\shref="\/download"[^>]*>/g)].map((m) => m[0]);
    assert.ok(downloads.length >= 3);
    for (const link of downloads) assert.ok(/\sdata-download[\s>]/.test(link), link);
  }
});

test("robots.txt names the sitemap, and every entry of the sitemap names its siblings", () => {
  const robots = read("robots.txt");
  assert.ok(robots.includes(`Sitemap: ${config.origin}/sitemap.xml`));
  assert.ok(/^User-agent: \*$/m.test(robots));
  const sitemap = read("sitemap.xml");
  for (const lang of LANGS) {
    const count = sitemap.split(`hreflang="${lang}" href="${config.origin}/${lang}/"`).length - 1;
    assert.equal(count, LANGS.length, `every entry must name the ${lang} page`);
  }
  assert.equal(sitemap.split('hreflang="x-default"').length - 1, LANGS.length);
});

test("the sitemap lists the three pages and nothing else", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, LANGS.map((lang) => `${config.origin}/${lang}/`));
});

test("a language without its slash, /favicon.ico and the root redirect are handled by the host", () => {
  for (const lang of LANGS) {
    const rule = vercel.redirects.find((r) => r.source === `/${lang}`);
    assert.ok(rule && rule.destination === `/${lang}/` && rule.permanent === true, `/${lang} → /${lang}/`);
  }
  assert.ok((vercel.rewrites || []).some((r) => r.source === "/favicon.ico" && r.destination === "/assets/logo-128.png"));
  const root = vercel.headers.find((rule) => rule.source === "/");
  assert.ok(root && root.headers.some((h) => h.key === "Vary" && /Accept-Language/.test(h.value)), "the language redirect varies by Accept-Language");
});

test("every entry of the sitemap carries the date of the last change (site.config.json → updated)", () => {
  assert.match(config.updated, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(config.updated)) && Date.parse(config.updated) <= Date.now(), "a real date, not in the future");
  const dates = [...read("sitemap.xml").matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
  assert.deepEqual(dates, LANGS.map(() => config.updated));
});

test("fonts are served by the site, and every asset is addressed with its fingerprint", () => {
  const css = read("assets/site.css");
  for (const lang of LANGS) {
    assert.equal(/fonts\.(googleapis|gstatic)\.com/.test(page[lang]), false, `${lang} page still calls Google Fonts`);
    const refs = [...page[lang].matchAll(/(?:src|poster|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(refs.length >= 8);
    for (const ref of refs) {
      assert.ok(/\?v=[0-9a-f]{10}$/.test(ref) || ref.startsWith("/assets/fonts/"), `unversioned asset on the ${lang} page: ${ref}`);
      assert.ok(fs.existsSync(path.join(root, ref.split("?")[0])), `missing file: ${ref}`);
    }
  }
  // The first screen's fonts are fetched early, and only those: Latin headline then text face; Alexandria, then Geist for the Latin words and digits of the Arabic page.
  const preloads = (lang) => [...page[lang].matchAll(/<link rel="preload" as="font" type="font\/woff2" href="\/assets\/fonts\/([^"]+)" crossorigin>/g)].map((m) => m[1]);
  assert.deepEqual(preloads("ar"), ["alexandria-arabic.woff2", "geist-latin.woff2"]);
  for (const lang of ["fr", "en"]) assert.deepEqual(preloads(lang), ["bricolage-grotesque-latin.woff2", "geist-latin.woff2"], lang);
  // The stylesheet names every font file of the folder, each a real WOFF2 file, and nothing else is left there.
  const named = [...new Set([...css.matchAll(/url\("\/assets\/fonts\/([^"]+)"\)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(named, ["alexandria-arabic.woff2", "bricolage-grotesque-latin-ext.woff2", "bricolage-grotesque-latin.woff2", "geist-latin-ext.woff2", "geist-latin.woff2"]);
  assert.deepEqual(fs.readdirSync(path.join(root, "assets", "fonts")).filter((file) => file.endsWith(".woff2")).sort(), named);
  for (const file of named) assert.equal(fs.readFileSync(path.join(root, "assets", "fonts", file)).subarray(0, 4).toString("latin1"), "wOF2", file);
  for (const [, file] of css.matchAll(/url\("(\/assets\/fonts\/[^"]+)"\)/g)) {
    assert.ok(fs.existsSync(path.join(root, file)), `missing font: ${file}`);
  }
  assert.equal(css.split("font-display: swap").length - 1, css.split("@font-face").length - 1);
  // A fingerprinted address never changes content: it may be cached for good.
  const immutable = vercel.headers.filter((rule) => rule.headers.some((h) => h.key === "Cache-Control" && /immutable/.test(h.value)));
  assert.ok(immutable.some((rule) => rule.source === "/assets/(.*)" && rule.has && rule.has[0].type === "query" && rule.has[0].key === "v"));
  assert.ok(immutable.some((rule) => rule.source === "/assets/fonts/(.*)"));
});

test("security headers are sent with every response", () => {
  const all = vercel.headers.find((rule) => rule.source === "/(.*)");
  assert.ok(all, "missing the rule for every path");
  const header = (name) => (all.headers.find((h) => h.key === name) || {}).value;
  assert.ok(/max-age=\d{7,}/.test(header("Strict-Transport-Security")));
  assert.equal(header("X-Content-Type-Options"), "nosniff");
  assert.equal(header("Referrer-Policy"), "strict-origin-when-cross-origin");
  const csp = header("Content-Security-Policy");
  assert.ok(csp.includes("default-src 'self'"));
  assert.ok(/script-src 'self'(;|$)/.test(csp), "scripts come from the site only: no inline code, no third party");
  assert.ok(csp.includes("frame-ancestors 'none'"));
  // What the page really calls must be allowed, or it breaks silently.
  for (const [, origin] of script.matchAll(/fetch\("(https:\/\/[^/"]+)/g)) {
    assert.ok(csp.includes(origin), `the policy must allow ${origin}`);
  }
});

test("a page speaks one language: no Arabic left on the French and English pages", () => {
  for (const lang of ["fr", "en"]) {
    const arabic = [...page[lang].matchAll(/[^<>\n]*[؀-ۿ][^<>\n]*/g)].map((m) => m[0].trim());
    // The only Arabic words are the link to the Arabic page.
    assert.deepEqual(arabic, ["عربي"], `${lang} page`);
  }
});

/** Width and height of a JPEG, read from its frame header. */
function jpegSize(file) {
  const data = fs.readFileSync(file);
  let offset = 2;
  while (offset < data.length) {
    if (data[offset] !== 0xff) throw new Error("not a JPEG marker");
    const marker = data[offset + 1];
    const length = data.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: data.readUInt16BE(offset + 5), width: data.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error("no frame header");
}

test("a shared link shows a title, a description and a 1200 × 630 image in its language", () => {
  for (const lang of LANGS) {
    const meta = (name) => {
      const found = new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`).exec(page[lang]);
      assert.ok(found, `${lang}: missing ${name}`);
      return found[1];
    };
    assert.equal(meta("og:title"), escapeText(dict[lang].og_title));
    assert.equal(meta("twitter:title"), meta("og:title"));
    assert.equal(meta("og:url"), `${config.origin}/${lang}/`);
    assert.equal(meta("og:type"), "website");
    assert.equal(meta("twitter:card"), "summary_large_image");
    assert.ok(meta("og:description").length >= 100);
    assert.ok(meta("og:image:alt").length > 10);
    const image = meta("og:image");
    assert.equal(meta("twitter:image"), image);
    assert.ok(image.startsWith(`${config.origin}/assets/og-${lang}.jpg?v=`), `${lang}: the image address must be absolute`);
    const file = path.join(root, `assets/og-${lang}.jpg`);
    assert.deepEqual(jpegSize(file), { width: 1200, height: 630 });
    assert.ok(fs.statSync(file).size < 300 * 1024, "a share image stays light");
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

test("structured data says what the page says, and nothing invented", () => {
  // The answers carry the prices the build writes into {p1} {p2} {p3}.
  const prices = { p1: Plans.priceText("essentiel"), p2: Plans.priceText("plus"), p3: Plans.priceText("complet") };
  const fill = (text) => Object.entries(prices).reduce((out, [name, value]) => out.split(`{${name}}`).join(value), text);
  for (const lang of LANGS) {
    const blocks = [...page[lang].matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(blocks.length, 1, `${lang}: one structured data block`);
    const graph = JSON.parse(blocks[0][1])["@graph"];
    assert.deepEqual(graph.map((node) => node["@type"]), ["Organization", "WebSite", "WebPage", "SoftwareApplication", "FAQPage"]);
    const node = (type) => graph.find((entry) => entry["@type"] === type);
    assert.ok(/Windows/.test(node("SoftwareApplication").operatingSystem));
    assert.equal(node("WebPage").inLanguage, lang);
    node("FAQPage").mainEntity.forEach((entry, i) => {
      assert.ok(entry.acceptedAnswer.text.length > 20);
      assert.equal(entry.acceptedAnswer.text, fill(dict[lang][`faq${i + 1}_a`]).replace(/<[^>]+>/g, ""), `${lang}: answer ${i + 1}`);
    });
    // No rating, review or award: there is none to show.
    assert.equal(/"review"|ratingValue|"award"|aggregateRating/.test(blocks[0][1]), false);
    assert.equal(/TODO_OWNER/.test(blocks[0][1]), false);
  }
});

test("an unknown address gets a page in the three languages, kept out of search results", () => {
  const notFound = read("404.html");
  assert.ok(notFound.includes('<meta name="robots" content="noindex">'));
  assert.equal(notFound.includes('class="dark"'), false);
  for (const lang of LANGS) {
    assert.ok(notFound.includes(dict[lang].nf_title), `the 404 page misses its ${lang} text`);
    assert.ok(new RegExp(`<section class="nf-block" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">`).test(notFound));
    assert.ok(notFound.includes(`href="/${lang}/"`), `the 404 page must link to /${lang}/`);
  }
  assert.ok(/<link rel="stylesheet" href="\/assets\/site\.css\?v=[0-9a-f]+">/.test(notFound));
  // It is served from any depth: every address in it starts at the site root.
  for (const [, address] of notFound.matchAll(/(?:href|src)="([^"]+)"/g)) assert.ok(address.startsWith("/"), `relative address on the 404 page: ${address}`);
  assert.equal(/<script\b/.test(notFound), false);
});

test("no file of the old site is rendered or left behind", async () => {
  const { outputs } = await import(pathToFileURL(path.join(root, "scripts", "build.mjs")).href);
  const { stubFiles } = await import(pathToFileURL(path.join(root, "scripts", "redirects.mjs")).href);
  assert.deepEqual(Object.keys(outputs()).sort(), ["404.html", "ar/index.html", "en/index.html", "fr/index.html", "index.html", "robots.txt", "sitemap.xml", ...Object.keys(stubFiles())].sort());
  for (const gone of ["scripts/content.mjs", "src/pages", "assets/localization.js", "assets/countries.js", "assets/rates.js", "api/geo.js"]) {
    assert.equal(fs.existsSync(path.join(root, gone)), false, gone);
  }
});

// ── Measurement ─────────────────────────────────────────────────

test("the measurement script loads on every page, before the page script, and sends nothing unless a provider is set", () => {
  const analytics = read("assets/analytics.js");
  for (const lang of LANGS) {
    const tags = [...page[lang].matchAll(/<script src="\/assets\/([a-z]+)\.js\?v=[0-9a-f]{10}" defer([^>]*)><\/script>/g)].map((m) => [m[1], m[2]]);
    const names = tags.map(([name]) => name);
    assert.ok(names.includes("analytics"), `${lang}: analytics.js is missing`);
    assert.ok(names.indexOf("analytics") < names.indexOf("site"), `${lang}: analytics.js must load before site.js`);
    const data = tags.find(([name]) => name === "analytics")[1];
    const provider = (config.analytics || {}).provider || "";
    assert.equal(/data-provider=/.test(data), Boolean(provider));
  }
  // Every event the brief asks for has its name in the script.
  for (const name of ["download_click", "plan_request_open", "order_submit_success", "order_submit_failure", "whatsapp_click", "phone_click", "language_switch", "demo_video_play"]) {
    assert.ok(analytics.includes(`"${name}"`), `analytics.js does not send ${name}`);
  }
  // The order form is observed, never patched: the page script does not know the tracker.
  assert.equal(/acadexTrack|acadexSource/.test(script), false);
});

test("a configured analytics provider is allowed by the security policy", () => {
  const provider = (config.analytics || {}).provider || "";
  if (!provider) return;
  const origins = { plausible: ["https://plausible.io"], umami: ["https://cloud.umami.is", "https://api-gateway.umami.dev"], ga4: ["https://www.googletagmanager.com", "https://*.google-analytics.com"] }[provider];
  assert.ok(origins, `unknown provider ${provider}`);
  const csp = vercel.headers.find((rule) => rule.source === "/(.*)").headers.find((h) => h.key === "Content-Security-Policy").value;
  for (const origin of origins) assert.ok(csp.includes(origin), `add ${origin} to script-src / connect-src in vercel.json (see README, « Analytics »)`);
});

test("search engine verification tags appear only once the owner has set their codes", () => {
  const codes = config.verification || {};
  for (const lang of LANGS) {
    assert.equal(page[lang].includes('name="google-site-verification"'), Boolean(codes.google));
    assert.equal(page[lang].includes('name="msvalidate.01"'), Boolean(codes.bing));
  }
});
