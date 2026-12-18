/* The workings: every figure the campaign runs on, in one place.

   The thing worth proving is not that the screen draws. It is that a
   figure changed here reaches the table — a dashboard that edits a
   number nothing reads is worse than no dashboard, because it looks
   like it worked. So this changes what a General is worth, walks to a
   battle, and reads the price off the enemy's General. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qahub";
const BASE = process.env.BASE || "http://localhost:8903";
const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};

const base = await read();
const gens = base.generals.map((g) => g.id).slice(0, 2);
const region = base.territories.find((t) => t.name === "Crooked Moon Territory") || base.territories[6];
const theirGeneral = (((base.rosters[gens[1]] || {}).units) || [])
  .find((u) => u.cat === "character");

await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
  method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify(JSON.stringify({
    ...base, round: 2, live: {}, muster: 500, tuning: {},
    armies: Object.fromEntries(gens.map((g) => [g, region.id])),
    turn: { running: true, index: -1, reveal: { at: Date.now(), moves: [] },
      battles: [{ region: region.id, generals: gens,
        motive: { key: "border-dispute", generals: gens, road: null, owner: gens[0],
                  capitalOf: null, cornered: [], disputed: true, claimant: null,
                  attackers: [gens[1]], defenders: [gens[0]], siege: false } }],
      claims: {}, orders: {} },
    updatedAt: Date.now() })) });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1300 } });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(m.text().slice(0, 200)); });

const press = async (re) => {
  const n = page.locator("button, [role=tab]").filter({ hasText: re }).first();
  if (!(await n.count())) return false;
  await n.click({ force: true }); await page.waitForTimeout(800); return true;
};
const body = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ");

await page.goto(`${BASE}/#${CODE}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3400);
const pick = page.locator("button").filter({ hasText: /Bretonnia$/ }).first();
if (await pick.count()) { await pick.click({ force: true }); await page.waitForTimeout(1600); }

/* The drawer holds it, and the button is in the page whether the
   drawer is open or not — so this has to ask whether it can be seen,
   not whether it exists. */
/* The button lives in the host's drawer and is in the page whether the
   drawer is open or not, so this asks whether it can be SEEN. And it
   converges rather than toggling once: a single press of the drawer
   can as easily shut it as open it, depending on where the last step
   left things. Whatever is over the map gets closed first, because a
   forced click otherwise lands on that. */
/* The button is always in the top bar, but whatever is over the map —
   the round's reveal, a battle, the hub itself — swallows a forced
   click. So this closes what is in the way until the hub answers,
   rather than assuming one Close is enough. */
const openHub = async () => {
  const search = page.locator('input[aria-label="Search the workings"]');
  for (let i = 0; i < 5; i++) {
    if (await search.count()) return;
    await page.locator('button[aria-label="The workings"]').first().click({ force: true });
    await page.waitForTimeout(900);
    if (await search.count()) return;
    await press(/^Close$/);
  }
  throw new Error("could not open the workings");
};

/* ---- what the table is told, before anything is touched ----------- */
const pricesAtTheTable = async () => {
  const labels = await page.locator('button[aria-label$=" points"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  return Object.fromEntries(labels
    .map((l) => l.match(/^(.*), (\d+) points$/))
    .filter(Boolean)
    .map((m) => [m[1], Number(m[2])]));
};
const toTable = async () => {
  await press(/^Close$/);
  /* The host's drawer covers the map, and the battle is reached from
     the map — so it has to be shut, not merely have the hub closed
     on top of it. Its own toggle is the way. */
  /* The round's reveal shows the battles once; after it is closed they
     are behind "Show the matchups". Going back a second time has to
     ask for them again. */
  const battle = new RegExp(`${region.name} \u2014 `);
  if (!(await page.locator("button").filter({ hasText: battle }).first().isVisible().catch(() => false))) {
    await press(/^Show the matchups$/);
  }
  await press(battle);
  await press(/^Open at the table$/);
  await press(/^The game$/);
  await page.waitForTimeout(900);
};

