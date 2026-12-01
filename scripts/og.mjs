// Draws the image shown when a link to the site is shared (1200 × 630), one per
// language: assets/og-ar.jpg, assets/og-fr.jpg, assets/og-en.jpg.
//
//   node scripts/og.mjs
//
// Needs a local Chrome or Edge (set CHROME_PATH if it is not found). Run it
// again when the texts of the card, the logo or the demo poster change, then
// run the build: the pages address the images with their fingerprint.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LANGS, dictionaries } from "./build.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fileUrl = (file) => pathToFileURL(path.join(ROOT, file)).href;
const escapeHtml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The local Chrome or Edge executable (CHROME_PATH first). Also used by scripts/shots.mjs. */
export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) throw new Error("Chrome not found: set CHROME_PATH to its executable.");
  return found;
}

function card(lang) {
  const t = (key) => escapeHtml(dictionaries[lang][key]);
  const rtl = lang === "ar";
  // The brand is drawn above: the title without its « — Acadex » tail.
  const title = t("og_title").replace(/\s*—\s*Acadex$/, "");
  // The page's own look: Bricolage Grotesque and Geist, Alexandria for Arabic; a colour field, the product window.
  const display = rtl ? '"Alexandria", "Bricolage Grotesque"' : '"Bricolage Grotesque"';
  const text = rtl ? '"Alexandria", "Geist"' : '"Geist"';
  const icon = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const icons = [
    "M3 8h18v4.5H3zM5 12.5V21h14v-8.5M12 8v13M12 8C10.5 5 7 4 6.5 6S9 8 12 8zm0 0c1.5-3 5-4 5.5-2S15 8 12 8z",
    "M4.5 3.5h15a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2zM8 21h8M12 17v4",
    "M8 8.5c-2 0-3.5 1.6-3.5 3.5S6 15.5 8 15.5c3 0 5-7 8-7 2 0 3.5 1.6 3.5 3.5S18 15.5 16 15.5c-3 0-5-7-8-7z",
  ];
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}">
<head>
<meta charset="UTF-8">
<style>
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url("${fileUrl("assets/fonts/bricolage-grotesque-latin.woff2")}") format("woff2"); }
@font-face { font-family: "Geist"; font-weight: 100 900; src: url("${fileUrl("assets/fonts/geist-latin.woff2")}") format("woff2"); }
@font-face { font-family: "Alexandria"; font-weight: 100 900; src: url("${fileUrl("assets/fonts/alexandria-arabic.woff2")}") format("woff2"); unicode-range: U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFC; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body {
  position: relative;
  font-family: ${text}, sans-serif;
  color: #0B1126;
  background:
    radial-gradient(55% 60% at 8% 0%, rgba(37, 99, 235, 0.24), transparent 70%),
    radial-gradient(50% 60% at 96% 12%, rgba(124, 58, 237, 0.22), transparent 70%),
    radial-gradient(50% 50% at 75% 100%, rgba(79, 70, 229, 0.16), transparent 70%),
    linear-gradient(180deg, #F3F6FF, #FFFFFF);
}
body::before {
  content: ""; position: absolute; inset: 0;
  background-image: radial-gradient(rgba(30, 58, 138, 0.2) 1px, transparent 1.5px); background-size: 24px 24px;
  -webkit-mask-image: radial-gradient(ellipse 60% 70% at 30% 40%, #000 20%, transparent 75%);
}
.text { position: absolute; inset-block: 0; inset-inline-start: 64px; width: 560px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 22px; }
.brand { display: flex; align-items: center; gap: 14px; font-family: "Bricolage Grotesque", sans-serif; font-size: 36px; font-weight: 700; letter-spacing: -1px; }
.brand img { width: 56px; height: 56px; border-radius: 15px; box-shadow: 0 8px 20px -6px rgba(37, 99, 235, 0.55); }
.kicker { display: inline-flex; align-items: center; gap: 10px; padding: 7px 16px 7px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.8); border: 1px solid rgba(37, 99, 235, 0.2); box-shadow: 0 6px 18px -8px rgba(37, 99, 235, 0.4); font-size: ${rtl ? 19 : 18}px; font-weight: 600; color: #1E3A8A; }
.kicker::before { content: ""; width: 9px; height: 9px; border-radius: 50%; background: linear-gradient(135deg, #2563EB, #7C3AED); box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.16); }
h1 { font-family: ${display}, sans-serif; font-size: ${rtl ? 56 : 62}px; line-height: ${rtl ? 1.35 : 1.0}; font-weight: ${rtl ? 600 : 700}; letter-spacing: ${rtl ? "0" : "-2.6px"}; color: #0B1126; }
.chips { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 4px; }
.chips span { display: inline-flex; align-items: center; gap: 10px; padding: 6px 16px 6px 6px; border-radius: 14px; background: rgba(255, 255, 255, 0.9); border: 1px solid #FFFFFF; box-shadow: 0 8px 20px -10px rgba(30, 58, 138, 0.35); font-size: ${rtl ? 18 : 17}px; font-weight: 600; white-space: nowrap; }
[dir="rtl"] .chips span { padding: 6px 6px 6px 16px; }
.chips i { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: linear-gradient(135deg, #2563EB, #4F46E5 55%, #7C3AED); }
.chips span:nth-child(2) i { background: linear-gradient(135deg, #0EA5E9, #2563EB); }
.chips span:nth-child(3) i { background: linear-gradient(135deg, #7C3AED, #C026D3); }
.stage { position: absolute; top: 96px; inset-inline-start: 680px; width: 780px; }
.stage::before { content: ""; position: absolute; inset: 8% 4% -6%; border-radius: 40px; background: radial-gradient(50% 60% at 30% 50%, rgba(37, 99, 235, 0.5), transparent 70%), radial-gradient(50% 60% at 72% 50%, rgba(124, 58, 237, 0.45), transparent 70%); filter: blur(40px); }
.frame { position: relative; padding: 10px; border-radius: 26px; background: linear-gradient(180deg, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.45)); border: 1px solid #FFFFFF; box-shadow: 0 24px 60px -20px rgba(30, 58, 138, 0.4); direction: ltr; }
.win { border-radius: 16px; overflow: hidden; border: 1px solid rgba(11, 17, 38, 0.1); background: #FFFFFF; }
.bar { height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 12px; background: linear-gradient(#FBFCFE, #F1F3F9); border-bottom: 1px solid #E3E7F1; font: 600 13px "Geist", sans-serif; color: #4A5370; }
.bar img { width: 15px; height: 15px; border-radius: 4px; }
.win > img { display: block; width: 100%; }
${rtl ? ".stage { inset-inline-start: auto; left: -260px; }" : ""}
</style>
</head>
<body>
  <div class="text">
    <div class="brand" dir="ltr"><img src="${fileUrl("assets/logo-512.png")}" alt=""><span>Acadex</span></div>
    <div class="kicker">${t("og_kicker")}</div>
    <h1>${title}</h1>
    <div class="chips"><span><i>${icon(icons[0])}</i>${t("og_chip1")}</span><span><i>${icon(icons[1])}</i>${t("og_chip2")}</span><span><i>${icon(icons[2])}</i>${t("og_chip3")}</span></div>
  </div>
  <div class="stage"><div class="frame"><div class="win"><div class="bar"><img src="${fileUrl("assets/logo-128.png")}" alt="">Acadex</div><img src="${fileUrl("assets/demo-poster.webp")}" alt=""></div></div></div>
</body>
</html>
`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "acadex-og-"));
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(findChrome(), [
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(work, "profile")}`,
    "--no-first-run", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "about:blank",
  ], { stdio: "ignore" });
  try {
    let socketUrl = null;
    for (let i = 0; i < 60 && !socketUrl; i += 1) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
        socketUrl = (targets.find((target) => target.type === "page") || {}).webSocketDebuggerUrl || null;
      } catch { /* Chrome is still starting */ }
      if (!socketUrl) await sleep(250);
    }
    if (!socketUrl) throw new Error("Chrome did not start.");
    const socket = new WebSocket(socketUrl);
    await new Promise((resolve) => socket.addEventListener("open", resolve));
    let sequence = 0;
    const pending = new Map();
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
    });
    const send = (method, params = {}) => new Promise((resolve) => {
      const id = ++sequence;
      pending.set(id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    for (const lang of LANGS) {
      const page = path.join(work, `card-${lang}.html`);
      fs.writeFileSync(page, card(lang));
      await send("Page.navigate", { url: pathToFileURL(page).href });
      await sleep(800);
      await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => Promise.all([...document.images].map((image) => image.decode())))", awaitPromise: true });
      await sleep(300);
      const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
      const target = path.join(ROOT, `assets/og-${lang}.jpg`);
      fs.writeFileSync(target, Buffer.from(shot.result.data, "base64"));
      console.log(`wrote assets/og-${lang}.jpg (${Math.round(fs.statSync(target).size / 1024)} KB)`);
    }
    socket.close();
  } finally {
    chrome.kill();
    await sleep(400);
    try { fs.rmSync(work, { recursive: true, force: true }); } catch { /* Chrome may still hold its profile */ }
  }
}

// Run only when called as a script, not when scripts/shots.mjs imports findChrome.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
