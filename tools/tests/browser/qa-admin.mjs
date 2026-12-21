/* The host's way back from a misplaced piece.

   Road, fort and harbour are permanent to the general who paid for
   them, which is the point of them — but somebody will put a fort in
   the wrong province on a phone, and there has to be a way back that
   is not editing the database. Taking a piece away frees them to
   place it again and does not refund the points, because they still
   own the upgrade. */
import { chromium } from "playwright";
import { clickWhenReady } from "./_wait.mjs";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaadmin";

const read = async () => {
  const r = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof r === "string" ? JSON.parse(r) : r;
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

const base = await read();
const G = base.generals.map((g) => g.id);
const [OLI] = G;
const nameOf = (id) => base.territories.find((t) => t.id === id)?.name || id;

const lane = { id: "h-" + OLI, a: "t-couronne-gisoreux", b: "t-estalia", kind: "sea" };
const c = await read();
Object.assign(c, {
  round: 5,
  capitals: { [OLI]: "t-lyonesse" },
  ownership: { "t-lyonesse": OLI, "t-couronne-gisoreux": OLI, "t-estalia": OLI },
  armies: { [OLI]: "t-lyonesse" },
  turn: { running: false, reveal: null, orders: {}, battles: [], claims: {} },
  effects: {}, idle: {}, boost: {}, points: { [OLI]: 40 },
  upgrades: { [OLI]: ["fort", "harbour", "road"].map((id) => ({ id, round: 1 })) },
  // all three already down, the fort in the wrong province
  forts: { "t-estalia": { by: OLI, round: 1 } },
  roads: { [OLI]: "r-012" },
  harbours: { [OLI]: lane.id },
  routes: [...base.routes, lane],
  updatedAt: Date.now(),
});
await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
  method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify(JSON.stringify(c)),
});

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};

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

// --- the panel is called Admin now -------------------------------------
ok("the panel is called admin", await p.locator("text=/☰ admin/").count() > 0);
await clickWhenReady(p, p.locator("text=/☰ admin/").first(), "/☰ admin/");
await p.waitForTimeout(1100);
const body = () => p.innerText("body");
let t = await body();
ok("it lists what is standing on the map", /On the map/.test(t));
ok("…the road, with both ends", /Road · Oli/.test(t) && /Lyonesse/.test(t));
ok("…the fort, with its province", /Fort · Oli/.test(t) && /Estalia/.test(t));
ok("…and the sea lane", /Harbour · Oli/.test(t));

// --- taking the fort away ----------------------------------------------
const rowRemove = async (label) => {
  const row = p.locator("div").filter({ hasText: new RegExp(`^${label} · Oli`) }).last();
  const btn = row.locator("button").filter({ hasText: /^Remove$/ }).first();
  if (!(await btn.count())) {
    // fall back: the nth Remove, in the order the rows are listed
    const all = p.locator("button").filter({ hasText: /^Remove$/ });
    const names = await p.locator("text=/^(Road|Fort|Harbour) · Oli/").allInnerTexts();
    const i = names.findIndex((n) => n.startsWith(label));
    if (i < 0) return false;
    await all.nth(i).click();
  } else await btn.click();
  await p.waitForTimeout(1500);
  return true;
};

ok("the fort can be removed", await rowRemove("Fort"));
let now = await until(async () => {
  const x = await read();
  return Object.keys(x.forts || {}).length === 0 ? x : null;
});
ok("…and it is gone from the map", !!now, JSON.stringify((await read()).forts || {}));
ok("…the points are not refunded", ((now || await read()).points || {})[OLI] === 40);
ok("…and the general still owns the upgrade",
   ((now || await read()).upgrades || {})[OLI].some((u) => u.id === "fort"));
t = await body();
ok("…so the panel now offers to place it again", /bought, not placed/.test(t));

// --- and the harbour, which has a route to take with it ------------------
ok("the harbour can be removed", await rowRemove("Harbour"));
now = await until(async () => {
  const x = await read();
  return Object.keys(x.harbours || {}).length === 0 ? x : null;
});
ok("…and the lane is closed", !!now);
ok("…the route is taken off the map too",
   !((now || await read()).routes || []).some((r) => String(r.id).startsWith("h-")),
   `${((now || await read()).routes || []).length} routes`);

// --- placing it again, from the panel ------------------------------------
t = await body();
const place = p.locator("button").filter({ hasText: /^Place$/ }).first();
ok("the host can start a placement for someone", await place.count() > 0);
if (await place.count()) {
  await place.click();
  await p.waitForTimeout(1200);
  const banner = await body();
  ok("…which opens a picker on the map", /Where do you want to place a (fort|harbour)\?/.test(banner));
  ok("…and closes the panel to get out of the way", !/On the map/.test(banner));
}

await b.close();
if (errs.length) { console.log("\npage errors:\n" + errs.join("\n")); bad += errs.length; }
console.log(bad ? `\n${bad} FAILED` : "\nadmin: all good");
process.exit(bad ? 1 : 0);
