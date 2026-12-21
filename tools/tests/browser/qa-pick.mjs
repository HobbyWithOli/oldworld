/* The muster picker.

   The list builder used to be a text field with a datalist behind it:
   you had to know the name of the thing you wanted before you could
   ask for it, and then type how many models it had. This drives the
   replacement — browse by category, press + once, get a legal unit at
   the smallest size the book allows — and the stepper that grew out
   of it. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qapick";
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
const OLI = base.generals[0].id;

let bad = 0;
const ok = (what, cond, extra = "") => { if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`); };

await seed({ rosters: { ...(base.rosters || {}), [OLI]: { units: [], updatedAt: Date.now() } } });

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1480, height: 1050 } });
const errs = []; let stage = "";
p.on("pageerror", (e) => errs.push(`${stage}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(`${stage}: ${m.text()}`); });

await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1200);
}
const body = async () => (await p.locator("body").innerText()).replace(/\s+/g, " ");
/* Everything the picker says, and nothing the page behind it says:
   the muster rules printed under the list name every category too,
   so an unscoped search for "Mercenaries" always found one. */
const sheet = () => p.locator('div[role="dialog"]').first();
const sheetText = async () => (await sheet().innerText()).replace(/\s+/g, " ");
const drawers = async () => sheet().locator("button[aria-expanded]")
  .evaluateAll((ns) => ns.map((n) => n.innerText.replace(/\s+/g, " ").trim()));
const openDrawer = async (name) => {
  const i = (await drawers()).findIndex((x) => x.includes(name));
  await sheet().locator("button[aria-expanded]").nth(i).click();
  await p.waitForTimeout(600);
};
const press = async (re) => {
  const n = p.locator("button").filter({ hasText: re }).first();
  await n.click(); await p.waitForTimeout(650);
};

stage = "opening the builder";
await press(/list builder/);
await p.waitForTimeout(900);

// ---- the picker opens on the drawers, not on a wall of units ----------
stage = "the picker";
await press(/Muster a unit/);
await p.waitForTimeout(700);
ok("the picker opens", await sheet().count() === 1);
ok("...with a search box", await p.locator("input[aria-label='Search the catalogue']").count() === 1);
const ds = await drawers();
ok("the drawers are the army book's own",
   JSON.stringify(ds.map((x) => x.replace(/^\W+/, ""))) ===
   JSON.stringify(["Named Characters 3 units", "Characters 6 units", "Core 5 units",
                   "Special 5 units", "Rare 2 units"]), JSON.stringify(ds));
ok("no unit is listed before a drawer is opened", !/Men-at-Arms/.test(await sheetText()));

// ---- a drawer opens, and says what a unit costs to muster -------------
stage = "opening Core";
await openDrawer("Core");
let t = await sheetText();
ok("Core opens on its units", /Men-at-Arms/.test(t));
ok("...with the smallest legal unit priced", /10 models at 4 each/.test(t), (t.match(/Men-at-Arms[^A-Z]{0,40}/) || [""])[0]);
ok("...and a one-model unit priced plainly", !/1 models at/.test(t));

// ---- + musters it at the minimum, with no number to type --------------
stage = "mustering";
const plus = p.locator("button[aria-label='Muster Men-at-Arms']").first();
ok("every unit offers a +", await plus.count() === 1);
await plus.click();
await p.waitForTimeout(1200);
let c = await read();
let row = (c.rosters[OLI].units || []).find((u) => /Men-at-Arms/.test(u.name));
ok("the unit joins the army", !!row, JSON.stringify(row && { n: row.n, per: row.per, cat: row.cat }));
ok("...at the smallest size the book allows", row && Number(row.n) === 10, row && String(row.n));
ok("...at the catalogue's price", row && Number(row.per) === 4);
ok("...carrying its options", row && (row.options || []).length > 0, row && String((row.options || []).length));
ok("...with what comes as standard already on", row && Object.keys(row.opts || {}).length > 0);

t = await sheetText();
ok("the picker counts what you have taken", /Men-at-Arms\s*\(1\)/.test(t), (t.match(/Men-at-Arms\s*\([^)]*\)/) || ["none"])[0]);

