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
  if (await p.locator("text=Raised for good").count()) return;
  const h = p.locator("text=/^War chest$/").first();
  await clickWhenReady(p, h, "the war chest");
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

/* ---- forcing a march, from the panel -------------------------------

   Two regions in one round was lit on the map in amber and mentioned
   nowhere else, so a player choosing a move from the panel could only
   ever go one space and had no way to know otherwise. It is listed
   now, under the ordinary roads. */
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

const body2 = (await p.locator("body").innerText()).replace(/\s+/g, " ");
ok("the panel is offering this army's moves", /March to/.test(body2));

/* The map lights them in amber; the panel must list exactly those. */
const amber = await p.evaluate(() => {
  const out = new Set();
  document.querySelectorAll("path").forEach((n) => {
    if ((n.getAttribute("stroke") || "").toLowerCase() === "#d0a04a") {
      const l = (n.getAttribute("aria-label") || "").split(",")[0];
      if (l) out.add(l);
    }
  });
  return [...out];
});
ok("the map lights some two-region marches", amber.length > 0, `${amber.length} lit`);
ok("and the panel offers forcing the march", /Force the march/.test(body2));
ok("...saying what it costs", /going of both legs counts/.test(body2));

const listedAll = amber.every((n) => body2.includes(n));
ok("every region the map lights is in the list too", listedAll,
   amber.filter((n) => !body2.includes(n)).join(", ") || "all listed");
ok("...each naming the region it goes through", /through [A-Z]/.test(body2));

/* And it has to actually start the march, not merely read well. */
const force = p.locator("button").filter({ hasText: new RegExp(`^${amber[0]}`) }).last();
await force.click();
await p.waitForTimeout(1700);
const dlg = (await p.locator("body").innerText()).replace(/\s+/g, " ");
ok("pressing one opens the forced march", /You are forcing a march to/.test(dlg),
   (dlg.match(/You are forcing a march to [^.|]{0,50}/) || ["none"])[0]);
ok("...and it is the one that was pressed", dlg.includes(amber[0]), amber[0]);

await b.close();
if (errs.length) { console.log("\npage errors:\n" + errs.join("\n")); bad += errs.length; }
console.log(bad ? `\n${bad} FAILED` : "\nflows: all good");
process.exit(bad ? 1 : 0);
