(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AcadexOrder = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PACKS = ["essentiel", "plus", "complet"];
  const RC_PATTERN = /^ACX-R-[0-9A-Z]{5}-[0-9A-Z]{5}-[0-9A-Z]{5}-[0-9A-Z]{3}$/;

  // "#order-plus" names a plan, a bare "#order" is Complet, anything else opens nothing.
  function planFromHash(hash) {
    if (hash === "#order") return "complet";
    const match = /^#order-([a-z]+)$/.exec(String(hash));
    return match && PACKS.indexOf(match[1]) !== -1 ? match[1] : null;
  }

  // A malformed escape such as %E0%A4%A makes URLSearchParams throw in some engines: give "".
  function paramFrom(search, name) {
    try {
      return new URLSearchParams(String(search || "")).get(name);
    } catch (e) {
      return null;
    }
  }

  function requestCodeFrom(search) {
    const raw = paramFrom(search, "rc");
    if (typeof raw !== "string") return "";
    const code = raw.replace(/\s+/g, "").toUpperCase();
    return RC_PATTERN.test(code) ? code : "";
  }

  function sourceFrom(search) {
    return paramFrom(search, "from") === "app" ? "app" : "site";
  }

  // Arabic-Indic (U+0660-0669) and Persian (U+06F0-06F9) digits become 0-9.
  function latinDigits(text) {
    return text.replace(/[٠-٩۰-۹]/g, function (c) {
      const code = c.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
  }

  // A leading + or 00 means international as typed (8 to 15 digits), except that
  // the Tunisian prefix must then be followed by exactly 8 digits; otherwise
  // 8 digits, or 216 followed by 8 digits, are Tunisian.
  function phoneFromInput(text) {
    const typed = latinDigits(String(text || "")).trim();
    let digits = typed.replace(/[^0-9]/g, "");
    if (/^\+/.test(typed) || /^00/.test(digits)) {
      if (!/^\+/.test(typed)) digits = digits.slice(2);
      if (digits.slice(0, 3) === "216" && digits.length !== 11) return null;
      return digits.length >= 8 && digits.length <= 15 ? "+" + digits : null;
    }
    if (digits.length === 8) return "+216" + digits;
    if (digits.length === 11 && digits.slice(0, 3) === "216") return "+" + digits;
    return null;
  }

  function buildOrderPayload(input) {
    const args = input || {};
    const contactName = args.contactName;
    const phone = args.phone;
    const amountMinor = args.amountMinor;

    if (PACKS.indexOf(args.pack) === -1) return null;
    if (typeof contactName !== "string" || contactName.trim().length < 2) return null;
    if (typeof phone !== "string" || phone.indexOf("+") !== 0) return null;
    if (typeof amountMinor !== "number" || !Number.isInteger(amountMinor) || amountMinor < 0) return null;

    return {
      pack: args.pack,
      billing: "once",
      school_name: contactName.trim(),
      contact_name: contactName.trim(),
      phone: phone,
      country: "TN",
      currency: "TND",
      amount_minor: amountMinor,
      amount_text: typeof args.amountText === "string" ? args.amountText : "",
      lang: args.lang,
      website: args.website || "",
      request_code: typeof args.requestCode === "string" && RC_PATTERN.test(args.requestCode) ? args.requestCode : "",
      source: args.source === "app" ? "app" : "site"
    };
  }

  function confirmationFor(source) {
    return source === "app"
      ? { download: false, noteKey: "od_done_app" }
      : { download: true, noteKey: "od_done_site" };
  }

  return {
    RC_PATTERN: RC_PATTERN,
    planFromHash: planFromHash,
    requestCodeFrom: requestCodeFrom,
    sourceFrom: sourceFrom,
    phoneFromInput: phoneFromInput,
    buildOrderPayload: buildOrderPayload,
    confirmationFor: confirmationFor
  };
});
