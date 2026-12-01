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
