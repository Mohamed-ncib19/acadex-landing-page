const test = require("node:test");
const assert = require("node:assert/strict");

const handler = require("../api/order-notion.js");

// A stand-in for Notion: answers the two calls the endpoint makes, and counts them.
function fakeNotion({ saveOk = true, properties = { Nom: { type: "title" }, Téléphone: { type: "phone_number" }, Pack: { type: "select" } } } = {}) {
  const calls = [];
  const fetchStub = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || "GET", body: options.body });
    const isSave = String(url).endsWith("/v1/pages");
    const ok = isSave ? saveOk : true;
    const data = isSave
      ? (saveOk ? { id: "page" } : { object: "error", status: 400, code: "validation_error", message: "Secret column is not a property that exists." })
      : { properties };
    return { ok, status: ok ? 200 : 400, json: async () => data };
  };
  return { calls, fetchStub };
}

function call(body, { ip = "203.0.113.1", method = "POST", headers = {} } = {}) {
  const req = { method, headers: { "x-real-ip": ip, ...headers }, body };
  const res = {
    statusCode: 0,
    headers: {},
    text: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(text) { this.text = text || ""; },
  };
  return handler(req, res).then(() => ({ status: res.statusCode, headers: res.headers, body: res.text ? JSON.parse(res.text) : null }));
}

const order = (extra = {}) => ({
  pack: "plus",
  billing: "once",
  school_name: "École Les Jasmins",
  contact_name: "École Les Jasmins",
  phone: "+21612345678",
  country: "TN",
  currency: "TND",
  amount_minor: 249000,
  lang: "fr",
  website: "",
  amount_text: "249 DT",
  ...extra,
});

async function withNotion(options, run) {
  const realFetch = global.fetch;
  const realToken = process.env.NOTION_API_KEY;
  const realError = console.error;
  const notion = fakeNotion(options);
  const logged = [];
  global.fetch = notion.fetchStub;
  process.env.NOTION_API_KEY = "test-token";
  console.error = (...args) => logged.push(args.join(" "));
  try {
    await run(notion, logged);
  } finally {
    global.fetch = realFetch;
    console.error = realError;
    if (realToken === undefined) delete process.env.NOTION_API_KEY; else process.env.NOTION_API_KEY = realToken;
  }
}

test("a normal request is saved and answered with a reference", async () => {
  await withNotion({}, async (notion) => {
    const answer = await call(order(), { ip: "203.0.113.10" });
    assert.equal(answer.status, 201);
    assert.match(answer.body.reference, /^ACX-O-[2-9A-Z]{6}$/);
    const save = notion.calls.find((entry) => entry.url.endsWith("/v1/pages"));
    assert.ok(save, "the request must reach Notion");
    assert.ok(save.body.includes("École Les Jasmins") && save.body.includes("+21612345678"));
  });
});

test("a filled trap field is refused and nothing is saved", async () => {
  await withNotion({}, async (notion) => {
    const answer = await call(order({ website: "http://spam.example" }), { ip: "203.0.113.11" });
    assert.equal(answer.status, 400);
    assert.equal(answer.body.field, undefined, "the answer must not point at a field of the form");
    assert.equal(notion.calls.length, 0, "nothing may be sent to Notion");
  });
});

test("an oversized request is refused before anything else", async () => {
  await withNotion({}, async (notion) => {
    const padded = await call(order({ contact_name: "x".repeat(6000) }), { ip: "203.0.113.12" });
    assert.equal(padded.status, 413);
    const declared = await call(order(), { ip: "203.0.113.12", headers: { "content-length": "50000" } });
    assert.equal(declared.status, 413);
    assert.equal(notion.calls.length, 0);
  });
});