await toTable();
const before = await pricesAtTheTable();
ok("the enemy has a price on every regiment", Object.keys(before).length >= 3,
   JSON.stringify(before));
const bookSummary = (await body()).match(/their General \+\d+/);
ok("...and the brief says what a General is worth", !!bookSummary,
   bookSummary ? bookSummary[0] : "none");

/* ---- the workings hold everything --------------------------------- */
await press(/^Close$/);
await openHub();
const groups = await page.locator("h3").allInnerTexts();
ok("the workings are grouped by what they govern", groups.length >= 8, groups.join(", "));
ok("...and cover the battle, the war chest and the faction tracks",
   ["Victory points", "War chest", "Scenarios", "Chaos"].every((g) => groups.includes(g)),
   groups.join(", "));
ok("nothing starts out changed from the book",
   /nothing changed from the book/.test(await body()));

await page.locator('input[aria-label="Search the workings"]').fill("waaagh");
await page.waitForTimeout(500);
const narrowed = await page.locator("h3").allInnerTexts();
ok("search narrows it to one corner", narrowed.length < groups.length,
   `${groups.length} → ${narrowed.length}`);
await page.locator('input[aria-label="Search the workings"]').fill("");
await page.waitForTimeout(500);

/* ---- change what a General is worth -------------------------------- */
const field = page.locator('input[aria-label="march general"]').first();
ok("the General's worth is editable", await field.count() > 0);
await field.fill("100");
await page.waitForTimeout(300);
const save = page.locator("button").filter({ hasText: /^Save$/ }).first();
ok("a changed figure offers to be saved", await save.count() > 0);
await save.click({ force: true });
await page.waitForTimeout(1800);

ok("the campaign records what was changed", /1 changed from the book/.test(await body()));
const stored = await read();
ok("...and it is in the campaign, not just on this screen",
   stored.tuning && stored.tuning.VP_AT && stored.tuning.VP_AT.march.general === 100,
   JSON.stringify((stored.tuning || {}).VP_AT));
ok("...and the log says who moved it",
   (stored.log || []).some((e) => /changed VP_AT/.test(e.text || "")),
   ((stored.log || [])[0] || {}).text);

/* ---- and the table is told the new price ----------------------------
   Walked as two fresh loads rather than one long dance through the
   interface. The half above proves the hub writes the right thing into
   the campaign; this half proves the campaign's own figures are what
   the table is told. Threading six screens together to join them up
   proved only that I could drive the menus. */
const pricesOnAFreshLoad = async () => {
  const p2 = await browser.newPage({ viewport: { width: 1200, height: 1300 } });
  p2.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
  await p2.goto(`${BASE}/#${CODE}`, { waitUntil: "domcontentloaded" });
  await p2.waitForTimeout(3400);
  const who = p2.locator("button").filter({ hasText: /Bretonnia$/ }).first();
  if (await who.count()) { await who.click({ force: true }); await p2.waitForTimeout(1600); }
  const tap = async (re) => {
    const n = p2.locator("button, [role=tab]").filter({ hasText: re }).first();
    if (!(await n.count())) return false;
    await n.click({ force: true }); await p2.waitForTimeout(800); return true;
  };
  await tap(/^Close$/);
  await tap(new RegExp(`${region.name} \u2014 `));
  await tap(/^Open at the table$/);
  await tap(/^The game$/);
  await p2.waitForTimeout(900);
  const labels = await p2.locator('button[aria-label$=" points"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  const summary = ((await p2.locator("body").innerText()).replace(/\s+/g, " ")
    .match(/their General \+\d+/) || ["none"])[0];
  await p2.close();
  return {
    prices: Object.fromEntries(labels.map((l) => l.match(/^(.*), (\d+) points$/))
      .filter(Boolean).map((m) => [m[1], Number(m[2])])),
    summary,
  };
};