// ---- search reaches a unit by rule and by wargear ---------------------
stage = "searching";
const box = p.locator("input[aria-label='Search the catalogue']").first();
await box.fill("trebuchet"); await p.waitForTimeout(600);
t = await sheetText();
ok("a search finds the unit", /Field Trebuchet/.test(t));
ok("...and hides the rest", !/Men-at-Arms/.test(t));
await box.fill("lance"); await p.waitForTimeout(600);
t = await sheetText();
ok("a search reaches wargear too", /Knights/.test(t), (t.match(/Knights[^0-9]{0,30}/) || ["none"])[0]);
await box.fill("zzzz"); await p.waitForTimeout(600);
ok("and says so when there is nothing", /^No results$|No results/.test(await sheetText()));
await box.fill(""); await p.waitForTimeout(500);

stage = "closing";
await sheet().locator("button[aria-label='Close']").first().click();
await p.waitForTimeout(700);
ok("the picker closes", await sheet().count() === 0);

// ---- the stepper on the mustered row ----------------------------------
stage = "the stepper";
const up = p.locator("button[aria-label='One more in Men-at-Arms']").first();
const down = p.locator("button[aria-label='One fewer in Men-at-Arms']").first();
ok("the row offers a +", await up.count() === 1);
ok("the row offers a −", await down.count() === 1);
ok("...and will not go below the minimum", await down.isDisabled());
await up.click(); await p.waitForTimeout(1100);
c = await read(); row = c.rosters[OLI].units.find((u) => /Men-at-Arms/.test(u.name));
ok("+ adds a model", Number(row.n) === 11, String(row.n));
ok("...and the points follow", /44/.test(await body()));
ok("...and − is now live", !(await down.isDisabled()));
await down.click(); await p.waitForTimeout(1100);
c = await read(); row = c.rosters[OLI].units.find((u) => /Men-at-Arms/.test(u.name));
ok("− takes one away", Number(row.n) === 10, String(row.n));

// ---- a unit with a ceiling stops at it --------------------------------
stage = "the ceiling";
await press(/Muster a unit/); await p.waitForTimeout(600);
await openDrawer("Special");
await p.locator("button[aria-label='Muster Battle Pilgrims']").first().click();
await p.waitForTimeout(1100);
await sheet().locator("button[aria-label='Close']").first().click();
await p.waitForTimeout(700);
c = await read(); const bp = c.rosters[OLI].units.find((u) => /Battle Pilgrims/.test(u.name));
ok("a capped unit musters at its floor", bp && Number(bp.n) === 5, bp && String(bp.n));
ok("...and the row carries the ceiling", bp && Number(bp.max) === 30, bp && String(bp.max));
await seed({ rosters: { ...(await read()).rosters,
  [OLI]: { units: (await read()).rosters[OLI].units.map((u) =>
    /Battle Pilgrims/.test(u.name) ? { ...u, n: 30 } : u), updatedAt: Date.now() } } });
await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForTimeout(2600);
await press(/list builder/); await p.waitForTimeout(800);
ok("a unit at its ceiling may not grow",
   await p.locator("button[aria-label='One more in Battle Pilgrims']").first().isDisabled());

// ---- the heading says what is spent against the limit -----------------
stage = "the headings";
t = await body();
ok("Core is shown against the floor it must reach", /Core\s*\d+\s*\/\s*\d+ least/.test(t),
   (t.match(/Core\s*\d+[^A-Z]{0,16}/) || ["none"])[0]);
ok("Special is shown against its ceiling", /Special\s*\d+\s*\/\s*\d+(?! least)/.test(t),
   (t.match(/Special\s*\d+[^A-Z]{0,14}/) || ["none"])[0]);

/* ---- who leads the army ----------------------------------------------
   The enemy is paid 50 for killing the General, so the roster has to
   say which character he is. Nothing did, so until somebody nominates
   one it is the first character on the list. This is checked through
   the screen because the helper takes a campaign and the list builder
   only ever had the roster — which the first version got wrong, and no
   amount of testing the helper would have caught. */
