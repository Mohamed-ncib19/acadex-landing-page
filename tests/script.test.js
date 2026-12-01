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

test("opening from a plan link adds no history entry", () => {
  assert.equal(/location\.hash\s*=[^=]/.test(script), false);
  assert.equal(/pushState/.test(script), false);
  assert.ok(/\[data-order-plan\]/.test(script) && /preventDefault\(\)/.test(script));
  assert.ok(/replaceState\(null, "", [a-z]+\.hash\)/.test(script), "the link's own hash is written in place");
});

test("the backdrop only closes the form when the press started on it", () => {
  assert.ok(/addEventListener\("(mousedown|pointerdown)"/.test(script));
});

test("a visitor from the app keeps the request code when switching language", () => {
  assert.ok(/querySelectorAll\("[^"]*\.lang-btn\[data-lang\][^"]*"\)/.test(script), "the language links are selected");
  assert.ok(/\.brand\b/.test(script), "and the logo link");
  assert.ok(/\.href\s*=\s*[a-z]+\.pathname\s*\+\s*location\.search/.test(script), "their href keeps the query the page arrived with");
});

test("the fallback's WhatsApp link carries the chosen plan and the request code", () => {
  assert.ok(script.includes('tr("od_fb_wa"'), "od_fb_wa");
  assert.ok(script.includes('tr("od_fb_wa_rc"'), "od_fb_wa_rc");
  assert.ok(script.includes('[data-od-step="fallback"] a[href*="wa.me"]'), "the panel's own link is rewritten");
});