test("one visitor is capped at five saved requests a minute; another visitor is not affected", async () => {
  await withNotion({}, async () => {
    for (let i = 0; i < 5; i += 1) assert.equal((await call(order(), { ip: "203.0.113.13" })).status, 201, `request ${i + 1}`);
    const sixth = await call(order(), { ip: "203.0.113.13" });
    assert.equal(sixth.status, 429);
    assert.ok(Number(sixth.headers["retry-after"]) >= 1 && Number(sixth.headers["retry-after"]) <= 60);
    assert.equal((await call(order(), { ip: "203.0.113.14" })).status, 201);
  });
});

test("a typing mistake is not counted against the visitor", async () => {
  await withNotion({}, async () => {
    for (let i = 0; i < 8; i += 1) {
      const answer = await call(order({ phone: "12345" }), { ip: "203.0.113.15" });
      assert.equal(answer.status, 400);
      assert.equal(answer.body.field, "phone");
    }
    assert.equal((await call(order(), { ip: "203.0.113.15" })).status, 201);
  });
});

test("when Notion refuses, its answer goes to the log and not to the browser", async () => {
  await withNotion({ saveOk: false }, async (notion, logged) => {
    const answer = await call(order(), { ip: "203.0.113.16" });
    assert.equal(answer.status, 502);
    assert.deepEqual(answer.body, { ok: false, error: "Notion save failed" });
    assert.ok(logged.some((line) => line.includes("validation_error")), "the reason must be logged for the owner");
    assert.ok(!logged.join(" ").includes("+21612345678"), "the log must not carry the visitor's phone");
  });
});

test("the endpoint still refuses other methods and a missing configuration", async () => {
  await withNotion({}, async () => {
    assert.equal((await call(order(), { method: "GET", ip: "203.0.113.17" })).status, 405);
    delete process.env.NOTION_API_KEY;
    assert.equal((await call(order(), { ip: "203.0.113.17" })).status, 503);
  });
});

const RC = "ACX-R-7K2MQ-0P9TZ-4HX1B-C3D";
const saved = (notion) => JSON.parse(notion.calls.find((entry) => entry.url.endsWith("/v1/pages")).body);
const pageText = (body) => body.children[0].callout.rich_text[0].text.content;

test("an order from the app stores the request code in the table's own column, and in the page's text", async () => {
  const properties = { Nom: { type: "title" }, Téléphone: { type: "phone_number" }, Pack: { type: "select" }, "Code de demande": { type: "rich_text" } };
  await withNotion({ properties }, async (notion) => {
    const answer = await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.31" });
    assert.equal(answer.status, 201);
    const body = saved(notion);
    assert.deepEqual(body.properties["Code de demande"], { rich_text: [{ text: { content: RC } }] });
    assert.ok(pageText(body).includes(`• Code de demande : ${RC}`));
    assert.ok(pageText(body).includes("• Origine : application"));
  });
});

test("a table with no column for it still receives the request code, in the page's text", async () => {
  await withNotion({}, async (notion) => {
    await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.32" });
    const body = saved(notion);
    assert.equal(Object.keys(body.properties).some((name) => /code|demande|request/i.test(name)), false);
    assert.ok(pageText(body).includes(`• Code de demande : ${RC}`));
  });
});

test("the column of the activation code never receives the request code", async () => {
  const properties = { Nom: { type: "title" }, Téléphone: { type: "phone_number" }, Pack: { type: "select" }, "Code d'activation": { type: "rich_text" }, "Référence": { type: "rich_text" } };
  await withNotion({ properties }, async (notion) => {
    await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.33" });
    const body = saved(notion);
    assert.equal(body.properties["Code d'activation"], undefined);
    assert.match(body.properties["Référence"].rich_text[0].text.content, /^ACX-O-/);
    assert.ok(pageText(body).includes(RC));
  });
});

