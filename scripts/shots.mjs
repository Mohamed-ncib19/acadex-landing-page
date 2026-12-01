// Takes screenshots of the pages served by the preview, to look at the
// stylesheet the way a visitor sees it. Writes into .shots/ (not published):
//   <lang>-<width>.png        the whole page, fr / ar / en at 360, 768, 1280 px
//   fr-360-order.png          the order form open on Plus, on a 360 × 640 phone
//   fr-1280-order.png         the same on a 1280 × 800 screen
//   404-1280.png              the page for an address that does not exist
//
//   ORDERS=fake node scripts/preview.mjs     (in another terminal)
//   node scripts/shots.mjs [--port 4173]
//
// Drives the local Chrome or Edge the way scripts/og.mjs does (set CHROME_PATH
// if it is not found). The pages are shot with « reduce motion » asked for, so
// the reveal on scroll does not hide the sections below the fold.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { findChrome } from "./og.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, ".shots");
const portArg = process.argv.indexOf("--port");
const site = `http://localhost:${portArg > 0 ? Number(process.argv[portArg + 1]) : 4173}`;
const LANGS = ["fr", "ar", "en"];
const WIDTHS = [360, 768, 1280];
// A well-formed request code, as the app puts it in the link (?rc=), to see its line.
const listArg = (name) => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1].split(",") : null; };
const SECTIONS = listArg("--section");
// A well-formed request code, as the app puts it in the link (?rc=), to see its line.
const SAMPLE_RC = "ACX-R-7K2M4-QX9PL-3HT8W-A2B";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect(port) {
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
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, (message) => (message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
  return { send, close: () => socket.close() };
}

async function main() {
  try { await fetch(site); } catch { throw new Error(`Nothing answers on ${site}: start node scripts/preview.mjs first.`); }
  fs.mkdirSync(OUT, { recursive: true });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "acadex-shots-"));
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(findChrome(), [
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(work, "profile")}`,
    "--no-first-run", "--disable-gpu", "--hide-scrollbars", "about:blank",
  ], { stdio: "ignore" });
  try {
    const { send, close } = await connect(port);
    const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
    await send("Page.enable");
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

    /** Opens a page at a width and waits for its fonts and every picture (the lazy ones too). */
    const open = async (url, width, height) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 760 });
      await send("Page.navigate", { url: "about:blank" });
      await send("Page.navigate", { url });
      for (let i = 0; i < 80 && (await evaluate("document.readyState")) !== "complete"; i += 1) await sleep(100);
      await evaluate(`(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach((image) => { image.loading = "eager"; });
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
      })()`);
      await sleep(400);
    };
    const save = async (name, clip) => {
      const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { x: 0, y: 0, ...clip, scale: 1 } } : {}) });
      fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, "base64"));
      console.log(`wrote .shots/${name}`);
    };
    /** The whole page: the window is made as tall as the page, so the fixed phone bar ends up at its foot. */
    const wholePage = async (name, width) => {
      const height = await evaluate("Math.ceil(document.documentElement.scrollHeight)");
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 760 });
      await sleep(300);
      const overflow = await evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth");
      if (overflow > 0) console.warn(`  ${name}: the page is ${overflow}px wider than the screen`);
      await save(name, { width, height: await evaluate("Math.ceil(document.documentElement.scrollHeight)") });
    };

    if (SECTIONS) {
      for (const lang of listArg("--lang") || LANGS) {
        for (const width of (listArg("--width") || ["1280", "360"]).map(Number)) {
          await open(`${site}/${lang}/`, width, 800);
          const height = await evaluate("Math.ceil(document.documentElement.scrollHeight)");
          await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 760 });
          await sleep(300);
          for (const id of SECTIONS) {
            const box = await evaluate(`(() => { const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect(); return { x: 0, y: Math.round(r.top + scrollY), width: ${width}, height: Math.ceil(r.height) }; })()`);
            await save(`${lang}-${width}-${id}.png`, box);
          }
        }
      }
      close();
      return;
    }

    for (const lang of LANGS) {
      for (const width of WIDTHS) {
        await open(`${site}/${lang}/`, width, 800);
        await wholePage(`${lang}-${width}.png`, width);
      }
    }
    for (const [width, height] of [[360, 640], [1280, 800]]) {
      await open(`${site}/fr/?rc=${SAMPLE_RC}#order-plus`, width, height);
      await save(`fr-${width}-order.png`);
    }
    await open(`${site}/this-page-does-not-exist`, 1280, 800);
    await wholePage("404-1280.png", 1280);
    close();
  } finally {
    chrome.kill();
    await sleep(400);
    try { fs.rmSync(work, { recursive: true, force: true }); } catch { /* Chrome may still hold its profile */ }
  }
}

await main();
