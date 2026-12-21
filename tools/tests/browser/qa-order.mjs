/* Taking a move back before it is sent.

   An order used to go to the table the moment the march dialog was
   answered, and there was no way back from it. Now the dialog only
   sets the order down: it waits, visible to its author and nobody
   else, until Confirm Order in the top bar sends it.

   The whole value of that is in what is NOT written. So the test that
   matters is not whether the button appears — it is whether the shared
   campaign is still empty while an order is sitting on somebody's
   screen. Reading the database directly is the only way to see that;
   the screen would look the same either way.

   Four things, in order:
     1. setting an order writes nothing to the campaign
     2. taking it back leaves nothing behind
     3. a second draft replaces the first rather than queueing
     4. Confirm Order is what sends it, and then it is sealed */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaorder";
const PORT = process.env.QA_PORT || "8903";

const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};
const until = async (fn, ms = 12000) => {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) return null;
    await new Promise((r) => setTimeout(r, 400));
  }
};
const seed = async (state) => {
  const c = await read();
  Object.assign(c, state, { updatedAt: Date.now() });
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify(c)),
  });
};

const base = await read();
const G = base.generals.map((g) => g.id);
const [OLI, JOSH] = G;
const nameOf = (id) => base.territories.find((t) => t.id === id)?.name || id;

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1480, height: 1050 } });
const errs = [];
let stage = "";
p.on("pageerror", (e) => errs.push(`${stage}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(`${stage}: ${m.text()}`); });

/* Everyone but Oli has already ordered, so the round is waiting on him
   alone and nothing else can move underneath the test. */
stage = "setup";
await seed({
  round: 6,
  capitals: { [OLI]: "t-couronne-gisoreux", [JOSH]: "t-athel-loren" },
  ownership: { "t-couronne-gisoreux": OLI, "t-athel-loren": JOSH },
  armies: { [OLI]: "t-couronne-gisoreux", [JOSH]: "t-athel-loren" },
  turn: {
    running: true, index: 0, reveal: null, battles: [], claims: {},
    orders: Object.fromEntries(G.slice(1).map((g) => [g, { to: null }])),
  },
  effects: {}, idle: {}, forts: {}, roads: {}, harbours: {}, upgrades: {},
  /* Cleared, because the log is what the "nobody has been told" check
     reads: left alone, a previous run's confirmed order is still in it
     and the check fails on a campaign that is in fact clean. */
  log: [],
});

await p.goto(`http://localhost:${PORT}/#${CODE}`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1000);
}

const clickRegion = async (id) => {
  const el = p.locator(`[aria-label*="${nameOf(id)}"]`).first();
  await el.evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await p.waitForTimeout(1400);
};
const pickProvince = async (name) => {
  /* The panel opens on the three orders — Hold, March, Forced March —
     and lists the roads out only once March is chosen. */
  const march = p.locator("button").filter({ hasText: /^March$/ }).first();
  if (await march.count()) { await march.click().catch(() => {}); await p.waitForTimeout(600); }
  const btn = p.locator("button").filter({ hasText: name }).first();
  for (let i = 0; i < 40; i++) {
    if ((await btn.count()) && !(await btn.isDisabled())) break;
    await p.waitForTimeout(250);
  }
  await btn.click();
  await p.waitForTimeout(800);
};
const setOrder = async (province) => {
  await clickRegion("t-couronne-gisoreux");
  await pickProvince(province);
  await p.locator("button").filter({ hasText: /^Set the order$/ }).first().click();
  await p.waitForTimeout(1000);
};
const confirmBtn = () => p.locator("button").filter({ hasText: /^Confirm Order$/ }).first();
const takeBackBtn = () => p.locator("button[aria-label='Take back the order']").first();
const orderOf = async (gid) => (((await read()).turn || {}).orders || {})[gid];

// ---- 1. an order set down is not an order sent -----------------------
stage = "setting";
await setOrder("Bretonnia (South)");

ok("the dialog closes once the order is set",
   (await p.locator("button").filter({ hasText: /^Set the order$/ }).count()) === 0);
/* Reported, not thrown: if the button is missing the rest of the file
   has nothing to say, and a suite that crashes here tells you less
   than one that fails here and carries on. */
const showing = (await confirmBtn().count()) === 1;
ok("Confirm Order appears", showing);
if (!showing) {
  console.log("\nno order is waiting — the rest of this file has nothing to test");
  ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
  await b.close();
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
const held = await confirmBtn().getAttribute("aria-label");
ok("it names the order it is holding", /March on /.test(held || ""), held);
ok("a take-back appears beside it", (await takeBackBtn().count()) === 1);

/* The point of the whole feature. Give the write a fair chance to
   show up before declaring that it did not. */
const leaked = await until(async () => await orderOf(OLI), 3500);
ok("NOTHING is written to the campaign while it waits", !leaked,
   leaked ? `leaked ${JSON.stringify(leaked)}` : "campaign still clean");

/* And the other players learn nothing either: the log is how the table
   finds out that somebody has ordered. */
const logged = ((await read()).log || []).some((e) => /has given their orders/.test(e.text || ""));
ok("the table is told nothing", !logged);

// ---- 2. taking it back leaves nothing behind -------------------------
stage = "take back";
await takeBackBtn().click();
await p.waitForTimeout(900);
ok("Confirm Order goes away", (await confirmBtn().count()) === 0);
ok("the take-back goes with it", (await takeBackBtn().count()) === 0);
ok("still nothing in the campaign", !(await orderOf(OLI)));

// ---- 3. a second draft replaces the first ----------------------------
stage = "replacing";
await setOrder("Bretonnia (South)");
const first = await confirmBtn().getAttribute("aria-label");
await setOrder("Lyonesse");
const second = await confirmBtn().getAttribute("aria-label");
ok("only ever one order waiting", (await confirmBtn().count()) === 1);
ok("choosing again replaces the first", first !== second, `${first} → ${second}`);
ok("and still nothing sent", !(await orderOf(OLI)));

// ---- 4. Confirm Order is what sends it -------------------------------
stage = "confirming";
await confirmBtn().click();
const landed = await until(async () => await orderOf(OLI));
ok("Confirm Order sends it", !!landed, JSON.stringify(landed || {}));
ok("it sends the order that was showing, not the one replaced",
   landed && landed.to === "t-lyonesse", JSON.stringify(landed || {}));
await p.waitForTimeout(900);
ok("the button clears once sent", (await confirmBtn().count()) === 0);
ok("the table is told now",
   ((await read()).log || []).some((e) => /has given their orders/.test(e.text || "")));

/* Sealed: a confirmed order is not a draft, and there is no way back
   to it from the bar. */
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2600);
ok("no take-back for an order already sent", (await confirmBtn().count()) === 0);

// ---- a draft does not outlive its round ------------------------------
stage = "stale draft";
await seed({
  turn: {
    running: true, index: 0, reveal: null, battles: [], claims: {},
    orders: Object.fromEntries(G.slice(1).map((g) => [g, { to: null }])),
  },
});
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2600);
await setOrder("Bretonnia (South)");
ok("an order is waiting again", (await confirmBtn().count()) === 1);
/* The host reveals while it is still sitting there. Confirming into a
   revealed round would write an order for a round already played. */