stage = "the general";
/* An army with no characters has nobody to lead it, and this suite
   starts from an empty roster. */
await press(/Muster a unit/);
await p.waitForTimeout(700);
/* By search rather than by drawer: the drawers remember what was last
   opened and this suite has been in and out of them. */
for (const who of ["Paladin", "Damsel"]) {
  await p.locator("input[aria-label='Search the catalogue']").first().fill(who);
  await p.waitForTimeout(700);
  await p.locator(`button[aria-label="Muster ${who}"]`).first().click();
  await p.waitForTimeout(1000);
}
await p.locator("input[aria-label='Search the catalogue']").first().fill("");
await p.waitForTimeout(500);
await sheet().locator("button[aria-label='Close']").first().click();
await p.waitForTimeout(900);

const chips = async () => p.locator("button").filter({ hasText: /General\??$/ })
  .evaluateAll((ns) => ns.map((n) => n.innerText.trim()));
let marks = await chips();
ok("every character can be made the General", marks.length >= 2, JSON.stringify(marks));
ok("...and one of them already is", marks.some((x) => /\u2605 General/.test(x)), JSON.stringify(marks));
ok("...exactly one", marks.filter((x) => /\u2605 General/.test(x)).length === 1, JSON.stringify(marks));

const asked = p.locator("button").filter({ hasText: /^General\?$/ }).first();
await asked.click({ force: true });
await p.waitForTimeout(1500);
const roster = (await read()).rosters[OLI].units || [];
ok("nominating one writes it down", roster.filter((u) => u.general).length === 1,
   JSON.stringify(roster.filter((u) => u.general).map((u) => u.name)));
marks = await chips();
ok("...and only one wears the star", marks.filter((x) => /\u2605 General/.test(x)).length === 1,
   JSON.stringify(marks));

/* ---- a character you have named is called by that name -------------

   The list builder has a "Called" field, and the battle table has used
   it all along — it is his name that appears on the button when
   somebody kills him. The list itself did not: you could name a man
   Sir Bertrand of Lyonesse and still find "Damsel" on every sheet you
   took to the table, including the one you print. */
const CALLED = "Sir Bertrand of Lyonesse";
{
  const c2 = await read();
  const units = (c2.rosters[OLI] || {}).units || [];
  const chr = units.find((u) => u.cat === "character");
  if (chr) {
    const openPreview = async () => {
      const prev = p.locator("button").filter({ hasText: /^Preview$/ }).first();
      if (!(await prev.count())) return false;
      await prev.click();
      await p.waitForTimeout(1600);
      return true;
    };
    chr.title = CALLED;
    await seed({ rosters: { ...c2.rosters, [OLI]: { ...c2.rosters[OLI], units } } });
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForTimeout(2600);
    if (await p.locator("text=Who's playing on this device?").count()) {
      await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
      await p.waitForTimeout(1200);
    }
    /* A reload may land on the map or back in the builder, depending
       on what the sections above left open. Only press the button if
       it is there to press. */
    const toBuilder = p.locator("button").filter({ hasText: /list builder/ }).first();
    if (await toBuilder.count()) { await toBuilder.click(); await p.waitForTimeout(1800); }
    const toEdit = p.locator("button").filter({ hasText: /^Edit$/ }).first();
    if (await toEdit.count()) { await toEdit.click(); await p.waitForTimeout(1200); }

    let t2 = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    ok("the builder's list calls him by his name", t2.includes(CALLED));
    ok("...and still says what he is", new RegExp(`${CALLED}\\s*${chr.name}`).test(t2),
       (t2.match(new RegExp(`${CALLED}[^|]{0,24}`)) || ["none"])[0]);

    /* The sheet that goes to the table. */
    if (await openPreview()) {
      t2 = (await p.locator("body").innerText()).replace(/\s+/g, " ");
      ok("the preview calls him by his name too", t2.includes(CALLED));
      ok("...with the profile name beside it, not instead of it",
         new RegExp(`${CALLED}\\s*${chr.name}`).test(t2));
    }
  }
}

ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nthe muster picker: all good");
process.exit(bad ? 1 : 0);
