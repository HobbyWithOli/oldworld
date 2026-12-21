/* The battle, kept at the table.

   There used to be a form afterwards: slain, lost, victory points,
   standards, all worked out on paper and typed in once the game was
   over. The form is gone. Points are claimed as they are scored, and
   the only thing anybody taps is the enemy unit they have just
   destroyed — the roster says what it cost, whether it was carrying
   colours and whether their General was standing in it. A unit dies
   once, so once it is down it stays down. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qatally";
const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};

const base = await read();
const gens = base.generals.map((g) => g.id).slice(0, 2);
const region = base.territories.find((t) => t.name === "Crooked Moon Territory") || base.territories[6];
const nameOf = (id) => (base.generals.find((g) => g.id === id) || {}).name;
const theirs = ((base.rosters[gens[1]] || {}).units || []);

await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
  method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify(JSON.stringify({ ...base, round: 2, live: {},
    armies: Object.fromEntries(gens.map((g) => [g, region.id])),
    turn: { running: true, index: -1, reveal: { at: Date.now(), moves: [] },
            battles: [{ region: region.id, generals: gens,
              motive: { key: "border-dispute", generals: gens, road: null, owner: gens[0],
                        capitalOf: null, cornered: [], disputed: true, claimant: null,
                        attackers: [gens[1]], defenders: [gens[0]], siege: false } }],
            claims: {}, orders: {} },
    updatedAt: Date.now() })) });

let bad = 0;
const ok = (what, cond, extra = "") => { if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`); };

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1480, height: 1200 } });
const errs = []; let stage = "load";
p.on("pageerror", (e) => errs.push(`${stage}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(`${stage}: ${m.text()}`); });

/* Defaults to the local server; point BASE at the deployed site to
   run the same checks against what the table will actually open. */
const BASE = process.env.BASE || "http://localhost:8903";
await p.goto(`${BASE}/#${CODE}`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1400);
}
const press = async (re) => {
  const n = p.locator("button, [role=tab]").filter({ hasText: re }).first();
  if (!(await n.count())) return false;
  await n.click({ force: true }); await p.waitForTimeout(900); return true;
};
const body = async () => (await p.locator("body").innerText()).replace(/\s+/g, " ");
/* The battle entry in the round panel: its province, then how many
   armies stand on it. Matched as text, because a province name can
   carry brackets that a regex would read as a group. */
const pressBattle = async (name) => {
  /* The entry names its generals now and says "your battle" when the
     seat is one of them, so the cue is either wording. */
  const n = p.locator("button").filter({ hasText: name })
                               .filter({ hasText: /a battle awaits|your battle/ }).first();
  if (!(await n.count())) return false;
  await n.click({ force: true }); await p.waitForTimeout(1100); return true;
};
const vpFor = async (who) => {
  const m = (await body()).match(new RegExp(`${who} (\\d+) VP`));
  return m ? Number(m[1]) : null;
};

stage = "to the table";
await press(/^Close$/);
await pressBattle(region.name);
ok("the card no longer offers a form to fill in", !/Record the result/.test(await body()));
await press(/^Open at the table$/);
await press(/^The game$/);
await p.waitForTimeout(1000);

let t = await body();
ok("the battle is kept at the table", /Destroyed this battle/.test(t));
ok("...and says so", /Enter the points you earned each round/.test(t));
ok("nobody claims a standard by hand", !/Standard \+25/.test(t));
ok("nor their general", !/Their general \+50/.test(t));

// ---- the enemy's roster is the kill list -------------------------------
stage = "the kill list";
const offered = await p.locator("button[aria-label*=' points']")
  .evaluateAll((ns) => ns.map((n) => n.getAttribute("aria-label")));
ok("every enemy unit is offered", theirs.length > 0 && theirs.every((u) =>
     offered.some((lab) => lab && lab.startsWith((u.title || u.name)))),
   `${theirs.length} in their army, ${offered.length} offered`);

/* What the roster says a unit is worth is what the button says. */
const labelled = (name) => offered.find((lab) => lab && lab.startsWith(name));

/* Their General, found the way the app finds him: the character
   marked as general, or failing that the first character. He used to
   be named in here — "Exalted Sorcerer" — which is one particular
   player's character in one particular army. The moment the second
   general in the campaign was somebody else, this read as the
   General's +50 having gone missing, when all that had happened was
   that a different man was leading a different army. */