const tuned = await pricesOnAFreshLoad();
const moved = Object.keys(tuned.prices).filter((k) => tuned.prices[k] !== before[k]);
ok("exactly one regiment is worth more — the one their General stands in",
   moved.length === 1, moved.join(", ") || "none moved");
ok("...and it is worth the extra fifty",
   moved.length === 1 && tuned.prices[moved[0]] === before[moved[0]] + 50,
   moved.length ? `${before[moved[0]]} → ${tuned.prices[moved[0]]}` : "n/a");
ok("...and the brief's own summary agrees", tuned.summary === "their General +100",
   tuned.summary);

/* ---- and it goes back ------------------------------------------------ */
await openHub();
await page.locator("button").filter({ hasText: /^Back to the book$/ }).first().click({ force: true });
await page.waitForTimeout(1800);
ok("putting it back clears the change",
   /nothing changed from the book/.test(await body()));
const cleared = await read();
ok("...and clears it in the campaign too",
   !cleared.tuning || cleared.tuning.VP_AT === undefined, JSON.stringify(cleared.tuning));

const restored = await pricesOnAFreshLoad();
ok("the table is told the book's prices again",
   JSON.stringify(restored.prices) === JSON.stringify(before),
   `${JSON.stringify(restored.prices)} against ${JSON.stringify(before)}`);
ok("...and its summary with them", restored.summary === bookSummary[0], restored.summary);

/* ---- the other five can read it, and only read it -------------------
   Knowing the General is worth a hundred is not a secret, and a table
   arguing about whose phone has the right figure is worse than any of
   them being able to look. Changing one is the host's. */
{
  const p2 = await browser.newPage({ viewport: { width: 1200, height: 1300 } });
  p2.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
  await p2.goto(`${BASE}/#${CODE}`, { waitUntil: "domcontentloaded" });
  await p2.waitForTimeout(3400);
  const who = p2.locator("button").filter({ hasText: /^Josh$/ }).first();
  if (await who.count()) { await who.click({ force: true }); await p2.waitForTimeout(1700); }

  ok("a player who does not run the campaign has no admin drawer",
     (await p2.locator("text=/☰ admin/").count()) === 0);
  ok("...but does have the workings in the bar",
     await p2.locator('button[aria-label="The workings"]').first().isVisible().catch(() => false));

  /* The round's reveal is a full-screen panel, and a forced click goes
     to that instead. Clear whatever is over the bar first — Escape as
     well as Close, since not every panel offers one — and only then
     reach for the button. */
  const search = p2.locator('input[aria-label="Search the workings"]');
  for (let i = 0; i < 6 && !(await search.count()); i++) {
    const over = p2.locator("button").filter({ hasText: /^Close$/ }).first();
    if (await over.count()) { await over.click({ force: true }); await p2.waitForTimeout(500); }
    await p2.keyboard.press("Escape");
    await p2.waitForTimeout(400);
    const clear = await p2.evaluate(() => {
      const b = [...document.querySelectorAll("button")]
        .find((x) => x.getAttribute("aria-label") === "The workings");
      if (!b) return false;
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!top && (top === b || b.contains(top));
    });
    if (!clear) continue;
    await p2.locator('button[aria-label="The workings"]').first().click();
    await p2.waitForTimeout(900);
  }
  ok("...and it opens for him", (await search.count()) === 1);
  const txt = (await p2.locator("body").innerText()).replace(/\s+/g, " ");
  ok("...saying plainly that it is the Grand Duke's to change",
     /you are reading them/.test(txt));
  ok("...with nothing on the screen he can type into",
     (await p2.locator('input[aria-label="march general"]').count()) === 0
     && (await p2.locator("button").filter({ hasText: /^Save$/ }).count()) === 0);
  ok("...and the figures still shown to him",
     /What a General and colours are worth/.test(txt) && /VP_AT/.test(txt));
  await p2.close();
}

ok("no page errors", errs.length === 0, errs.slice(0, 2).join(" | "));

await browser.close();
if (bad) { console.log(`\n${bad} FAILED`); process.exit(1); }
console.log("\nthe workings: all good");
