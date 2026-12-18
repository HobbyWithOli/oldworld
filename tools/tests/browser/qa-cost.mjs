/* Dialog against roll.

   The number the order dialog shows and the number the d100 actually
   takes have drifted apart twice: once when the climate was added and
   the dialog was not told about endpoints, and once when Engineers'
   Corps was applied to the roll but not to the display. Both times a
   person noticed, not a test.

   This marches for real across a matrix of seasons, route kinds and
   upgrades, reads the figure off the dialog, then reads the modifier
   the engine recorded in the campaign and compares them. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qacost";

const seed = async (state) => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  const c = typeof raw === "string" ? JSON.parse(raw) : raw;
  Object.assign(c, state, { updatedAt: Date.now() });
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify(c)),
  });
  return c;
};
const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};

const base = await read();
const G = base.generals.map((g) => g.id);
const OLI = G[0];

/* Each case: where the army stands, where it marches, which round,
   and what the general has bought. Chosen to cover every kind of
   route, every season, both climates that move a figure, and the two
   upgrades that change the going. */
const CASES = [
  { name: "summer road",                at: "t-lyonesse", to: "t-couronne-gisoreux", round: 5 },
  { name: "spring road (thaw)",         at: "t-lyonesse", to: "t-couronne-gisoreux", round: 1 },
  { name: "summer sea",                 at: "t-lyonesse", to: "t-bilbali-novareno",  round: 5 },
  { name: "autumn sea (gales)",         at: "t-lyonesse", to: "t-bilbali-novareno",  round: 8 },
  { name: "winter sea",                 at: "t-lyonesse", to: "t-bilbali-novareno",  round: 10 },
  { name: "summer pass",                at: "t-averland-stirland", to: "t-peak-pass", round: 5 },
  { name: "autumn pass",                at: "t-averland-stirland", to: "t-peak-pass", round: 9 },
  { name: "northern winter pass",       at: "t-the-graeling-spur", to: "t-the-goromadny", round: 10 },
  { name: "southern autumn sea",        at: "t-estalia", to: "t-tilea",               round: 8 },
  { name: "pass with Engineers",        at: "t-averland-stirland", to: "t-peak-pass", round: 5, ups: ["engineers"] },
  { name: "winter pass with Engineers", at: "t-the-graeling-spur", to: "t-the-goromadny", round: 10, ups: ["engineers", "guides"] },
  { name: "autumn sea with Pilots",     at: "t-lyonesse", to: "t-bilbali-novareno",  round: 8, ups: ["pilots"] },
  { name: "road with a long supply line", at: "t-bretonnia-south", to: "t-tilea",    round: 5,
    own: ["t-lyonesse", "t-couronne-gisoreux", "t-bretonnia-south", "t-athel-loren", "t-westerland"] },
  { name: "stranded march",             at: "t-tilea", to: "t-miragliano",           round: 5, own: ["t-lyonesse"] },
  { name: "stranded with Foragers",     at: "t-tilea", to: "t-miragliano",           round: 5, own: ["t-lyonesse"], ups: ["foragers"] },
  { name: "winter pass, far north, Guides", at: "t-praag", to: "t-peak-pass",        round: 10, ups: ["guides"] },

  /* --- pairs that touch the same rule --------------------------------
     Each of these has two things acting on one number. The figures are
     not asserted here; what is asserted is that the dialog and the
     roll agree, which is where a pair goes wrong. */
  { name: "road + Engineers",     at: "t-averland-stirland", to: "t-peak-pass", round: 5,
    ups: ["engineers"], roads: { r: "r-021" } },
  { name: "road + Guides, winter", at: "t-averland-stirland", to: "t-peak-pass", round: 10,
    ups: ["guides"], roads: { r: "r-021" } },
  { name: "road + Pilots on water", at: "t-lyonesse", to: "t-bilbali-novareno", round: 8,
    ups: ["pilots"], roads: { r: "r-013" } },
  { name: "road alone on a winter pass", at: "t-averland-stirland", to: "t-peak-pass", round: 10,
    roads: { r: "r-021" } },
  { name: "Depots on a long line", at: "t-bretonnia-south", to: "t-tilea", round: 5,
    ups: ["depots"],
    own: ["t-lyonesse", "t-couronne-gisoreux", "t-bretonnia-south", "t-athel-loren",
          "t-westerland", "t-middenland-talabecland", "t-averland-stirland",
          "t-praag", "t-troll-country", "t-the-goromadny", "t-miragliano"] },
  { name: "Foragers in the winter north", at: "t-praag", to: "t-troll-country", round: 10,
    ups: ["foragers"], own: ["t-lyonesse", "t-praag"] },
  { name: "fort as the home instead", at: "t-couronne-gisoreux", to: "t-westerland", round: 5,
    own: ["t-couronne-gisoreux"], forts: { "t-couronne-gisoreux": { by: "OLI", round: 1 } } },
  { name: "fort + Quartermaster over the border", at: "t-westerland", to: "t-middenland-talabecland",
    round: 5, ups: ["quarter"], own: ["t-couronne-gisoreux"],
    forts: { "t-couronne-gisoreux": { by: "OLI", round: 1 } } },
];