const theirChars = theirs.filter((u) => u.cat === "character");
const theirGeneral = theirChars.find((u) => u.general) || theirChars[0] || null;
const genLabel = theirGeneral && labelled(theirGeneral.title || theirGeneral.name);
ok("their army has a General to kill", !!theirGeneral,
   theirGeneral ? (theirGeneral.title || theirGeneral.name) : "no character in their roster");
ok("their General carries his 50 with him",
   genLabel && /(\d+) points$/.test(genLabel) &&
   Number(genLabel.match(/(\d+) points$/)[1]) >= (theirGeneral.per || 0) + 50,
   genLabel);

stage = "killing";
const before = await vpFor(nameOf(gens[0]));
ok("nothing is claimed to begin with", before === 0, String(before));
const btn = p.locator(`button[aria-label="${genLabel}"]`).first();
await btn.click({ force: true });
await p.waitForTimeout(1300);
const worth = Number(genLabel.match(/(\d+) points$/)[1]);
ok("killing a unit claims everything it was worth, in one tap",
   (await vpFor(nameOf(gens[0]))) === worth, `${await vpFor(nameOf(gens[0]))} of ${worth}`);
ok("...and is struck through so you can see it is gone",
   (await btn.evaluate((n) => getComputedStyle(n).textDecorationLine)) === "line-through");
ok("the General going down is recorded as such", /their general down/.test(await body()));

// ---- tapping it again puts it back on its feet -------------------------
/* Tapping the wrong regiment is the easy mistake to make on a phone in
   a pub, and the regiment you tapped is right there — so that is where
   the correction belongs, not only down in the list of entries. */
stage = "tap again";
ok("a regiment you claimed is still tappable, to take it back",
   !(await btn.isDisabled()));
await btn.click({ force: true });
await p.waitForTimeout(1300);
ok("tapping it again takes the points back", (await vpFor(nameOf(gens[0]))) === 0,
   String(await vpFor(nameOf(gens[0]))));
ok("...and it is standing again, not struck through",
   (await p.locator(`button[aria-label="${genLabel}"]`).first()
      .evaluate((n) => getComputedStyle(n).textDecorationLine)) !== "line-through");

// ---- and the entry in the list still undoes it -------------------------
stage = "undo";
await p.locator(`button[aria-label="${genLabel}"]`).first().click({ force: true });
await p.waitForTimeout(1200);
await press(/^undo$/);
ok("the entry in the list undoes it too", (await vpFor(nameOf(gens[0]))) === 0,
   String(await vpFor(nameOf(gens[0]))));
await p.locator(`button[aria-label="${genLabel}"]`).first().click({ force: true });
await p.waitForTimeout(1200);

// ---- the rounds run out and the battle is decided ----------------------
stage = "the ending";
for (let i = 0; i < 6; i++) await press(/^Next round$/);
await p.waitForTimeout(1000);
t = await body();
ok("the last round ends on a winner", new RegExp(`${nameOf(gens[0])} wins it`).test(t),
   (t.match(/\w+ wins it/) || ["none"])[0]);
ok("...with the points that decided it", /victory points to \d+/.test(t));
ok("...and one button to file it", /Record result/.test(t));
ok("...which says what it will do to the map", /takes the province/.test(t));

stage = "recording";
const stats0 = ((await read()).stats || []).length;
await press(/^Record result$/);
await p.waitForTimeout(2800);
const after = await read();
ok("the battle leaves the round", (((after.turn || {}).battles) || []).length === 0);
ok("...and is filed", (after.stats || []).length === stats0 + 1);
const filed = (after.stats || []).slice(-1)[0] || {};
const line = (filed.lines || {})[gens[0]] || {};
ok("the sheet is what was claimed at the table, not retyped",
   line.vp === worth && line.slain === 1 && line.warlord === true,
   JSON.stringify(line));
ok("and the other side is shown to have lost it",
   (((filed.lines || {})[gens[1]]) || {}).lost === 1,
   JSON.stringify((filed.lines || {})[gens[1]]));

/* ---- nothing is typed anywhere -------------------------------------
   The free-form points box is gone, so the scenario's own prize needs
   a button of its own or it cannot be claimed at all. */
stage = "no typing";
const boxes = await p.locator("input").evaluateAll((ns) =>
  ns.map((n) => n.getAttribute("aria-label") || n.getAttribute("placeholder") || "").filter(Boolean));
