/* Handing one laptop round during the draft.

   The draft runs in a panel of its own, and the "You are playing as"
   switcher lived in the panel that shows every other round. So a group
   sharing a screen could start a campaign and then find no way to pass
   it to the next general to choose their ground. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qadraft";
const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};
const seed = async (state) => {
  const c = await read();
  Object.assign(c, state, { updatedAt: Date.now() });
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify(c)) });
};

const base = await read();
const G = base.generals.map((g) => g.id);
const nameOf = (id) => (base.generals.find((g) => g.id === id) || {}).name || id;

let bad = 0;
const ok = (what, cond, extra = "") => { if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`); };

/* A draft under way, nobody placed yet, and the second general to
   choose is not the one holding the laptop. */
await seed({ draft: { order: G, index: 0 }, capitals: {}, released: [],
             turn: { running: false, index: 0, reveal: null, battles: [], claims: {}, orders: {} } });

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1480, height: 1050 } });
const errs = []; let stage = "draft";
p.on("pageerror", (e) => errs.push(`${stage}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(`${stage}: ${m.text()}`); });

await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1300);
}
const body = async () => (await p.locator("body").innerText()).replace(/\s+/g, " ");
let t = await body();

ok("the draft is running", /to choose|is choosing/.test(t), (t.match(/\w+ (?:to choose|is choosing)/) || ["none"])[0]);
ok("the device says who it belongs to", /You are playing as|Who is on this device/.test(t));

/* The host may switch freely; that is how the laptop goes round. */
const seat = (name) => p.locator("button").filter({ hasText: new RegExp(`^${name}$`) });
ok("every general can be picked up", await seat(nameOf(G[1])).count() > 0, nameOf(G[1]));

stage = "handing it on";
await seat(nameOf(G[1])).first().click();
await p.waitForTimeout(1400);
t = await body();
ok("the laptop changes hands without leaving the draft",
   /to choose|is choosing/.test(t), (t.match(/\w+ (?:to choose|is choosing)/) || ["none"])[0]);
/* The label's own parent, not the first div whose text happens to
   begin with it — that was the whole draft panel. */
const who = await p.evaluate(() => {
  const lab = [...document.querySelectorAll("div")]
    .find((n) => n.children.length === 0 && /^You are playing as/.test((n.textContent || "").trim()));
  return lab && lab.parentElement ? lab.parentElement.innerText.replace(/\s+/g, " ") : "(no switcher)";
});
ok("...and says so", who.includes(nameOf(G[1])), who.slice(0, 70));

stage = "picking ground";
/* And the general now holding it is the one the app will let place. */
await seat(nameOf(G[0])).first().click();
await p.waitForTimeout(1200);
ok("handing it back works too", (await body()).includes(nameOf(G[0])));

/* ---- and the lock it relaxes is still there the rest of the time ----
   Orders are given in secret once the campaign proper starts, so a
   device that has picked a name keeps it. Relaxing that for the draft
   must not relax it here. */
stage = "after the draft";
await seat(nameOf(G[1])).first().click();          // the laptop is Josh's
await p.waitForTimeout(1200);
await seed({ draft: null });
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
t = await body();
ok("a general who has picked keeps the seat", /not you\?/.test(t));
ok("...and is not offered the others", await seat(nameOf(G[3])).count() === 0, nameOf(G[3]));
ok("...with a way out that does not need the host", /not you\?/.test(t));

/* ---- reading a province before you commit to it --------------------

   A starting position is worth what its roads are worth, and until now
   you could not see them: routes are only drawn around a selected
   army, and during the draft nobody has an army yet. So a general
   chose their ground, founded a capital on it, and only then found out
   it had one mountain pass and a dead end behind it.

   Tapping a province now draws its routes and reads them out. Looking
   is not choosing — anyone can look, at any province, on anyone's
   turn. */
stage = "reading the ground";
await seed({
  draft: { order: G, index: 0 }, capitals: {}, armies: {}, ownership: {}, released: [],
  turn: { running: false, index: 0, reveal: null, battles: [], claims: {}, orders: {} },
});
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1300);
}

const HOME = "t-couronne-gisoreux";
const tname = (id) => (base.territories.find((x) => x.id === id) || {}).name || id;
const tapRegion = async (id) => {
  await p.locator(`[aria-label*="${tname(id)}"]`).first()
    .evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await p.waitForTimeout(1300);
};
const drawn = () => p.locator("[data-route]").count();

ok("no routes clutter the map until something is tapped", (await drawn()) === 0);

await tapRegion(HOME);
/* What the campaign's own data says the answer should be — so the
   test is checking the map against the routes, not against a number
   someone typed into the test. */
const want = (base.routes || []).filter((r) => r.a === HOME || r.b === HOME);
ok("tapping a province draws its routes", (await drawn()) === want.length,
   `${await drawn()} drawn, ${want.length} in the campaign`);

t = await body();
ok("and says how many there are",
   new RegExp(`${want.length} ways? out`).test(t),
   (t.match(/\d+ ways? out/) || ["none"])[0]);

const missing = want
  .map((r) => tname(r.a === HOME ? r.b : r.a))
  .filter((n) => !t.includes(n));
ok("every one of them is named", missing.length === 0, missing.join(", "));

/* A road, a pass and a sea crossing are not worth the same, so the
   kind has to be on screen too — it is the whole reason to look. */
const kinds = [...new Set(want.map((r) => r.kind))];
const words = { land: "road", mountain: "mountain pass", sea: "sea crossing" };
const kindsMissing = kinds.filter((k) => !t.toLowerCase().includes(words[k]));
ok("with what kind of way each one is", kindsMissing.length === 0, kindsMissing.join(", "));

/* Only this province's roads, not every road on the map — the point
   is to read one province, and 63 lines reads as nothing at all. */
ok("and only this province's", (await drawn()) < (base.routes || []).length,
   `${await drawn()} of ${(base.routes || []).length}`);

stage = "looking without choosing";
/* Hand the laptop to someone who is not up. They should still be able
   to study the map while they wait for their turn. */
await p.locator("button").filter({ hasText: new RegExp(`^${nameOf(G[3])}$`) }).first()
  .click().catch(() => {});
await p.waitForTimeout(1400);
await tapRegion("t-athel-loren");
t = await body();
ok("a general waiting their turn can still read a province",
   /ways? out|Nothing leads out/.test(t));
ok("...without being offered the pick", !/Place here/.test(t));

/* ---- a province the panel sits on top of ---------------------------

   The campaign panel floats over the right of the map, and at zoom 1 a
   drag scrolls the page rather than panning, so there is no way to
   shift the map out from under it. Anything beneath it cannot be
   tapped at all. The Goromadny lives there, and could not be drafted.

   Every province is on the end of a road from somewhere, so the ways
   out are a way in: walk to it from a province you can reach, without
   touching the map at all. */
stage = "under the panel";
const COVERED = "t-the-goromadny";
const VIA = "t-troll-country";
if (base.territories.some((x) => x.id === COVERED)) {
  await seed({
    draft: { order: G, index: 0 }, capitals: {}, armies: {}, ownership: {}, released: [],
    turn: { running: false, index: 0, reveal: null, battles: [], claims: {}, orders: {} },
  });
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForTimeout(2800);
  if (await p.locator("text=Who's playing on this device?").count()) {
    await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
    await p.waitForTimeout(1300);
  }
  const seat0 = p.locator("button").filter({ hasText: new RegExp(`^${nameOf(G[0])}$`) }).first();
  if (await seat0.count()) { await seat0.click(); await p.waitForTimeout(1300); }

  /* Walk the road from a province that is in the clear. */
  await tapRegion(VIA);
  t = await body();
  ok("a reachable province lists the covered one as a way out",
     t.includes(tname(COVERED)));

  const walk = p.locator(`button[aria-label^="${tname(COVERED)},"]`).first();
  ok("...and that way out can be taken from the panel", (await walk.count()) === 1);
  await walk.click();
  await p.waitForTimeout(1600);
  t = await body();
  ok("...which reads the covered province out", /ways? out|Nothing leads out/.test(t) &&
     t.includes(tname(COVERED)));
  ok("...and offers it as a pick, map or no map",
     new RegExp(`Raise .{1,20}standard over ${tname(COVERED).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(t),
     (t.match(/Raise [^?]{0,60}\?/) || ["none"])[0]);
}

/* ---- what confirming a pick actually does --------------------------

   Three things at once, and nothing was checking any of them: the
   province changes hands, the capital is founded on it, and the army
   is stood on it ready for round one. An army that failed to land
   would not show until the first order of the campaign, by which
   point the draft is over and there is no polite way back. */
stage = "placing";
await seed({
  draft: { order: G, index: 0 }, capitals: {}, armies: {}, ownership: {}, released: [],
  turn: { running: false, index: 0, reveal: null, battles: [], claims: {}, orders: {} },
});
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1300);
}
/* The seat is kept on the device and survives a reload, so it may
   still be handed to whoever a section above passed it to — or it may
   already be right, and tapping the seat you are sitting in gives it
   up again. So try the tap first and only go looking for the seat if
   the pick is not offered. */
