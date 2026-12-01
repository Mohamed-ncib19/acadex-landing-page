const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "assets", "site.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

test("light with depth: ink on a light page, the app's blue answered by indigo-violet, one night band, large type", () => {
  const tokens = rules.find((r) => r.selector === ":root").body;
  for (const token of ["--bg: #FFFFFF", "--canvas: #F4F6FC", "--text: #0B1126", "--muted: #4A5370", "--accent: #2563EB", "--accent-strong: #1D4ED8",
    "--indigo: #4F46E5", "--violet: #7C3AED", "--night: #060A1C", "--on-night: #EEF1FF", "--on-night-muted: #AAB4DA", "--gold: #B45309", "--gold-bright: #F6B94A"]) assert.ok(tokens.includes(token), token);
  assert.ok(/body\s*\{[^}]*font-size:\s*(17px|1\.0625rem)/.test(css));
  // Headings in Bricolage Grotesque, text in Geist; on the Arabic page Alexandria for both, never tracked.
  assert.ok(/--font:\s*"Geist"/.test(tokens) && /--font-display:\s*"Bricolage Grotesque"/.test(tokens));
  const arabic = rules.find((r) => r.selector === ":lang(ar)").body;
  assert.ok(/--font:\s*"Alexandria"/.test(arabic) && /--font-display:\s*"Alexandria"/.test(arabic));
  assert.ok(/--track-display:\s*0;/.test(arabic) && /--track-head:\s*0;/.test(arabic), "Arabic letters are never spaced apart");
  // The six steps are the one dark band; prices are set in figures of one width.
  assert.ok(rules.some((r) => r.selector === ".how" && /var\(--night\)/.test(r.body)));
  assert.ok(rules.some((r) => /\.plan-amount/.test(r.selector) && /tabular-nums/.test(r.body)));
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

test("no background or transform origin is pinned to a side, except the three that must be", () => {
  // Physical on purpose, one line each:
  const allowed = [
    // The screenshots are left-to-right pictures: their drawn window controls stay on the right in Arabic too.
    [".shot:not(.hero-shot)::before", "background", "right"],
    // The steps' line fills from the first step: from the left in French and English…
    [".how .steps::after", "transform-origin", "left"],
    // …and from the right in Arabic (there is no logical transform-origin).
    ['[dir="rtl"] .how .steps::after', "transform-origin", "right"],
  ];
  const found = [];
  for (const rule of rules) {
    for (const declaration of rule.body.split(";")) {
      const at = declaration.indexOf(":");
      if (at < 0) continue;
      const property = declaration.slice(0, at).trim();
      let value = declaration.slice(at + 1);
      if (/^background(-position(-x)?)?$/.test(property)) {
        // Words inside an image (a data URL, a gradient) are not positions.
        value = value.replace(/url\([^)]*\)/g, "").replace(/[a-z-]*gradient\((?:[^()]|\([^()]*\))*\)/g, "");
      } else if (property !== "transform-origin") continue;
      for (const [side] of value.matchAll(/\b(left|right)\b/g)) found.push([rule.selector, property, side]);
    }
  }
  assert.deepEqual(found, allowed);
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
  assert.ok(Buffer.byteLength(css) < 70_000, `${Buffer.byteLength(css)} bytes`);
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
