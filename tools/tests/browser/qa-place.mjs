/* The three placed upgrades, and what the pickers refuse.

   Road, fort and harbour all put something permanent on the map, so
   the refusals matter as much as the placements: a fort in somebody
   else's province or a harbour between two regions already joined
   would each waste twenty-odd points with no way back. */
import { chromium } from "playwright";
import { clickWhenReady } from "./_wait.mjs";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaplace";

const read = async () => {
  const r = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof r === "string" ? JSON.parse(r) : r;
};
const seed = async (st) => {
  const c = await read();
  Object.assign(c, st, { updatedAt: Date.now() });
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

await seed({
  round: 5,
  capitals: { [OLI]: "t-lyonesse" },
  ownership: {
    "t-lyonesse": OLI, "t-couronne-gisoreux": OLI, "t-estalia": OLI,
    "t-middenland-talabecland": OLI, "t-averland-stirland": JOSH,
  },
  armies: { [OLI]: "t-lyonesse", [JOSH]: "t-averland-stirland" },
  turn: { running: false, reveal: null, orders: {}, battles: [], claims: {} },
  effects: {}, idle: {}, boost: {}, forts: {}, roads: {}, harbours: {},
  points: { [OLI]: 200 },
  upgrades: { [OLI]: ["fort", "harbour", "road"].map((id) => ({ id, round: 1 })) },
});

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1480, height: 1050 } });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(m.text()); });

await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2600);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(900);
}
await clickWhenReady(p, p.locator("button").filter({ hasText: /campaign points/ }).first(), "the campaign points button in the top bar");
await p.waitForTimeout(800);

const body = () => p.innerText("body");
/* Clicks are dispatched straight at the region's path rather than
   aimed at a point on screen: half these provinces have their centre
   under the open side panel, and a positional click lands on the
   panel instead. Writes go to the database, so leave time to land. */
const region = async (id) => {
  const el = p.locator(`[aria-label*="${nameOf(id)}"]`).first();
  if (!(await el.count())) throw new Error(`no region on the map for ${nameOf(id)}`);
  await el.evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await p.waitForTimeout(1800);
};
const buy = async (label) => {
  await p.locator("button").filter({ hasText: label }).first().click();
  await p.waitForTimeout(1200);
};

// ---- the fort ---------------------------------------------------------
await buy("A Fort Raised");
ok("the fort picker opens", /Where do you want to place a fort/.test(await body()));

await region("t-averland-stirland");                 // Josh's ground
ok("a fort is refused in ground somebody else holds",
   /only be raised in ground you hold/.test(await body()));
ok("…and nothing is written", Object.keys((await read()).forts || {}).length === 0);
ok("…and the picker is still waiting", /Where do you want to place a fort/.test(await body()));

await region("t-couronne-gisoreux");                 // Oli's own
await p.waitForTimeout(1200);
let now = await read();
ok("a fort is raised in ground you hold", !!(now.forts || {})["t-couronne-gisoreux"]);
ok("…recorded against whoever paid", (now.forts || {})["t-couronne-gisoreux"]?.by === OLI);
ok("…and the picker closes", !/Where do you want to place a fort/.test(await body()));
ok("…and the card stops nagging", !/A Fort Raised · raised · not placed/.test(await body()));

// ---- the harbour ------------------------------------------------------
await buy("A Harbour");
ok("the harbour picker opens", /Where do you want to place a harbour/.test(await body()));

await region("t-middenland-talabecland");            // held, but inland
ok("a harbour is refused where no ships put in",
   /No ships put in at/.test(await body()), (await body()).match(/No ships put in[^\n]*/)?.[0]);

await region("t-couronne-gisoreux");                 // held and coastal
ok("the first end is taken", /Where will the sea lane end\?/.test(await body()));
ok("…and the prompt names it", /from Couronne/.test(await body()));

await region("t-lyonesse");                          // already joined by road
ok("two regions already joined are refused", /already joined/.test(await body()));

await region("t-estalia");                           // held, coastal, not joined
await p.waitForTimeout(1200);
now = await read();
const lane = (now.routes || []).find((r) => String(r.id).startsWith("h-"));
ok("the lane is opened", !!lane, lane ? `${nameOf(lane.a)} ↔ ${nameOf(lane.b)}` : "none");
ok("…as a sea route", lane?.kind === "sea");
ok("…joining the two ends chosen",
   !!lane && [lane.a, lane.b].sort().join() === ["t-couronne-gisoreux", "t-estalia"].sort().join());
ok("…and the route count went up by one", (now.routes || []).length === (base.routes || []).length + 1);

// ---- the road ---------------------------------------------------------
await buy("A Road Built");
ok("the road picker opens", /Where does the road go/.test(await body()));
const laid = await p.evaluate(() => {
  const g = document.querySelector('[data-route="r-012"]');   // Lyonesse — Couronne
  if (!g) return false;
  g.querySelector("path").dispatchEvent(new MouseEvent("click", { bubbles: true }));
  return true;
});
await p.waitForTimeout(1600);
now = await read();
ok("a route can be clicked while choosing", laid);
/* Roads are a list now: a general may build as many as he can pay
   for, and an older campaign's single id reads as a list of one. */
const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []);
ok("the road is recorded", asList((now.roads || {})[OLI]).includes("r-012"),
   JSON.stringify(now.roads || {}));

// ---- the three that go on the map may be built again ------------------
const text = await body();
for (const [label, n] of [["A Fort Raised", 1], ["A Harbour", 1], ["A Road Built", 1]]) {
  const card = (text.match(new RegExp(`${label}[^\\n]*`)) || [""])[0];
  ok(`${label} counts what is standing`, new RegExp(`${n} standing`).test(card), card.trim());
  ok(`${label} offers another`, /for another/.test(card) && !/not placed/.test(card), card.trim());
}
/* These three were granted in the seed rather than bought, so the
   purse is deliberately untouched — what is being tested here is
   placement, not price. The charging is covered where an upgrade is
   actually bought through the chest. */
ok("placing costs nothing further", (now.points || {})[OLI] === 200,
   `${(now.points || {})[OLI]} left`);

await b.close();
if (errs.length) { console.log("\npage errors:\n" + errs.join("\n")); bad += errs.length; }
console.log(bad ? `\n${bad} FAILED` : "\nplacement: all good");
process.exit(bad ? 1 : 0);