ok("there is no box to put points in", !boxes.some((x) => /VP|points/i.test(x)), JSON.stringify(boxes));
ok("and nothing called Anything else", !/Anything else/.test(await body()));

/* ---- the figures follow the size of the game -------------------------
   A Battle March pays 50 for the enemy General and 25 for a standard;
   larger armies pay 100 and 50, and this campaign climbs past 750. */
stage = "the larger game";
const camp = await read();
await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
  method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify(JSON.stringify({ ...camp, muster: 1000,
    turn: { ...camp.turn, battles: [{ region: region.id, generals: gens,
      motive: { key: "border-dispute", generals: gens, road: null, owner: gens[0],
                capitalOf: null, cornered: [], disputed: true, claimant: null,
                attackers: [gens[1]], defenders: [gens[0]], siege: false } }] },
    live: {}, updatedAt: Date.now() })) });
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(3000);
await press(/^Close$/);
await pressBattle(region.name);
await press(/^Open at the table$/);
await press(/^The game$/);
await p.waitForTimeout(1000);
t = await body();
ok("with larger armies the General is worth 100", /their General \+100/.test(t),
   (t.match(/their General \+\d+/) || ["none"])[0]);
ok("...and colours 50", /colours \+50/.test(t), (t.match(/colours \+\d+/) || ["none"])[0]);
const big = await p.locator(`button[aria-label^="${theirGeneral.title || theirGeneral.name}"]`)
  .first().getAttribute("aria-label");
ok("...so their General costs 50 more to kill than he did",
   Number(big.match(/(\d+) points$/)[1]) === worth + 50, `${big} against ${worth} before`);

/* ---- troves or a landmark, never both --------------------------------
   objectiveFor gives a battle one or the other. The trove button was
   offered whatever was on the table, so a third of all battles invited
   a general to claim treasure that was not there — and the scoring
   summary listed both for everyone. */
stage = "the objective";
const hashOf = (x) => { let h = 2166136261;
  for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h); };
const mark = base.territories.find((t) => hashOf(t.id) % 6 >= 4);
const hoard = base.territories.find((t) => hashOf(t.id) % 6 < 4);
ok("the map has both kinds of ground", !!mark && !!hoard,
   `${mark && mark.name} / ${hoard && hoard.name}`);

const atBattle = async (region, muster) => {
  const c0 = await read();
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify({ ...c0, round: 2, muster, live: {},
      armies: Object.fromEntries(gens.map((g) => [g, region.id])),
      turn: { running: true, index: -1, reveal: { at: Date.now(), moves: [] },
              battles: [{ region: region.id, generals: gens,
                motive: { key: "border-dispute", generals: gens, road: null, owner: gens[0],
                          capitalOf: null, cornered: [], disputed: true, claimant: null,
                          attackers: [gens[1]], defenders: [gens[0]], siege: false } }],
              claims: {}, orders: {} }, updatedAt: Date.now() })) });
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForTimeout(3000);
  await press(/^Close$/);
  await pressBattle(region.name);
  await press(/^Open at the table$/);
  await press(/^The game$/);
  await p.waitForTimeout(900);
  const game = await body();
  await press(/^Scenario$/);
  await p.waitForTimeout(900);
  return { game, sheet: await body() };
};

let v = await atBattle(mark, 500);
ok("a landmark battle offers no trove", !/Trove( \d)? \+\d+/.test(v.game));
ok("...and does offer the landmark", /Landmark \+\d+/.test(v.game));
ok("...and the scoring lists only the landmark",
   /Strategic landmark \+\d+ at/.test(v.sheet) && !/Treasure troves \+\d+ each/.test(v.sheet));

v = await atBattle(hoard, 500);
ok("a trove battle offers the trove", /Trove( \d)? \+\d+/.test(v.game));
ok("...and no landmark", !/Landmark \+\d+/.test(v.game));
ok("...and the scoring lists only the troves",
   /Treasure troves \+\d+ each/.test(v.sheet) && !/Strategic landmark \+\d+ at/.test(v.sheet));

/* ---- the ground is scored round by round -----------------------------
   Hold a trove at the end of your turn and it pays; hold it again next
   round and it pays again. So each trove is a thing you are either
   holding this round or not — one button per trove on the table, which
   comes back up empty when the round moves on. It used to be a single
   "+10" you could tap as many times as you had patience for. */
