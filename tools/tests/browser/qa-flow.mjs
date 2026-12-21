/* Swift Annexation against somebody who turns up.

   The upgrade lets a march carry a claim, and the whole question is
   whether that claim still goes through the ordinary machinery: an
   enemy marching into the same region must break it and send the
   two of them to a battle, exactly as a claim made by holding would.
   That lives in the reveal, so it can only be tested by running one.

   What the placement pickers refuse is tested in qa-place. */
import { chromium } from "playwright";
import { clickWhenReady } from "./_wait.mjs";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaflow";

const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};
/* Waiting on a condition rather than on a stopwatch: the database is
   remote, and a fixed sleep that passes on its own fails in a suite. */
const until = async (what, fn, ms = 12000) => {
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

const load = async () => {
  if (!p.url().includes(CODE)) await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
  else await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForTimeout(2600);
  if (await p.locator("text=Who's playing on this device?").count()) {
    await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
    await p.waitForTimeout(900);
  }
};
/* Opening the chest, not toggling it: calling this twice used to
   close it again and the next button was simply not there. */
/* The chest opens over the whole screen now, so it has to be shut
   again before anything behind it can be clicked. */
const chest = async () => {
  if (await p.locator("text=Permanent upgrades").count()) return;
  const h = p.locator("button").filter({ hasText: /campaign points/ }).first();
  await clickWhenReady(p, h, "the campaign points button in the top bar");
  await p.waitForTimeout(900);
};
const shutChest = async () => {
  const c = p.locator(".fixed.inset-0 button").filter({ hasText: /^Close$/ }).first();
  if (await c.count()) { await c.click(); await p.waitForTimeout(700); }
};
/* Dispatched at the element: a positional click lands on the side
   panel for any province whose centre sits under it. */
const clickRegion = async (id) => {
  const el = p.locator(`[aria-label*="${nameOf(id)}"]`).first();
  await el.evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await p.waitForTimeout(1500);
};

// ---- a claim made on the march, contested ---------------------------
stage = "contested annexation";
await seed({
  round: 5,
  capitals: { [OLI]: "t-lyonesse", [JOSH]: "t-averland-stirland" },
  ownership: { "t-lyonesse": OLI, "t-averland-stirland": JOSH },
  armies: { [OLI]: "t-couronne-gisoreux", [JOSH]: "t-athel-loren" },
  // everyone else holds; Oli and Josh both march on Bretonnia (South)
  turn: {
    running: true, index: 0, reveal: null, battles: [], claims: {},
    orders: Object.fromEntries(G.slice(2).map((g) => [g, { to: null }])),
  },
  effects: {}, idle: {}, boost: {}, forts: {}, roads: {}, harbours: {},
  points: {}, upgrades: { [OLI]: [{ id: "annex", round: 1 }] },
});
await load();
await clickRegion("t-couronne-gisoreux");
/* The claim panel renders its provinces disabled for a moment while it
   works out which are reachable. Alone that is too quick to see; with
   the whole suite running on two cores it is not. */
const pickProvince = async (name) => {
  /* The roads out are behind the March button now: the panel opens on
     the three orders and shows a list only once one is chosen. */
  const march = p.locator("button").filter({ hasText: /^March$/ }).first();
  if (await march.count()) { await march.click().catch(() => {}); await p.waitForTimeout(600); }
  const btn = p.locator("button").filter({ hasText: name }).first();
  for (let i = 0; i < 40; i++) {
    if (await btn.count() && !(await btn.isDisabled())) break;
    await p.waitForTimeout(250);
  }
  await btn.click();
};
await pickProvince("Bretonnia (South)");
await p.waitForTimeout(800);
/* Two steps now: the dialog sets the order down, and Confirm Order in
   the top bar is what actually sends it. qa-order tests the pair; here
   we only need the order to land, so go through both. */
await p.locator("button").filter({ hasText: /^Set the order$/ }).first().click();
await p.waitForTimeout(900);
await p.locator("button").filter({ hasText: /^Confirm Order$/ }).first().click();
await p.waitForTimeout(1500);
const claimed = await until("the claim to land", async () =>
  ((await read()).turn || {}).claims?.[OLI] || null);
ok("the annexing march registers a claim", !!claimed, JSON.stringify(claimed || {}));

// Josh marches into the same region, which should break it
/* Josh marches on the same province. index is set to -1 as giveOrder
   would have, meaning nobody is still to order — otherwise the panel
   goes on waiting for him and never offers the reveal. */
const mid2 = await read();
await seed({
  turn: { ...(mid2.turn || {}), index: -1,
          orders: { ...((mid2.turn || {}).orders || {}), [JOSH]: { to: "t-bretonnia-south" } } },
});
await until("Josh's order to land", async () =>
  !!(((await read()).turn || {}).orders || {})[JOSH]);
await load();
const rev = p.locator("button").filter({ hasText: /^Reveal the round$/ }).first();
const ready = await until("the reveal button", async () => (await rev.count()) > 0);
ok("the round can be revealed", !!ready);
if (ready) await rev.click();
/* Wait for the reveal to reach the database rather than guessing. */
const after = (await until("the reveal", async () => {
  const c = await read();
  return ((c.turn || {}).battles || []).length ? c : null;
})) || (await read());
ok("the contested region did not change hands",
   (after.ownership || {})["t-bretonnia-south"] === undefined,
   String((after.ownership || {})["t-bretonnia-south"]));
ok("a battle was called there instead",
   ((after.turn || {}).battles || []).some((x) => x.region === "t-bretonnia-south"),
   `${((after.turn || {}).battles || []).length} battle(s)`);
ok("and both armies are in it",
   (((after.turn || {}).battles || []).find((x) => x.region === "t-bretonnia-south")?.generals || []).length === 2);

/* ---- forcing a march, leg by leg -----------------------------------

   The app used to work the way through out for you, and sometimes sent
   an army by a road its general never meant to take. The road is what
   decides whether an army is caught now, so the general picks both
   legs himself. */
await seed({
  round: 2,
  armies: { [OLI]: "t-lyonesse" },
  turn: {
    running: true, index: 0, reveal: null, battles: [], claims: {},
    orders: Object.fromEntries(G.slice(1).map((g) => [g, { to: null }])),
  },
  effects: {}, idle: {},
});
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia/ }).first().click().catch(() => {});
  await p.waitForTimeout(1500);
}
await p.locator('[aria-label^="Lyonesse,"]').first()
  .evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