const b = await chromium.launch();
let bad = 0, run = 0;
const errs = [];
/* One page for the whole matrix: reseeding and reloading is far
   cheaper than a cold browser page per case. */
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
let where = "";
p.on("pageerror", (e) => errs.push(`${where}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(`${where}: ${m.text()}`); });

for (const t of CASES) {
  where = t.name;
  const own = t.own || ["t-lyonesse", t.at];
  await seed({
    round: t.round,
    capitals: { [OLI]: "t-lyonesse" },
    ownership: Object.fromEntries(own.map((r) => [r, OLI])),
    armies: { [OLI]: t.at },
    turn: { running: false, reveal: null, orders: {}, battles: [], claims: {} },
    effects: {}, idle: {}, points: {}, boost: {},
    upgrades: (() => {
      const ids = [...(t.ups || []), ...(t.roads ? ["road"] : []), ...(t.forts ? ["fort"] : [])];
      return ids.length ? { [OLI]: ids.map((id) => ({ id, round: 1 })) } : {};
    })(),
    /* A road is recorded against whoever paid for it; a fort against
       the region it stands in. "OLI" in a case stands for the first
       general, whose real id is only known at run time. */
    roads: t.roads ? { [OLI]: t.roads.r } : {},
    forts: t.forts
      ? Object.fromEntries(Object.entries(t.forts).map(([k, v]) => [k, { ...v, by: OLI }]))
      : {},
    harbours: {},
  });

  if (!run && !p.url().includes(CODE)) {
    await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
  } else {
    await p.reload({ waitUntil: "domcontentloaded" });
  }
  await p.waitForTimeout(2200);
  /* The picker only appears until this browser has chosen someone;
     after that the name matches a region label instead. */
  if (await p.locator("text=Who's playing on this device?").count()) {
    await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
    await p.waitForTimeout(700);
  }
  /* The round is deliberately NOT started: outside a running round a
     march rolls at once and the modifier is written to the campaign,
     which is the figure this test compares against. Inside one it
     would only be recorded as an order. */

  const atName = base.territories.find((x) => x.id === t.at)?.name || t.at;
  const region = p.locator(`[aria-label*="${atName}"]`).first();
  if (!(await region.count())) { console.log(`SKIP  ${t.name} — ${atName} not on the map`); continue; }
  await region.click({ force: true });
  await p.waitForTimeout(900);
  if (!(await p.locator("text=March to").count())) {
    console.log(`SKIP  ${t.name} — the order panel did not open at ${atName}`);
    continue;
  }

  const want = base.territories.find((x) => x.id === t.to)?.name || t.to;
  const dest = p.locator("button").filter({ hasText: want }).first();
  if (!(await dest.count())) { console.log(`SKIP  ${t.name} — no route shown to ${want}`); continue; }
  await dest.click();
  await p.waitForTimeout(700);

  const text = await p.innerText("body");
  const line = text.split("\n").map((l) => l.trim()).find((l) => /to the roll/.test(l));
  const shown = line ? Number((line.match(/([−+-]?\d+) to the roll/) || [])[1]
                              ?.replace("−", "-").replace("+", "")) : 0;

  const go = p.locator("button").filter({ hasText: /^March$/ }).first();
  if (!(await go.count())) { console.log(`SKIP  ${t.name} — no march button`); continue; }
  await go.click();
  await p.waitForTimeout(1400);

  const after = await read();
  const applied = ((after.effects || {})[OLI] || {}).mod;
  run++;
  const pass = Number(shown || 0) === Number(applied);
  if (!pass) bad++;
  console.log(`${pass ? "ok  " : "FAIL"}  ${t.name.padEnd(28)} shown ${String(shown ?? "—").padStart(4)}   applied ${String(applied ?? "—").padStart(4)}`);
}

await b.close();
if (errs.length) { console.log("\npage errors:\n" + errs.join("\n")); bad += errs.length; }
console.log(bad ? `\n${bad} FAILED of ${run}` : `\ndialog matches the roll in all ${run} cases`);
process.exit(bad ? 1 : 0);
