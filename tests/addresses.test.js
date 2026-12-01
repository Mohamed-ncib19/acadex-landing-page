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

test("the preview keeps the visitor's query before the destination's anchor", async () => {
  const { withQuery } = await load();
  assert.equal(withQuery("/fr/#plans", "?utm_source=fb"), "/fr/?utm_source=fb#plans");
  assert.equal(withQuery("/fr/#plans", ""), "/fr/#plans");
  assert.equal(withQuery("/download?x=1", "?utm_source=fb"), "/download?x=1", "a destination with its own query is left as it is");
  assert.equal(withQuery("/fr/", "?utm_source=fb"), "/fr/?utm_source=fb");
  assert.ok(fs.readFileSync(path.join(root, "scripts", "preview.mjs"), "utf8").includes("withQuery("), "the preview uses it");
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
