(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AcadexPlans = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PLAN_KEYS = ["essentiel", "plus", "complet"];

  const PLANS = {
    essentiel: { label: "Essentiel", price: 150, oldPrice: null },
    plus: { label: "Plus", price: 249, oldPrice: 450 },
    complet: { label: "Complet", price: 299, oldPrice: 600 }
  };

  function planKey(value) {
    return PLAN_KEYS.indexOf(value) === -1 ? "complet" : value;
  }

  function priceText(key) {
    return PLANS[planKey(key)].price + " DT";
  }

  function oldPriceText(key) {
    const old = PLANS[planKey(key)].oldPrice;
    return old === null ? null : old + " DT";
  }

  // A dinar has three decimals: 249 DT is 249000 millimes.
  function amountMinor(key) {
    return PLANS[planKey(key)].price * 1000;
  }

  return {
    PLAN_KEYS: PLAN_KEYS,
    PLANS: PLANS,
    planKey: planKey,
    priceText: priceText,
    oldPriceText: oldPriceText,
    amountMinor: amountMinor
  };
});
