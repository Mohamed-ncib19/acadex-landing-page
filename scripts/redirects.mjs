// The fourteen addresses of the former site (segment, feature and pricing pages)
// and where each one leads now: the matching section of the one page.
//
// Two layers, so a visitor is never lost:
//   - vercel.json: a permanent redirect (301), with or without the last slash,
//     typed or percent-encoded (the Arabic addresses);
//   - a small page at each address (written by scripts/build.mjs) for a host that
//     ignores vercel.json, or a spelling the rules miss.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const origin = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8")).origin;

const to = (lang, id, froms) => froms.map((from) => ({ from, to: `/${lang}/#${id}` }));

export const MOVED = [
  ...to("fr", "plans", ["/fr/tarifs/"]),
  ...to("fr", "features", ["/fr/fonctionnalites/emploi-du-temps/", "/fr/fonctionnalites/paie-professeurs/", "/fr/fonctionnalites/presences/", "/fr/fonctionnalites/recus-paiements/"]),
  ...to("fr", "who", ["/fr/ecoles-privees/", "/fr/centres-formation-soutien/"]),
  ...to("ar", "plans", ["/ar/الأسعار/"]),
  ...to("ar", "features", ["/ar/الميزات/أجور-الأساتذة/", "/ar/الميزات/أوراق-الحضور/", "/ar/الميزات/جدول-الحصص/", "/ar/الميزات/وصولات-الخلاص/"]),
  ...to("ar", "who", ["/ar/مدارس-خاصة/", "/ar/مراكز-الدروس-والتكوين/"]),
];

/** The Vercel rules: each address with and without its last slash; the Arabic ones also percent-encoded. */
export function redirectRules() {
  const rules = [];
  for (const { from, to: destination } of MOVED) {
    const spellings = [from, from.slice(0, -1)];
    if (/[^\x00-\x7F]/.test(from)) spellings.push(encodeURI(from), encodeURI(from).slice(0, -1));
    for (const source of spellings) rules.push({ source, destination, permanent: true });
  }
  return rules;
}

/**
 * A redirect's destination with the visitor's own query (campaign tags) kept, placed
 * before the destination's anchor: "/fr/#plans" + "?utm_source=fb" → "/fr/?utm_source=fb#plans".
 * A destination that carries a query of its own is left as it is.
 */
export function withQuery(destination, search) {
  if (!search || destination.includes("?")) return destination;
  const anchor = destination.indexOf("#");
  return anchor === -1 ? destination + search : destination.slice(0, anchor) + search + destination.slice(anchor);
}

/** One page per address: `<address without its leading slash>index.html`. */
export function stubFiles() {
  const files = {};
  for (const { from, to: target } of MOVED) {
    const lang = target.slice(1, 3);
    files[`${from.slice(1)}index.html`] = [
      "<!DOCTYPE html>",
      `<html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}>`,
      "<head>",
      '<meta charset="UTF-8">',
      "<title>Acadex</title>",
      '<meta name="robots" content="noindex">',
      `<link rel="canonical" href="${origin}/${lang}/">`,
      `<meta http-equiv="refresh" content="0; url=${target}">`,
      "</head>",
      "<body>",
      `<p><a href="${target}">Acadex</a></p>`,
      "</body>",
      "</html>",
      "",
    ].join("\n");
  }
  return files;
}