stage = "ground, round by round";
await press(/^The game$/);
await p.waitForTimeout(900);
const troves = p.locator("button[aria-pressed]").filter({ hasText: /^Trove( \d)? \+\d+$/ });
const nTroves = await troves.count();
const want = /Three treasure troves/.test(v.sheet) ? 3 : 2;
ok("one button for each trove on the table", nTroves === want, `${nTroves}, wanted ${want}`);

const me0 = nameOf(gens[0]);
const vp0 = await vpFor(me0);
await troves.first().click({ force: true });
await p.waitForTimeout(1200);
const oneTrove = (await vpFor(me0)) - vp0;
ok("holding a trove pays once", oneTrove > 0, `+${oneTrove}`);
ok("...and the button shows it is held",
   (await troves.first().getAttribute("aria-pressed")) === "true");

await troves.first().click({ force: true });
await p.waitForTimeout(1200);
ok("tapping it again gives the ground back", (await vpFor(me0)) === vp0,
   `${await vpFor(me0)} of ${vp0}`);

await troves.first().click({ force: true });
await p.waitForTimeout(1200);
await troves.first().click({ force: true });
await p.waitForTimeout(1200);
ok("the same trove cannot be claimed twice in one round",
   (await vpFor(me0)) === vp0, `${await vpFor(me0)} — should be back to ${vp0}`);

/* Two different troves in the same round do both pay. */
await troves.first().click({ force: true });
await p.waitForTimeout(1100);
await troves.nth(1).click({ force: true });
await p.waitForTimeout(1200);
ok("two troves held in one round pay twice",
   (await vpFor(me0)) === vp0 + oneTrove * 2, `${await vpFor(me0)} of ${vp0 + oneTrove * 2}`);

await press(/^Next round$/);
await p.waitForTimeout(1000);
ok("the new round starts with the ground unclaimed",
   (await troves.first().getAttribute("aria-pressed")) === "false");
ok("...but the points from last round are kept",
   (await vpFor(me0)) === vp0 + oneTrove * 2, String(await vpFor(me0)));
await troves.first().click({ force: true });
await p.waitForTimeout(1200);
ok("...and it can be held again, for more",
   (await vpFor(me0)) === vp0 + oneTrove * 3, `${await vpFor(me0)} of ${vp0 + oneTrove * 3}`);

/* ---- the counter stops, and the field is counted ---------------------
   A game is five rounds, or six above a Battle March, and Drawn-out
   Conflict is worth exactly one more. So there is a last round. It used
   to climb for ever, which made "round 14 of 5" a thing you could sit
   and look at.

   And at the end, Dead or Fled: a regiment still on the table is worth
   half its points if it is running or has been cut to a quarter. Half
   the POINTS, not half the bounty — nobody's General died and no
   colours were taken — and rounded up. */
stage = "the end of the field";
const rounds = Number((await body()).match(/of (\d+)/)?.[1] || 5);
for (let i = 0; i < rounds + 6; i++) await press(/^Next round$|^Another round$/);
const endBtn = p.locator("button").filter({ hasText: /^No more rounds$|^Another round$|^Next round$/ }).first();
ok("the round counter stops at the end of the game",
   (await endBtn.innerText()) === "No more rounds", await endBtn.innerText());
ok("...and the button is spent", await endBtn.isDisabled());
ok("...and it did not run past the extra Drawn-out round",
   !/of \d+\s*$/.test((await body()).match(/Round (\d+) of/)?.[0] || "")
   || Number((await body()).match(/Round (\d+) of/)?.[1] || 0) <= rounds + 1,
   (await body()).match(/Round \d+ of \d+|After \d+ rounds/)?.[0]);

const fled = p.locator('button[aria-label*="fleeing or broken"]');
const nFled = await fled.count();
ok("the field is counted at the end", nFled >= 1, `${nFled} still standing`);
const fledLabel = await fled.first().getAttribute("aria-label");
const fledWorth = Number(fledLabel.match(/, (\d+) points$/)[1]);
const vpBefore = await vpFor(me0);
await fled.first().click({ force: true });
await p.waitForTimeout(1300);
ok("a regiment left running pays half", (await vpFor(me0)) === vpBefore + fledWorth,
   `+${(await vpFor(me0)) - vpBefore}, wanted ${fledWorth}`);
ok("...and the tick shows it is counted",
   (await fled.first().getAttribute("aria-pressed")) === "true");

