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

test("a printed page shows every section, without the bars and the form", () => {
  const print = /@media\s+print\s*\{([\s\S]*?)\n\}/.exec(css);
  assert.ok(print, "an @media print block");
  assert.ok(/\.reveal\.pre\s*\{[^}]*opacity:\s*1[^}]*transform:\s*none/.test(print[1]), "the sections not yet scrolled into view are restored");
  assert.ok(/\.topbar\s*\{[^}]*position:\s*static/.test(print[1]), "the top bar is not sticky");
  assert.ok(/\.bottom-bar[^{]*\.order-dialog[^{]*\{[^}]*display:\s*none/.test(print[1]), "neither the phone bar nor the form is printed");
});

test("an element hidden by the script stays hidden, whatever its class displays", () => {
  assert.ok(/\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/.test(css));
});