await tapRegion(HOME);
if (!(await p.locator("button").filter({ hasText: /^Place here$/ }).count())) {
  const seatBack = p.locator("button").filter({ hasText: new RegExp(`^${nameOf(G[0])}$`) }).first();
  if (await seatBack.count()) { await seatBack.click(); await p.waitForTimeout(1400); }
  await tapRegion(HOME);
}
ok("the pick is offered", (await p.locator("button").filter({ hasText: /^Place here$/ }).count()) === 1);
await p.locator("button").filter({ hasText: /^Place here$/ }).first().click();
await p.waitForTimeout(2600);

const after = await read();
ok("the province changes hands", (after.ownership || {})[HOME] === G[0],
   JSON.stringify(after.ownership || {}));
ok("the capital is founded on it", (after.capitals || {})[G[0]] === HOME,
   JSON.stringify(after.capitals || {}));
ok("and the army is standing there", (after.armies || {})[G[0]] === HOME,
   JSON.stringify(after.armies || {}));
ok("the draft moves on to the next general", (after.draft || {}).index === 1,
   String((after.draft || {}).index));

t = await body();
ok("the board shows whose ground it is now", t.includes(tname(HOME)));
ok("and the reading clears with the pick", !/ways? out/.test(t));

ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nthe draft: all good");
process.exit(bad ? 1 : 0);
