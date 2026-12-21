/* An uneven muster, and what the smaller armies are owed for it.

   A general may buy his muster up for good, so two armies that meet
   need not be the same size. The arithmetic is tested in points.mjs;
   what can only be tested here is that the raised muster is public
   before anybody writes a list, and that the boons actually reach
   the matchup card when the battle forms. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright";
import { clickWhenReady } from "./_wait.mjs";
import { isBrowserNoise } from "./_noise.mjs";
const HERE = dirname(fileURLToPath(import.meta.url));

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaboon";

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
const [OLI, JOSH, NICK] = G;
/* The boon titles, read out of the table the app actually rolls on.
   They used to be typed in here, and the day one was renamed —
   "Rested Horses" became "Corn for the Horses" — this file started
   reporting that a two-step gap rolls only one boon. It rolls two;
   the test simply could not recognise one of them. A copy of the
   app's own data kept by hand is a copy that will be wrong one day,
   and wrong in a way that reads as a bug in the game. */
const BOONS = (() => {
  const src = fs.readFileSync(resolve(HERE, "..", "..", "..", "src/app.jsx"), "utf8");
  const from = src.indexOf("BOONS = [");
  const to = src.indexOf("].map(([n, title, effect])", from);
  if (from < 0 || to < 0) throw new Error("cannot find the boon table in src/app.jsx");
  return [...src.slice(from, to).matchAll(/\[\s*\d+,\s*("(?:[^"\\]|\\.)*")/g)]
    .map((m) => JSON.parse(m[1]));
})();
if (BOONS.length !== 20) throw new Error(`read ${BOONS.length} boons, expected 20`);

const nameOf = (id) => base.territories.find((t) => t.id === id)?.name || id;
/* The two above are whoever comes first and second in the campaign,
   whatever they are called this year — so read the name, never type
   it into the test. */
const generalName = (id) => base.generals.find((g) => g.id === id)?.name || id;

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


// ---- the raised muster is public ------------------------------------
stage = "public muster";
await seed({
  round: 4, musterSteps: { [OLI]: 2, [JOSH]: 1 },
  points: { [OLI]: 40, [JOSH]: 220, [NICK]: 10 },
  turn: { running: false, index: 0, reveal: null, battles: [], claims: {}, orders: {} },
  effects: {}, idle: {}, forts: {}, roads: {}, harbours: {}, upgrades: {},
});
await load();

// the war chest offers the next step at the next price
stage = "war chest";
await chest();

const ch = (await p.locator("body").innerText()).replace(/\s+/g, " ");
ok("the chest offers the next step at a flat fifty", /Raise to 1250 . 50\b/.test(ch),
   (ch.match(/Raise to [^|]{0,24}/) || ["none"])[0]);
ok("…and calls it permanent", /Permanent/.test(ch));
ok("…and the old per-battle buy is gone", !/Take it back/.test(ch));
await shutChest();

/* The standings are a modal, and it outlives a reload, so it is
   opened last of the three and shut by dispatch — a positional
   click on anything underneath it lands on the overlay instead. */
stage = "public muster";
const standings = p.locator("button").filter({ hasText: /^Standings$/ }).first();
await standings.click();
await p.waitForTimeout(1400);
const st = (await p.locator("body").innerText()).replace(/\s+/g, " ");
ok("the standings name a raised muster", /1000 pts/.test(st), (st.match(/\d{3,4} pts/g) || []).join(" "));
ok("…and a smaller one", /750 pts/.test(st));
ok("…and say nothing for a general who has not bought up",
   (st.match(/\d{3,4} pts/g) || []).length === 2);
await standings.evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
await p.waitForTimeout(900);
ok("the standings close again",
   (await p.locator("div.fixed.inset-0").count()) === 0 ||
   !(await p.locator("div.fixed.inset-0").first().isVisible().catch(() => false)));

// ---- boons on the matchup card --------------------------------------
stage = "boons at the battle";
await seed({
  round: 5,
  /* Two steps against none: a 500-point gap, so two boons, which is
     the smallest gap that can show a repeat if they are not unique. */
  musterSteps: { [OLI]: 2 },
  capitals: { [OLI]: "t-lyonesse", [JOSH]: "t-averland-stirland" },
  ownership: { "t-lyonesse": OLI, "t-averland-stirland": JOSH },
  armies: { [OLI]: "t-couronne-gisoreux", [JOSH]: "t-athel-loren" },
  turn: {
    running: true, index: -1, reveal: null, battles: [], claims: {},
    orders: {
      [OLI]: { to: "t-bretonnia-south" },
      [JOSH]: { to: "t-bretonnia-south" },
      ...Object.fromEntries(G.slice(2).map((g) => [g, { to: null }])),
    },
  },
  effects: {}, idle: {}, forts: {}, roads: {}, harbours: {}, points: {}, upgrades: {},
});
await load();
const rev = p.locator("button").filter({ hasText: /^Reveal the round$/ }).first();
const ready = await until("the reveal button", async () => (await rev.count()) > 0);
ok("the round can be revealed", !!ready);
if (ready) {
  await rev.click();
  await until("the battle", async () => ((await read()).turn || {}).battles?.length);
  await p.waitForTimeout(1800);
  /* The matchups are folded away until somebody asks for them. */
  const show = p.locator("button").filter({ hasText: /^Show the matchups$/ }).first();
  if (await show.count()) { await show.click(); await p.waitForTimeout(1400); }
  /* …and then the battle itself, which is a row inside them. */
  /* The battle entry names its province, then its generals, then
     either "a battle awaits" or "your battle" when the seat is one of
     them. Match the province and accept either cue. */
  const row = p.locator("button").filter({ hasText: "Bretonnia (South)" })
                                 .filter({ hasText: /a battle awaits|your battle/ }).first();
  if (await row.count()) { await row.click(); await p.waitForTimeout(1800); }
  const card = (await p.locator("body").innerText()).replace(/\s+/g, " ");
  ok("the card calls the muster uneven", /uneven muster/.test(card));
  ok("…names what the big army brings", /1000 points/.test(card), (card.match(/\d{3,4} points/g)||[]).join(" "));
  ok("…and what the smaller one does", /500 points/.test(card));
  ok("…marks the largest army as such", /largest army on the field/.test(card));
  ok("…and explains the rate", /every 250 points less than the larger army/.test(card));
  const named = BOONS.filter((t) => card.includes(t));
  ok("…and rolls two boons for a two-step gap", named.length === 2,
     named.join(" / ") || "none found");
  ok("…which are not the same boon twice", new Set(named).size === named.length);
  await p.screenshot({ path: "/tmp/boon-card.png" });

  /* The sheet they actually read at the table. */
  const open = p.locator("button").filter({ hasText: /^Open at the table$/ }).first();
  if (await open.count()) {
    await open.click();
    await p.waitForTimeout(1800);
    const br = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    /* By the general's real name, not a name typed into the test.
       These two are whoever comes first and second in the campaign,
       and the second one has not been called Josh for a while. */
    ok("the briefing prints each army's muster",
       new RegExp(`1000 points ${generalName(OLI)}`).test(br) &&
       new RegExp(`500 points ${generalName(JOSH)}`).test(br),
       (br.match(/\d{3,4} points \w+/g) || []).join(" "));
    ok("…and no longer says the armies are level", !/points a side/.test(br));
    ok("…and prints the boons", /Boons . Compensation for smaller force/.test(br));
    ok("…naming who is owed them", /500 points against 1000/.test(br));
    const got = BOONS.filter((t) => br.includes(t));
    ok("…and both boons for a two-step gap", got.length === 2, got.join(" / ") || "none");
    ok("…listed in table order", (() => {
      const at = got.map((t) => br.indexOf(t));
      const num = got.map((t) => BOONS.indexOf(t));
      return at.every((x, i) => i === 0 || x > at[i - 1]) &&
             num.every((x, i) => i === 0 || x > num[i - 1]);
    })(), got.join(" / "));
    await p.screenshot({ path: "/tmp/boon-brief.png", fullPage: true });
  } else ok("the briefing opens", false);
}

await b.close();
if (errs.length) { console.log("\npage errors:"); errs.forEach((e) => console.log("  " + e)); }
console.log(bad || errs.length ? `\n${bad + errs.length} FAILED` : "\nuneven muster: all good");
process.exit(bad || errs.length ? 1 : 0);
