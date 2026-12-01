// Acadex landing page — behaviour of a pre-rendered language page.
//
// Every text of the page is already in the HTML, in the page's language
// (/ar/, /fr/, /en/ are built by scripts/build.mjs). This script only does
// three things: the order dialog, the installer's version label, a reveal on
// scroll. It decides nothing about plans, prices, phone numbers or request
// codes: assets/plans.js and assets/order.js own those rules and are asked.
//
// The order dialog is watched from the outside by assets/analytics.js. It reads
// what this script shows: the dialog's open attribute and data-pack, the
// "active" class on the od-step panel that is shown, the "show" class on
// #od-error and the "invalid" class on the field at fault.
(function () {
  "use strict";

  const lang = ["ar", "fr", "en"].indexOf(document.documentElement.lang) === -1 ? "fr" : document.documentElement.lang;
  const reducedMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /** The texts this script writes itself, in the page's language, with {name} filled in. */
  const dict = (() => {
    try { return JSON.parse(document.getElementById("acadex-i18n").textContent); } catch (e) { return {}; }
  })();
  function tr(key, vars) {
    let text = dict[key] === undefined ? key : dict[key];
    for (const name in vars || {}) text = text.split("{" + name + "}").join(vars[name]);
    return text;
  }

  // ── The query the visit arrived with ─────────────────────────
  // A visitor from the app arrives with its request code and origin in the
  // query (campaign links with their tags). The logo and the language links
  // keep the whole query as it is; a language link also keeps the hash the page
  // arrived with when it opens the order form, so the other language opens the
  // same form with the same code. Every part is read from the address and from
  // the link itself.
  if (location.search) {
    const arrivalHash = AcadexOrder.planFromHash(location.hash) ? location.hash : "";
    document.querySelectorAll(".lang-btn[data-lang], .brand").forEach((link) => {
      const hash = link.classList.contains("lang-btn") ? arrivalHash : "";
      link.href = link.pathname + location.search + hash;
    });
  }

  // ── The order dialog ─────────────────────────────────────────
  const dialog = document.getElementById("order-dialog");
  const form = document.getElementById("order-form");

  if (dialog && form) {
    const price = document.getElementById("od-price");
    const errorBox = document.getElementById("od-error");
    const submit = document.getElementById("od-submit");
    const submitLabel = document.getElementById("od-submit-label");
    const nameInput = document.getElementById("od-name");
    const phoneInput = document.getElementById("od-phone");
    const requestCode = AcadexOrder.requestCodeFrom(location.search);
    const source = AcadexOrder.sourceFrom(location.search);
    let sending = false;
    let sent = false;
    let lastReference = "";

    // The request code, once, as one quiet line. Written as text, never as markup.
    const codeLine = document.getElementById("od-rc");
    if (requestCode && codeLine) {
      codeLine.textContent = tr("od_rc", { code: requestCode });
      codeLine.hidden = false;
    }

    const chosenPlan = () => {
      const radio = form.querySelector('input[name="pack"]:checked');
      return AcadexPlans.planKey(radio ? radio.value : "");
    };

    /** The plan in the price line and, for the measurement script, on the dialog. */
    function showPlan(plan) {
      dialog.setAttribute("data-pack", plan);
      price.textContent = tr("od_once", { price: AcadexPlans.priceText(plan) });
    }

    /** One panel shown (not hidden, class active), the two others hidden. */
    function showStep(name) {
      dialog.querySelectorAll("[data-od-step]").forEach((panel) => {
        const shown = panel.getAttribute("data-od-step") === name;
        panel.hidden = !shown;
        panel.classList.toggle("active", shown);
      });
    }

    function clearError() {
      errorBox.classList.remove("show");
      errorBox.textContent = "";
      form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
    }

    function showError(message, field) {
      clearError();
      const input = field ? form.elements[field] : null;
      if (input && input.classList) {
        input.classList.add("invalid");
        input.focus();
      }
      errorBox.textContent = message;
      errorBox.classList.add("show");
    }

    function setBusy(busy) {
      sending = busy;
      submit.disabled = busy;
      submit.classList.toggle("busy", busy);
      submitLabel.textContent = tr(busy ? "od_sending" : "od_submit");
    }

    /** After a received order the form is emptied, so the next visitor of this page starts clean. */
    function forgetSentOrder() {
      if (!sent || sending) return;
      form.reset();
      clearError();
      sent = false;
    }

    function openDialog() {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }

    function openOrder(plan) {
      forgetSentOrder();
      const radio = form.querySelector('input[name="pack"][value="' + plan + '"]');
      if (radio) radio.checked = true;
      showPlan(plan);
      if (!dialog.hasAttribute("open")) {
        showStep("form");
        openDialog();
      }
      (nameInput.value.trim() ? phoneInput : nameInput).focus();
    }

    /**
     * The outcome of a sending (received, or not saved), announced: the panel
     * is shown, its heading takes the focus. A second Escape while sending may
     * have closed the dialog anyway: it is opened again, so the outcome is seen.
     */
    function showOutcome(name) {
      if (!dialog.hasAttribute("open")) openDialog();
      showStep(name);
      const heading = dialog.querySelector('[data-od-step="' + name + '"] h3');
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus();
      }
    }

    /**
     * The fallback's WhatsApp link: the same number, with a message that names the
     * chosen plan and, for a visitor from the app, the request code, so the owner
     * learns both even though the order was not saved.
     */
    function fillFallbackWhatsApp(plan) {
      const link = dialog.querySelector('[data-od-step="fallback"] a[href*="wa.me"]');
      if (!link) return;
      const radio = form.querySelector('input[name="pack"][value="' + plan + '"]');
      const label = radio && radio.parentNode ? radio.parentNode.querySelector(".od-plan-name") : null;
      let message = tr("od_fb_wa", { plan: label ? label.textContent.trim() : plan });
      if (requestCode) message += " " + tr("od_fb_wa_rc", { code: requestCode });
      link.href = link.href.split("?")[0] + "?text=" + encodeURIComponent(message);
    }

    /** The one place that reads the address: at load and when it changes. */
    function followHash() {
      const plan = AcadexOrder.planFromHash(location.hash);
      if (plan) openOrder(plan);
    }

    // Closing leaves the address clean, so the same plan can be opened again by
    // the same link. replaceState does not fire hashchange: nothing reopens.
    function afterClose() {
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
      forgetSentOrder();
    }

    function closeOrder() {
      if (sending) return;
      if (typeof dialog.close === "function" && dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      afterClose();
    }

    dialog.querySelectorAll("[data-od-close]").forEach((button) => button.addEventListener("click", closeOrder));
    // The backdrop closes the form only when the press began on it too: a text
    // selection dragged out of a field and released there must not close it.
    let pressedOnBackdrop = false;
    dialog.addEventListener("mousedown", (event) => { pressedOnBackdrop = event.target === dialog; });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog && pressedOnBackdrop) closeOrder();
      pressedOnBackdrop = false;
    });
    // Escape while sending is refused; every other way of closing ends in afterClose.
    dialog.addEventListener("cancel", (event) => { if (sending) event.preventDefault(); });
    dialog.addEventListener("close", afterClose);
    // Without <dialog> support nothing closes on Escape by itself.
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dialog.hasAttribute("open") && typeof dialog.showModal !== "function") closeOrder();
    });

    form.querySelectorAll('input[name="pack"]').forEach((radio) => radio.addEventListener("change", () => showPlan(chosenPlan())));
    form.addEventListener("input", (event) => {
      if (event.target.classList && event.target.classList.contains("invalid")) clearError();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (sending) return;
      clearError();
      const plan = chosenPlan();
      const name = nameInput.value.trim();
      if (name.length < 2) return showError(tr("od_err_name"), "contact_name");
      const phone = AcadexOrder.phoneFromInput(phoneInput.value);
      if (phone === null) return showError(tr("od_err_phone"), "phone");

      const payload = AcadexOrder.buildOrderPayload({
        pack: plan,
        contactName: name,
        phone: phone,
        amountMinor: AcadexPlans.amountMinor(plan),
        amountText: AcadexPlans.priceText(plan),
        lang: lang,
        website: form.elements.website ? form.elements.website.value : "",
        requestCode: requestCode,
        source: source
      });
      if (!payload) return showError(tr("od_err_phone"), "phone");

      setBusy(true);
      let timer = null;
      let reference = null;
      try {
        // A browser without AbortController sends without a time limit; the button comes back either way.
        const abort = typeof AbortController === "function" ? new AbortController() : null;
        if (abort) timer = setTimeout(() => abort.abort(), 12000);
        const res = await fetch("/api/order-notion", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
          signal: abort ? abort.signal : undefined
        });
        const answer = (await res.json().catch(() => null)) || {};
        if (res.status === 201 && answer.reference) {
          reference = String(answer.reference);
        } else if (res.status === 400 && (answer.field === "contact_name" || answer.field === "phone")) {
          return showError(tr(answer.field === "phone" ? "od_err_phone" : "od_err_name"), answer.field);
        } else if (res.status === 429) {
          return showError(tr("od_err_rate"));
        }
      } catch (e) {
        // The route is offline, too slow (aborted) or unreachable: the fallback panel below.
      } finally {
        clearTimeout(timer);
        setBusy(false);
      }

      if (reference === null) {
        fillFallbackWhatsApp(plan);
        return showOutcome("fallback");
      }
      const confirmation = AcadexOrder.confirmationFor(source);
      lastReference = reference;
      document.getElementById("od-ref").textContent = reference;
      document.getElementById("od-done-note").textContent = tr(confirmation.noteKey);
      document.getElementById("od-done-dl").hidden = !confirmation.download;
      sent = true;
      showOutcome("done");
    });

    // Back to the form from the fallback panel: what was typed is still there.
    document.getElementById("od-fb-retry").addEventListener("click", () => {
      clearError();
      showStep("form");
      nameInput.focus();
    });

    document.getElementById("od-copy").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      try {
        await navigator.clipboard.writeText(lastReference);
        button.textContent = tr("od_copied");
        setTimeout(() => { button.textContent = tr("od_copy"); }, 1800);
      } catch (e) {
        // No clipboard permission: the reference stays on screen to be read.
      }
    });

    // A plan link opens the form without adding a history entry: the back
    // button then leaves the page instead of reopening a closed form.
    document.addEventListener("click", (event) => {
      const link = event.target && event.target.closest ? event.target.closest("[data-order-plan]") : null;
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (typeof history.replaceState !== "function") return;
      event.preventDefault();
      history.replaceState(null, "", link.hash);
      followHash();
    });
    window.addEventListener("hashchange", followHash);
    followHash();
  }

  // ── The installer's version, from the update feed ────────────
  // Only a published build (not alpha, beta or rc) is shown, as "Acadex X.Y".
  (async () => {
    const labels = document.querySelectorAll("[data-version]");
    if (!labels.length) return;
    try {
      const res = await fetch("https://acadex-backup.zglm.workers.dev/updates/latest.yml", { cache: "no-store" });
      if (!res.ok) return;
      const found = /^version:\s*(.+)$/m.exec(await res.text());
      const parts = found ? /^(\d+)\.(\d+)\./.exec(found[1].trim()) : null;
      if (!parts || /alpha|beta|rc/i.test(found[1])) return;
      labels.forEach((label) => {
        label.textContent = "Acadex " + parts[1] + "." + parts[2];
        label.hidden = false;
      });
    } catch (e) {
      // Offline or blocked: the label stays hidden.
    }
  })();

  // ── The hero title names each kind of school in turn ─────────
  // The page holds the plain title (« Toute votre école sur votre PC. »): that
  // is what search engines and screen readers get. The script shows, in its
  // place, the same words with the audience turning (école, centre de soutien…).
  // Each frame of hero_rotate is its lines, split by « / »; the line marked
  // with « * » is the audience, the only words that move. The other lines only
  // change when grammar asks (Toute → Tout, كلها → كله), in place, without
  // motion. Not started for visitors who ask for less motion; paused while the
  // title is off screen or the tab is hidden.
  (() => {
    const title = document.querySelector(".hero-title");
    const marked = tr("hero_rotate").split("|").map((frame) => frame.trim().split(" / "));
    if (!title || reducedMotion || marked.length < 2 || !("IntersectionObserver" in window)) return;
    const nounLine = marked[0].findIndex((text) => text.charAt(0) === "*");
    const frames = marked.map((frame) => frame.map((text) => text.replace(/^\*/, "")));
    const full = title.textContent;
    const lines = frames[0].length;
    if (nounLine < 0 || marked.some((frame) => frame.length !== lines || frame[nounLine].charAt(0) !== "*")) return;
    if (full.indexOf(frames[0].join(" ")) !== 0) return;

    const span = (className, text) => {
      const el = document.createElement("span");
      el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const shown = span("hero-turn");
    shown.setAttribute("aria-hidden", "true");
    // One row per line; in a row, one item per distinct text, all in the same cell.
    const rows = [];
    for (let line = 0; line < lines; line += 1) {
      const row = span("hero-rot " + (line === nounLine ? "hero-rot-noun" : "hero-rot-still"));
      const items = new Map();
      for (const frame of frames) {
        if (!items.has(frame[line])) items.set(frame[line], row.appendChild(span("hero-rot-item", frame[line])));
      }
      items.get(frames[0][line]).classList.add("is-on");
      rows.push({ items, row });
      shown.appendChild(row);
    }
    const rest = full.slice(frames[0].join(" ").length).trim();
    if (rest) shown.appendChild(span("hero-rest", rest));
    title.replaceChildren(span("sr-only", full), shown);

    let at = 0;
    let timer = 0;
    let onScreen = false;
    const step = () => {
      const next = (at + 1) % frames.length;
      rows.forEach(({ items }, line) => {
        const from = items.get(frames[at][line]);
        const to = items.get(frames[next][line]);
        if (from === to) return;
        if (line !== nounLine) {
          // Grammar only: swapped in place while the audience crosses over.
          setTimeout(() => { from.classList.remove("is-on"); to.classList.add("is-on"); }, 275);
          return;
        }
        from.classList.remove("is-on");
        from.classList.add("is-off");
        setTimeout(() => from.classList.remove("is-off"), 700);
        to.classList.add("is-on");
      });
      at = next;
    };
    const run = () => {
      const wanted = onScreen && !document.hidden;
      if (wanted && !timer) timer = setInterval(step, 2600);
      if (!wanted && timer) { clearInterval(timer); timer = 0; }
    };
    new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; run(); }).observe(title);
    document.addEventListener("visibilitychange", run);
  })();

  // ── Reveal on scroll ─────────────────────────────────────────
  // Only what is below the fold is hidden (class pre), then shown as it scrolls
  // into view; the first section and anything already passed never move. Not
  // started at all for visitors who ask for less motion.
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        if (entry.isIntersecting) {
          if (el.classList.contains("pre")) el.classList.add("in");
          observer.unobserve(el);
        } else if (entry.boundingClientRect.top > 0 || (entry.boundingClientRect.width === 0 && entry.boundingClientRect.height === 0)) {
          el.classList.add("pre");
        } else {
          observer.unobserve(el);
        }
      });
    }, { threshold: 0, rootMargin: "0px 0px -10% 0px" });
    document.querySelectorAll("main section:not(.hero)").forEach((el) => {
      el.classList.add("reveal");
      observer.observe(el);
    });
  }
})();