test("a damaged request code is dropped and the order is still saved", async () => {
  await withNotion({}, async (notion) => {
    for (const [i, code] of ["<script>alert(1)</script>", "A".repeat(2000), "ACX-A-7K2MQ-0P9TZ-4HX1B-C3D", 42, { a: 1 }].entries()) {
      const answer = await call(order({ request_code: code, source: "app" }), { ip: `203.0.113.${40 + i}` });
      assert.equal(answer.status, 201);
    }
    for (const entry of notion.calls.filter((c) => c.url.endsWith("/v1/pages"))) {
      assert.equal(/Code de demande|script|AAAAAAAA/.test(entry.body), false);
    }
  });
});

test("an order from the site says so and carries no code line", async () => {
  await withNotion({}, async (notion) => {
    await call(order(), { ip: "203.0.113.50" });
    await call(order({ source: "<b>" }), { ip: "203.0.113.51" });
    for (const entry of notion.calls.filter((c) => c.url.endsWith("/v1/pages"))) {
      const text = pageText(JSON.parse(entry.body));
      assert.ok(text.includes("• Origine : site"));
      assert.equal(text.includes("Code de demande"), false);
    }
  });
});

test("the route and the page check the request code with the same pattern", () => {
  assert.equal(handler.RC_PATTERN.source, require("../assets/order.js").RC_PATTERN.source);
});

const base = { Nom: { type: "title" }, Téléphone: { type: "phone_number" }, Pack: { type: "select" } };

test("the request-code column wins over a column that merely has \"code\" in its name, whatever the order", async () => {
  const properties = { ...base, "Code postal": { type: "rich_text" }, "Code de demande": { type: "rich_text" } };
  await withNotion({ properties }, async (notion) => {
    await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.60" });
    const body = saved(notion);
    assert.deepEqual(body.properties["Code de demande"], { rich_text: [{ text: { content: RC } }] });
    assert.equal(body.properties["Code postal"], undefined);
  });
});

test("a column named « Code poste » receives the request code; a postal-code column does not", async () => {
  for (const [i, [name, takes]] of [["Code poste", true], ["Code postal", false]].entries()) {
    const properties = { ...base, [name]: { type: "rich_text" } };
    await withNotion({ properties }, async (notion) => {
      await call(order({ request_code: RC, source: "app" }), { ip: `203.0.113.${64 + i}` });
      const body = saved(notion);
      if (takes) assert.deepEqual(body.properties[name], { rich_text: [{ text: { content: RC } }] }, name);
      else assert.equal(body.properties[name], undefined, name);
      assert.ok(pageText(body).includes(RC));
    });
  }
});

test("a date or status column about the request is not taken", async () => {
  const properties = { ...base, "Date de la demande": { type: "date" }, "Statut de la demande": { type: "select" } };
  await withNotion({ properties }, async (notion) => {
    const answer = await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.61" });
    assert.equal(answer.status, 201);
    const body = saved(notion);
    assert.ok(body.properties["Date de la demande"].date.start);
    assert.deepEqual(body.properties["Statut de la demande"], { select: { name: "Nouveau" } });
    assert.equal(JSON.stringify(body.properties).includes(RC), false);
    assert.ok(pageText(body).includes(RC));
  });
});

test("a licence or key column never receives the request code", async () => {
  const properties = { ...base, "Code licence": { type: "rich_text" }, "Clé": { type: "rich_text" } };
  await withNotion({ properties }, async (notion) => {
    await call(order({ request_code: RC, source: "app" }), { ip: "203.0.113.62" });
    const body = saved(notion);
    assert.equal(body.properties["Code licence"], undefined);
    assert.equal(body.properties["Clé"], undefined);
    assert.ok(pageText(body).includes(RC));
  });
});

test("a valid code typed in lower case or with spaces around is stored in canonical form", async () => {
  await withNotion({}, async (notion) => {
    await call(order({ request_code: "  acx-r-7k2mq-0p9tz-4hx1b-c3d ", source: "app" }), { ip: "203.0.113.63" });
    assert.ok(pageText(saved(notion)).includes(`• Code de demande : ${RC}`));
  });
});