await p.waitForTimeout(1800);

const press = async (re, ms = 9000) => {
  const q = p.locator("button").filter({ hasText: re }).first();
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await q.count()) { try { await q.evaluate((el) => el.click()); return true; } catch {} }
    await p.waitForTimeout(250);
  }
  return false;
};
const body2 = async () => (await p.locator("body").innerText()).replace(/\s+/g, " ");

let t2 = await body2();
ok("three orders are offered", /Hold|Claim/.test(t2) && /March/.test(t2) && /Forced March/.test(t2));
ok("no roads are listed until one is chosen", !/March to/.test(t2) && !/First, where does it go/.test(t2));

ok("March shows the roads out", await press(/^March$/) && /March to/.test(await body2()));

ok("Forced March asks for the first leg", await press(/^Forced March$/));
t2 = await body2();
ok("...by name", /First, where does it go\?/.test(t2), (t2.match(/First[^?]{0,30}\?/) || ["none"])[0]);

/* The neighbours of Lyonesse, read off the campaign rather than typed
   in here. */
const nb = (id) => (base.routes || [])
  .filter((r) => r.a === id || r.b === id).map((r) => (r.a === id ? r.b : r.a));
const tname = (id) => (base.territories.find((x) => x.id === id) || {}).name || id;
const firstLegs = nb("t-lyonesse").map(tname);
ok("every road out is offered as a first leg",
   firstLegs.every((n) => t2.includes(n)), firstLegs.join(", "));

ok("choosing one asks where it goes on to", await press(/^Bilbali & Novareno/));
t2 = await body2();
ok("...naming the region it goes through", /Through Bilbali & Novareno/.test(t2));
ok("...and the way back home is not on offer", !/Then, from there[\s\S]{0,500}?Lyonesse/.test(t2));
const onward = nb("t-bilbali-novareno").filter((x) => x !== "t-lyonesse").map(tname);
ok("every road on from there is offered", onward.every((n) => t2.includes(n)), onward.join(", "));

ok("there is a way back to the first leg", await press(/another first leg/));
t2 = await body2();
ok("...which asks for it again", /First, where does it go\?/.test(t2));

/* And the order that is finally sent carries the way through, so the
   reveal does not have to guess it. */
await press(/^Bilbali & Novareno/);
await p.waitForTimeout(900);
ok("picking the second leg prices the whole march", await press(/^Estalia/));
await p.waitForTimeout(1400);
t2 = await body2();
ok("...as a forced march", /You are forcing a march to/.test(t2),
   (t2.match(/You are forcing a march to [^.|]{0,60}/) || ["none"])[0]);
ok("...through the region that was chosen", /through Bilbali & Novareno/i.test(t2));

await press(/^Set the order$/);
await p.waitForTimeout(900);
await press(/^Confirm Order$/);
await p.waitForTimeout(2000);
const sent = ((await read()).turn || {}).orders || {};
ok("the order records the way through",
   sent[OLI] && sent[OLI].to === "t-estalia" && sent[OLI].via === "t-bilbali-novareno",
   JSON.stringify(sent[OLI] || {}));

await b.close();
if (errs.length) { console.log("\npage errors:\n" + errs.join("\n")); bad += errs.length; }
console.log(bad ? `\n${bad} FAILED` : "\nflows: all good");
process.exit(bad ? 1 : 0);
