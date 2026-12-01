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

test("digits typed on an Arabic keyboard are read as the digits they are", () => {
  assert.equal(O.phoneFromInput("٥٥ ٥١٨ ٤٩٢"), "+21655518492");
  assert.equal(O.phoneFromInput("+٢١٦ ٥٥٥١٨٤٩٢"), "+21655518492");
  assert.equal(O.phoneFromInput("۵۵ ۵۱۸ ۴۹۲"), "+21655518492");
});

test("a Tunisian prefix with the wrong length is refused, not passed on as international", () => {
  assert.equal(O.phoneFromInput("+216 5551849"), null);
  assert.equal(O.phoneFromInput("00216555184921"), null);
  assert.equal(O.phoneFromInput("+21655518492"), "+21655518492");
  assert.equal(O.phoneFromInput("+33 6 12 34 56 78"), "+33612345678");
});