/* Half of the POINTS. A regiment carrying colours is worth its points
   plus 25 to destroy, but only half its points if it merely ran, so
   the half must be strictly less than half the kill value. */
const killRow = p.locator("button[aria-label$=' points']").filter({ hasNotText: /fleeing/ });
const kills = await killRow.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
const sameUnit = kills.find((k) => fledLabel.startsWith(k.split(",")[0]));
if (sameUnit) {
  const killWorth = Number(sameUnit.match(/(\d+) points$/)[1]);
  ok("half is half the points, not half the bounty",
     fledWorth <= Math.ceil(killWorth / 2),
     `${fledWorth} against ${killWorth} destroyed`);
}

await fled.first().click({ force: true });
await p.waitForTimeout(1300);
ok("ticking it again takes it back", (await vpFor(me0)) === vpBefore,
   `${await vpFor(me0)} of ${vpBefore}`);

/* ---- the prize runs out of regiments ---------------------------------
   "Unit in their half" is paid per regiment standing there, so it
   cannot be claimed more often than you have regiments left: what you
   brought, less what is dead by the end. It used to be a button you
   could tap all evening. */
stage = "the prize";
const prizeBtn = p.locator("button").filter({ hasText: /Unit in their half \+\d+/ }).first();
if (await prizeBtn.count()) {
  const readCap = async () => {
    const m = (await prizeBtn.innerText()).match(/(\d+)\s*\/\s*(\d+)/);
    return m ? { got: Number(m[1]), cap: Number(m[2]) } : null;
  };
  const start = await readCap();
  ok("the prize says how many are left to claim", !!start, await prizeBtn.innerText());
  ok("...and starts with none claimed", start && start.got === 0, JSON.stringify(start));
  ok("...capped at the regiments still standing", start && start.cap > 0, JSON.stringify(start));

  for (let i = 0; i < start.cap + 3; i++) {
    if (await prizeBtn.isDisabled()) break;
    await prizeBtn.click({ force: true });
    await p.waitForTimeout(700);
  }
  const atCap = await readCap();
  ok("it stops when the regiments run out", atCap && atCap.got === atCap.cap,
     JSON.stringify(atCap));
  ok("...and the button is spent", await prizeBtn.isDisabled());

  const take = p.locator('button[aria-label^="Take back one"]').first();
  ok("a claim can be taken back", await take.count() > 0);
  await take.click({ force: true });
  await p.waitForTimeout(900);
  const after = await readCap();
  ok("...one at a time", after && after.got === atCap.got - 1, JSON.stringify(after));
  ok("...which lets you claim again", !(await prizeBtn.isDisabled()));

  /* The cap is what you brought LESS what is dead, so it has to fall
     when one of yours goes down. Testing the rule on its own and the
     wiring on its own would both pass even if the wrong general's
     losses were being counted — this is the check that would not. */
  const capBefore = (await readCap()).cap;
  const switcher = p.locator("select").filter({ hasText: new RegExp(nameOf(gens[1])) }).first();
  if (await switcher.count()) {
    await switcher.selectOption(gens[1]);
    await p.waitForTimeout(1200);
    // as the other general, destroy one of ours
    const mine = p.locator("button[aria-label$=' points']").filter({ hasNotText: /fleeing/ }).first();
    await mine.click({ force: true });
    await p.waitForTimeout(1300);
    await switcher.selectOption(gens[0]);
    await p.waitForTimeout(1300);
    const capAfter = (await readCap()).cap;
    ok("losing a regiment lowers what the prize can pay",
       capAfter === capBefore - 1, `${capBefore} → ${capAfter}`);
  }
}

/* And the scoring summary is scored by the same figures as the buttons. */
v = await atBattle(mark, 500);
ok("the summary uses a Battle March's figures below 750",
   /The King is Dead \+50/.test(v.sheet) && /Trophies of War \+25/.test(v.sheet),
   (v.sheet.match(/The King is Dead \+\d+/) || ["none"])[0]);
ok("...and cites the Companion for them", /Companion p27/.test(v.sheet));
v = await atBattle(mark, 1000);
ok("...and the rulebook's above it",
   /The King is Dead \+100/.test(v.sheet) && /Trophies of War \+50/.test(v.sheet),
   (v.sheet.match(/The King is Dead \+\d+/) || ["none"])[0]);
ok("...citing the rulebook instead", /rulebook p200/.test(v.sheet));

ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nthe battle at the table: all good");
process.exit(bad ? 1 : 0);