await seed({ turn: { ...((await read()).turn || {}), reveal: { at: Date.now() } } });
const gone = await until(async () => (await confirmBtn().count()) === 0);
ok("a draft is dropped when the round is revealed under it", !!gone);
ok("and it cannot be confirmed into the revealed round", !(await orderOf(OLI)));

// ---- and it has to be reachable on a phone --------------------------
/* Everyone plays on their own phone, and at phone width the round
   panel takes the whole screen — so the buttons live inside it, under
   its header, which is also where the order was chosen. Fold the panel
   and there is nowhere in it to put them, so they go back to being
   pinned over the corner. Being drawn is not enough either way: the
   button has to be the thing under the finger, and pressing it has to
   send the order. */
stage = "on a phone";
await seed({
  turn: {
    running: true, index: 0, reveal: null, battles: [], claims: {},
    orders: Object.fromEntries(G.slice(1).map((g) => [g, { to: null }])),
  },
  log: [],
});
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
await setOrder("Bretonnia (South)");
await p.setViewportSize({ width: 430, height: 900 });
await p.waitForTimeout(1500);
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(500);

ok("Confirm Order is on the screen at phone width",
   (await confirmBtn().count()) === 1);

/* The header is what the floating version used to cover, so read it
   back whole. */
const headerOf = () => p.evaluate(() => {
  const n = [...document.querySelectorAll("span")]
    .find((x) => /^Round \d/.test((x.textContent || "").trim()));
  if (!n) return null;
  const r = n.getBoundingClientRect();
  return { text: n.textContent.replace(/\s+/g, " ").trim(), bottom: r.bottom };
});
const head = await headerOf();
ok("the panel's header is not covered by it", !!head && /in play/.test(head.text),
   head ? head.text : "no header");

let box = await confirmBtn().boundingBox();
ok("it sits under that header, inside the panel",
   !!box && !!head && box.y >= head.bottom - 2,
   JSON.stringify({ button: box, headerBottom: head && head.bottom }));

const onTop = () => p.evaluate(() => {
  const el = [...document.querySelectorAll("button")].find((n) => n.textContent.trim() === "Confirm Order");
  if (!el) return "missing";
  const r = el.getBoundingClientRect();
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return el === top || el.contains(top) ? "on top" : "buried";
});
let hit = await onTop();
ok("and it is the thing under the finger", hit === "on top", hit);

/* Folded shut, it comes back out to the corner — otherwise folding the
   panel to see the map would hide the only way to send the order. */
await p.locator('button[aria-label="Toggle campaign panel"]').first().evaluate((e) => e.click());
await p.waitForTimeout(1300);
ok("folding the panel does not take it away", (await confirmBtn().count()) === 1);
box = await confirmBtn().boundingBox();
ok("...it is pinned over the top right corner instead",
   !!box && box.y < 70 && box.x + box.width > 430 - 30, JSON.stringify(box));
hit = await onTop();
ok("...and still the thing under the finger", hit === "on top", hit);

/* The proof that it works, not just that it is drawn. */
await confirmBtn().click();
const sentFromPhone = await until(async () => await orderOf(OLI));
ok("pressing it on a phone sends the order", !!sentFromPhone,
   JSON.stringify(sentFromPhone || {}));

ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nall good");
process.exit(bad ? 1 : 0);
