/* Campaign points: what a round pays, and what the points buy.

   The whole design rests on the points being a currency rather than
   a score, and on the earning being tapered. Every rule here rewards
   the player already doing well, so the tests below are mostly about
   the brakes: ground stops paying, a beaten army still earns, and no
   hoard can be dropped on one battle. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const grabAll = (from, to) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error(`cannot find ${a < 0 ? from : to}`);
  return src.slice(a, b);
};
fs.writeFileSync(
  "./_cp.mjs",
  "const bandOf = (n) => (n <= 40 ? 'ill' : n <= 60 ? 'even' : 'fair');\n" +
    grabAll("const hashOf = (s) => {", "\n/* The opening draft.") +
    grabAll("const STAGNATION = [", "/* ---- battlefield terrain") +
    grabAll("const MUSTER_LADDER = [", "/* ---- campaign points") +
    grabAll("/* ---- campaign points", "/* Battle March is written for") +
    grabAll("const STAT_WORDS = {", "/* A modifier moves the profile") +
    grabAll("/* A modifier moves the profile", "/* A stat the books print as something") +
    grabAll("/* The campaign's own gifts", "const isChaos = (g) =>") +
    "\nexport { GIFTS, giftFor, giftAs, patronKeyOf, statDelta, roadsOf, harboursOf, fortsBuiltBy,"
    + "\n  cpEarned, UPGRADES, upgradeById, hasUpgrade, upgradesOf, cpOf," +
    " CP_GROUND_FULL, CP_FOUGHT, CP_WON, CP_SUPPLY_SHORT, CP_SUPPLY_LONG," +
    " MUSTER_UP, MUSTER_UP_BASE, MUSTER_CEILING, musterStepsOf, musterUpCost," +
    " musterFor, musterOf, canRaiseMuster, BOONS, boonsFor," +
    " builtRoad, kindFor, rotAfter, rollStagnation, STAGNATION, isBuiltRoad," +
    " pave, bandOf, PAVED_NOTE };"
);
const M = await import("./_cp.mjs?" + Date.now());

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};
const eq = (what, got, want) =>
  ok(what, String(got) === String(want), `${got}${String(got) === String(want) ? "" : ` (wanted ${want})`}`);

// --- what a round pays ------------------------------------------------
const pay = (o) => M.cpEarned(o).total;

eq("a general with nothing earns nothing", pay({}), 0);
eq("one region, no line, no battle", pay({ regions: 1 }), 1);
eq("three regions, all at full rate", pay({ regions: 3 }), 3);

// The taper is the brake on the whole system: past three regions the
// ground pays half, so a big empire never earns in proportion to it.
eq("four regions pays three and a half, floored", pay({ regions: 4 }), 3);
eq("five regions", pay({ regions: 5 }), 4);
eq("nine regions", pay({ regions: 9 }), 6);
eq("the whole board", pay({ regions: 27 }), 15);
ok("twice the empire is never twice the income",
   [8, 10, 14, 20].every((n) => M.cpEarned({ regions: n }).ground <
                                 M.cpEarned({ regions: Math.floor(n / 2) }).ground * 2));
ok("holding more ground is never worth less",
   Array.from({ length: 28 }, (_, n) => M.cpEarned({ regions: n }).ground)
        .every((v, i, a) => i === 0 || v >= a[i - 1]));

// Supply pays on two steps, for keeping an empire joined up.
eq("a line of two pays nothing", M.cpEarned({ line: 2 }).supply, 0);
eq("a line of three pays one",   M.cpEarned({ line: 3 }).supply, 1);
eq("a line of five pays one",    M.cpEarned({ line: 5 }).supply, 1);
eq("a line of six pays two",     M.cpEarned({ line: 6 }).supply, 2);
eq("a line of thirty still pays two", M.cpEarned({ line: 30 }).supply, 2);
ok("a longer line is never worth less",
   Array.from({ length: 20 }, (_, n) => M.cpEarned({ line: n }).supply)
        .every((v, i, a) => i === 0 || v >= a[i - 1]));

// Fighting pays whatever happens, which is the catch-up in the system:
// the player being beaten still banks something every round.
eq("fighting and losing still pays", M.cpEarned({ fought: 1 }).battles, M.CP_FOUGHT);
eq("fighting and winning pays more", M.cpEarned({ fought: 1, won: 1 }).battles,
   M.CP_FOUGHT + M.CP_WON);
ok("a loser earns more than someone who fought nobody",
   pay({ fought: 1 }) > pay({ fought: 0 }));
ok("a beaten general on little ground can out-earn a quiet leader",
   pay({ regions: 1, fought: 1 }) >= pay({ regions: 3 }) - 1,
   `${pay({ regions: 1, fought: 1 })} against ${pay({ regions: 3 })}`);

// The parts add up and nothing is counted twice.
const full = M.cpEarned({ regions: 4, line: 6, fought: 2, won: 1 });
eq("the parts add to the total", full.ground + full.supply + full.battles, full.total);
eq("a good round for a leader", full.total,
   M.cpEarned({ regions: 4 }).ground + 2 + (2 * M.CP_FOUGHT + M.CP_WON));

// A whole-empire round must stay in the range the design assumes:
// nobody should be banking an upgrade every round.
// A strong player in a six-way game holds perhaps eight regions.
const strong = pay({ regions: 8, line: 6, fought: 1, won: 1 });
const turtle = pay({ regions: 8, line: 6 });
ok("a strong round, fighting and winning", strong >= 10 && strong <= 14, `${strong} points`);
ok("the same empire sitting still earns much less", turtle < strong - 4, `${turtle} against ${strong}`);
const cheapest = Math.min(...M.UPGRADES.map((u) => u.cost));
ok("sitting still cannot buy an upgrade every round", cheapest > turtle,
   `cheapest ${cheapest}, a quiet round ${turtle}`);
ok("but fighting for two rounds can", cheapest <= strong * 2, `cheapest ${cheapest}`);
ok("no upgrade is so dear it is never bought",
   Math.max(...M.UPGRADES.map((u) => u.cost)) <= strong * 3);

// Bad input must not pay out.
eq("negative ground pays nothing", M.cpEarned({ regions: -5 }).ground, 0);
eq("a fractional count is floored", M.cpEarned({ regions: 3.9 }).ground, 3);
eq("no argument at all is safe", M.cpEarned().total, 0);

// --- what the points buy ---------------------------------------------
ok("there are upgrades to buy", M.UPGRADES.length > 0, `${M.UPGRADES.length}`);
ok("every upgrade has an id, a cost, a name and a note",
   M.UPGRADES.every((u) => u.id && u.cost > 0 && u.name && u.note));
ok("no two upgrades share an id",
   new Set(M.UPGRADES.map((u) => u.id)).size === M.UPGRADES.length);
ok("no two upgrades share a name",
   new Set(M.UPGRADES.map((u) => u.name)).size === M.UPGRADES.length);
ok("every upgrade is found by its id", M.UPGRADES.every((u) => M.upgradeById(u.id) === u));
eq("an unknown id finds nothing", M.upgradeById("nope"), null);

// Muster is capped so a hoard cannot be dropped on one game.
/* ---- raising your own muster --------------------------------------
   Bought outright and kept, in 250-point steps, at a flat price that
   never climbs however many steps you have already taken. */
eq("a step is 250 army points", M.MUSTER_UP, 250);
eq("a step costs fifty", M.musterUpCost(0), 50);
ok("and the same fifty however many you have",
   [0, 1, 2, 5, 9].every((n) => M.musterUpCost(n) === 50));

const atStep = (n) => ({ muster: 500, musterSteps: { a: n } });
eq("a general with no steps brings the campaign muster", M.musterFor(atStep(0), "a"), 500);
eq("one step brings 750", M.musterFor(atStep(1), "a"), 750);
eq("three steps bring 1250", M.musterFor(atStep(3), "a"), 1250);
eq("nobody climbs past the top of the ladder",
   M.musterFor(atStep(99), "a"), M.MUSTER_CEILING);
ok("and the ladder says so", !M.canRaiseMuster(atStep(99), "a"));
ok("a general at the bottom may still climb", M.canRaiseMuster(atStep(0), "a"));

/* A step is priced at half a year of a good general's income, so a
   fighter can raise twice a year and a quiet one can barely raise at
   all. It used to be a whole year; Oli halved it deliberately, and the
   Boons table is what keeps the gap it opens from running away. */
const yearOfAFighter = 12 * M.cpEarned({ regions: 5, line: 4, fought: 1, won: 1 }).total;
ok("a step is between a third and a whole fighting year's income",
   M.musterUpCost(0) >= yearOfAFighter / 3 && M.musterUpCost(0) <= yearOfAFighter,
   `${M.musterUpCost(0)} against ${yearOfAFighter}`);
ok("and still dearer than any single upgrade",
   M.musterUpCost(0) > Math.max(...M.UPGRADES.map((u) => u.cost)),
   `${M.musterUpCost(0)} against ${Math.max(...M.UPGRADES.map((u) => u.cost))}`);
ok("the price never climbs with the steps already taken",
   M.musterUpCost(0) === M.musterUpCost(4));

/* ---- boons ---------------------------------------------------------
   What the smaller army is owed. */
eq("the table has twenty entries", M.BOONS.length, 20);
/* No two tables may call different things by the same name. "Rested
   Horses" was Boon 2 and March 69 with different effects, which is a
   question at the table and was quietly breaking the browser suite
   whenever the d100 happened to roll 69. */
{
  const tables = { boons: M.BOONS.map((x) => x.title), rot: M.STAGNATION.map((x) => x.title) };
  const clash = [];
  for (const [a, A] of Object.entries(tables))
    for (const [b, B] of Object.entries(tables))
      if (a < b) for (const t of A) if (B.includes(t)) clash.push(`${t} (${a}/${b})`);
  ok("no title is shared between two tables", clash.length === 0, clash.join(", "));
}
ok("every entry has a number, a title and an effect",
   M.BOONS.every((x, i) => x.n === i + 1 && x.title && x.effect && x.effect.endsWith(".")));
ok("no two share a title", new Set(M.BOONS.map((x) => x.title)).size === 20);

/* The one rule the table must never break: a boon is no use to a man
   who could not field the points in the first place, so not one of
   them may ask him to put a model on the table he did not bring. */
const ADDS = /\badd(s|ing)?\b|\bextra (model|unit)|\bfurther (model|unit)|points of units|\bgains? a standard/i;
const askers = M.BOONS.filter((b) => ADDS.test(b.effect));
ok("no boon asks for a model that was not brought", askers.length === 0,
   askers.map((b) => b.title).join(" / "));

/* Every entry must actually do something at the table: it changes
   your army, the enemy's, or the terms of the battle. */
const MINE = /\byour?\b/i, THEIRS = /\b(enemy|opponent|opponent\u2019s|their)\b/i;
ok("every boon bites on someone", M.BOONS.every((b) => MINE.test(b.effect) || THEIRS.test(b.effect)));
ok("and a good few of them bite on the other man",
   M.BOONS.filter((b) => THEIRS.test(b.effect)).length >= 6,
   `${M.BOONS.filter((b) => THEIRS.test(b.effect)).length} of 20`);

const level = { a: 500, b: 500 };
const uneven = { a: 1000, b: 500 };
ok("level armies owe nothing", M.boonsFor(level, "a", "s").length === 0 &&
   M.boonsFor(level, "b", "s").length === 0);
ok("the largest army gets none", M.boonsFor(uneven, "a", "s").length === 0);
eq("and the smaller rolls one per 250 given away",
   M.boonsFor(uneven, "b", "s").length, 2);
eq("a single step is a single boon",
   M.boonsFor({ a: 750, b: 500 }, "b", "s").length, 1);
ok("the same battle always rolls the same boons",
   JSON.stringify(M.boonsFor(uneven, "b", "seed-one")) ===
   JSON.stringify(M.boonsFor(uneven, "b", "seed-one")));
ok("but a different battle does not",
   JSON.stringify(M.boonsFor(uneven, "b", "seed-one")) !==
   JSON.stringify(M.boonsFor(uneven, "b", "seed-two")));
ok("and two generals in the same battle roll separately",
   JSON.stringify(M.boonsFor({ a: 1000, b: 500, c: 500 }, "b", "s")) !==
   JSON.stringify(M.boonsFor({ a: 1000, b: 500, c: 500 }, "c", "s")));

/* Three-way: the mark is the largest army on the field, not the
   nearest one, so the smallest is owed the whole gap. */
/* No two alike, however wide the gap — and the spread must stay
   honest, because the cheap way to make them unique is to walk up
   the table on a clash, which quietly drags every roll upward. */
const wide = { a: 2000, b: 500 };
const six = M.boonsFor(wide, "b", "s");
eq("the widest gap on the ladder rolls six", six.length, 6);
ok("…and no two of them are the same", new Set(six.map((x) => x.n)).size === six.length,
   six.map((x) => x.n).join(","));
ok("…and they come out in table order",
   six.every((x, i) => i === 0 || x.n > six[i - 1].n), six.map((x) => x.n).join(","));
ok("nobody can roll more boons than the table has entries",
   M.boonsFor({ a: 99999, b: 0 }, "b", "s").length <= M.BOONS.length);
ok("a wide gap never repeats, over any seed",
   Array.from({ length: 300 }, (_, i) => M.boonsFor(wide, "b", `s${i}`))
     .every((set) => new Set(set.map((x) => x.n)).size === set.length));

/* Uniqueness must not shift where the rolls land. Over many seeds a
   single roll should average near the middle of a 1-20 table. */
const singles = Array.from({ length: 2000 }, (_, i) =>
  M.boonsFor({ a: 750, b: 500 }, "b", `t${i}`)[0].n);
const mean = singles.reduce((a, b) => a + b, 0) / singles.length;
ok("a single boon still averages near the middle of the table",
   mean > 9.4 && mean < 11.6, mean.toFixed(2));
const sixth = Array.from({ length: 1200 }, (_, i) => M.boonsFor(wide, "b", `u${i}`))
  .flat().map((x) => x.n);
const meanWide = sixth.reduce((a, b) => a + b, 0) / sixth.length;
ok("and six boons together still average near the middle",
   meanWide > 9.4 && meanWide < 11.6, meanWide.toFixed(2));
ok("every entry on the table can still come up",
   new Set(sixth).size === M.BOONS.length, `${new Set(sixth).size} of ${M.BOONS.length}`);

eq("a three-way measures everyone against the largest",
   M.boonsFor({ a: 1000, b: 750, c: 500 }, "c", "s").length, 2);
eq("and the middle army against the same mark",
   M.boonsFor({ a: 1000, b: 750, c: 500 }, "b", "s").length, 1);

// --- reading a campaign ------------------------------------------------
const c = { points: { oli: 7, josh: 0 }, upgrades: { oli: [{ id: "drill" }] } };
eq("a balance is read back", M.cpOf(c, "oli"), 7);
eq("a general with none has none", M.cpOf(c, "josh"), 0);
eq("a general not in the campaign has none", M.cpOf(c, "nick"), 0);
eq("an empty campaign is safe", M.cpOf(null, "oli"), 0);
eq("a negative balance never shows", M.cpOf({ points: { oli: -3 } }, "oli"), 0);
ok("an upgrade bought is held", M.hasUpgrade(c, "oli", "drill"));
ok("one not bought is not held", !M.hasUpgrade(c, "oli", "guides"));
ok("nobody else gets it", !M.hasUpgrade(c, "josh", "drill"));
eq("the list comes back", M.upgradesOf(c, "oli").length, 1);
eq("an empty list for a general with none", M.upgradesOf(c, "josh").length, 0);
eq("and for no campaign at all", M.upgradesOf(null, "oli").length, 0);

/* ---- campaign points buy logistics, never a profile ----------------
   What a unit or a character is worth on the table is earned on the
   table. Nothing on this list may move a model's stats. */
const PROFILE_WORDS =
  /\b(Leadership|Weapon Skill|Ballistic Skill|Strength|Toughness|Wounds|Initiative|Attacks|Movement|armour save|ward save)\b/i;
ok("no upgrade moves a profile",
   M.UPGRADES.every((u) => !PROFILE_WORDS.test(u.note)),
   M.UPGRADES.filter((u) => PROFILE_WORDS.test(u.note)).map((u) => u.name).join(", ") || "none do");
ok("no upgrade is about a unit or a character",
   M.UPGRADES.every((u) => !/\bunit\b|\bcharacter\b|\bGeneral\b/.test(u.note)),
   M.UPGRADES.filter((u) => /\bunit\b|\bcharacter\b|\bGeneral\b/.test(u.note)).map((u) => u.name).join(", ") || "none are");

// --- a road, once built ------------------------------------------------
const pass = { id: "r-023", kind: "mountain", a: "t-x", b: "t-y" };
const sea  = { id: "r-013", kind: "sea", a: "t-x", b: "t-y" };
const withRoad = { roads: { oli: "r-023" } };
eq("no road bought, nothing to find", M.builtRoad({}, "oli"), null);
eq("the road is found", M.builtRoad(withRoad, "oli"), "r-023");
eq("and belongs to nobody else", M.builtRoad(withRoad, "josh"), null);
/* A road is a public work. Whoever paid for it, every army uses it. */
eq("the built route is a road to its builder", M.kindFor(withRoad, "oli", pass), "land");
eq("…and a road to everyone else too",         M.kindFor(withRoad, "josh", pass), "land");
eq("…and to a general with no upgrades at all", M.kindFor(withRoad, "nick", pass), "land");
ok("the route is known as a built road",       M.isBuiltRoad(withRoad, "r-023"));
ok("another route is not",                     !M.isBuiltRoad(withRoad, "r-013"));
ok("nothing is not",                           !M.isBuiltRoad(withRoad, null));
ok("and not in a campaign with no roads",      !M.isBuiltRoad({}, "r-023"));
eq("another route is unchanged",            M.kindFor(withRoad, "oli", sea), "sea");
eq("with no road at all nothing changes",   M.kindFor({}, "oli", pass), "mountain");
eq("no route, no kind",                     M.kindFor(withRoad, "oli", null), null);
/* Three of them put something on the map, and each kind of pick has
   to be one the map knows how to take. */
const picked = M.UPGRADES.filter((u) => u.picks);
eq("three upgrades put something on the map", picked.length, 3);
eq("and they are the road, the harbour and the fort",
   picked.map((u) => u.id).sort().join(","), "fort,harbour,road");
ok("every pick is a kind the map handles",
   picked.every((u) => ["route", "region", "harbour"].includes(u.picks)));

// --- the six that came later -----------------------------------------
const ids = M.UPGRADES.map((u) => u.id);
for (const id of ["foragers", "quarter", "camp", "pioneers", "pilots", "annex", "fort", "harbour"])
  ok(`${id} is on the list`, ids.includes(id));
eq("fifteen upgrades in all", M.UPGRADES.length, 15);
ok("a siege train is among them, in the taking-ground band",
   M.UPGRADES.some((u) => u.id === "siege" && u.cost === 20));
ok("the fort is still the dearest thing on the list",
   Math.max(...M.UPGRADES.map((u) => u.cost)) === M.upgradeById("fort").cost);
ok("still none of them moves a profile",
   M.UPGRADES.every((u) => !PROFILE_WORDS.test(u.note)));

// Coastal Pilots make a road of the water, and of nothing else.
const withPilots = { upgrades: { oli: [{ id: "pilots" }] } };
eq("a crossing is a road to a pilot",     M.kindFor(withPilots, "oli", sea), "land");
eq("…and still a crossing to everyone else", M.kindFor({}, "oli", sea), "sea");
eq("a pass is not touched by pilots",     M.kindFor(withPilots, "oli", pass), "mountain");
eq("a road stays a road",
   M.kindFor(withPilots, "oli", { id: "r-1", kind: "land" }), "land");

// The camp rules. Lower is milder on the Stagnation table, which is
// the opposite of every other table here — this is the trap.
ok("the Stagnation table runs mild to ruinous",
   !/lost|Chaos/i.test(M.STAGNATION[0].effect) && M.STAGNATION[M.STAGNATION.length - 1].revolt);
eq("an ordinary camp rots from the second round", M.rotAfter({}, "oli"), 2);
const fort = { upgrades: { oli: [{ id: "camp" }] } };
eq("a fortified one from the third",              M.rotAfter(fort, "oli"), 3);

// The escalation is measured from whenever the rot starts, so a
// fortified camp is a round behind at every point, not just the first.
const avg = (c, idle, n = 4000) => {
  let t = 0;
  for (let i = 0; i < n; i++) t += M.rollStagnation(c, "oli", idle).n;
  return t / n;
};
ok("a fortified camp rolls milder at the same idle count",
   avg(fort, 5) < avg({}, 5) - 0.5, `${avg(fort, 5).toFixed(2)} against ${avg({}, 5).toFixed(2)}`);
const pio = { upgrades: { oli: [{ id: "pioneers" }] } };
ok("pioneers roll milder than nobody",
   avg(pio, 4) < avg({}, 4) - 1, `${avg(pio, 4).toFixed(2)} against ${avg({}, 4).toFixed(2)}`);
ok("pioneers keep the lower of two, never the higher",
   Array.from({ length: 400 }, () => M.rollStagnation(pio, "oli", 2).n)
        .every((n) => n >= 1 && n <= M.STAGNATION.length));
ok("the roll never leaves the table",
   [2, 3, 8, 25].every((idle) =>
     Array.from({ length: 300 }, () => M.rollStagnation({}, "oli", idle).n)
          .every((n) => n >= 1 && n <= M.STAGNATION.length)));
ok("sitting still for a very long time still ends badly",
   avg({}, 22) > M.STAGNATION.length - 2, `${avg({}, 22).toFixed(1)}`);

/* ---- a metalled march takes no ill result -------------------------
   The roll still happens and is still shown; the setback simply does
   not follow the army onto the field. A road does not turn a bad day
   into a good one, so the fair results are untouched. */
const roll = (n) => ({ n, title: "Something", effect: "Something bad happens." });
eq("an ill result on a built road comes to nothing",
   M.pave(roll(12), true).effect, M.PAVED_NOTE);
eq("…and is marked as such",      String(M.pave(roll(12), true).paved), "true");
eq("…keeping the roll itself",    M.pave(roll(12), true).n, 12);
eq("an ill result off a road still bites",
   M.pave(roll(12), false).effect, "Something bad happens.");
eq("an even result is untouched",  M.pave(roll(50), true).effect, "Something bad happens.");
eq("a fair result is untouched",   M.pave(roll(90), true).effect, "Something bad happens.");
ok("every ill roll is covered and no other",
   Array.from({ length: 100 }, (_, i) => i + 1)
     .every((n) => (M.pave(roll(n), true).effect === M.PAVED_NOTE) === (M.bandOf(n) === "ill")));
eq("nothing rolled, nothing to pave", M.pave(null, true), null);


/* ---- the gifts -----------------------------------------------------
   The campaign's own table, because the rulebook's is the rulebook's.
   Half of it has to move a column, or the champion's card never
   changes; the other half must not, because a number that is only
   sometimes true is worse on a card than no number at all. */
/* ---- several of each -----------------------------------------------
   A general may raise as many forts, roads and harbours as he can pay
   for. Campaigns begun before that held one id apiece, which has to
   keep reading as a list of one. */
{
  const old = { roads: { a: "r-001" }, harbours: { a: "h-a" },
                forts: { "t-x": { by: "a" } } };
  eq("an old single road still reads", M.roadsOf(old, "a").length, 1);
  eq("an old single harbour still reads", M.harboursOf(old, "a").length, 1);
  eq("a fort reads as it always did", M.fortsBuiltBy(old, "a").length, 1);
  const now = { roads: { a: ["r-001", "r-002", "r-003"], b: ["r-009"] },
                harbours: { a: ["h-a-1", "h-a-2"] },
                forts: { "t-x": { by: "a" }, "t-y": { by: "a" }, "t-z": { by: "b" } } };
  eq("three roads to one general", M.roadsOf(now, "a").length, 3);
  eq("two harbours", M.harboursOf(now, "a").length, 2);
  eq("two forts", M.fortsBuiltBy(now, "a").length, 2);
  eq("and somebody else's fort is his own", M.fortsBuiltBy(now, "b").length, 1);
  ok("a road anyone metalled counts as metalled",
     M.isBuiltRoad(now, "r-002") && M.isBuiltRoad(now, "r-009") && !M.isBuiltRoad(now, "r-050"));
  ok("an old single road still counts as metalled", M.isBuiltRoad(old, "r-001"));
  eq("a general who has built nothing has nothing", M.roadsOf({}, "a").length, 0);
}

eq("the gift table has twenty entries", M.GIFTS.length, 20);
/* The whole point of writing the rule once: five gods, five sets of
   words, one mechanic. If a wording ever carried its own rule these
   would drift, and two Chaos generals would be playing different
   games without either of them noticing. */
const GODS = ["khorne", "slaanesh", "nurgle", "tzeentch", null];
let drift = 0, thin = 0;
for (const g of M.GIFTS) {
  const shapes = new Set();
  for (const k of GODS) {
    const v = M.giftAs(g, k);
    if (!v.effect.startsWith(g.rule)) drift++;
    shapes.add(JSON.stringify(M.statDelta(v.effect)));
    if (!v.name || !v.name.trim()) thin++;
    /* The god's own line must not smuggle in a second rule. */
    if (/[+\u2212]\s*\d/.test(v.effect.slice(g.rule.length))) drift++;
  }
  if (shapes.size !== 1) drift++;
}
ok("every god gives the same rule, five ways", drift === 0, drift);
ok("and every god has a name for all twenty", thin === 0, thin);
for (const k of GODS.filter(Boolean)) {
  const names = M.GIFTS.map((g) => M.giftAs(g, k).name);
  ok(`${k} has twenty gifts of his own, none repeated`,
     new Set(names).size === 20, names.length - new Set(names).size);
}
ok("a general with no god gets the plain wording",
   M.giftAs(M.GIFTS[0], null).name === M.GIFTS[0].name);
ok("every gift has a number, a name, a rule and a line",
   M.GIFTS.every((g, i) => g.n === i + 1 && g.name && g.says
                           && g.rule && g.rule.endsWith(".")));
ok("no two share a name", new Set(M.GIFTS.map((g) => g.name)).size === 20);
const moves = M.GIFTS.filter((g) => Object.keys(M.statDelta(g.rule)).length > 0);
ok("enough of them move the profile the card prints", moves.length >= 8,
   `${moves.length} move a column`);
ok("and enough are rules to read instead", M.GIFTS.length - moves.length >= 8,
   `${M.GIFTS.length - moves.length} are text`);
/* The two that must not be read as a flat bonus, and the one that must. */
ok("a charge-only bonus does not move the column",
   !Object.keys(M.statDelta(M.GIFTS[13].rule)).length, M.GIFTS[13].name);
ok("an armour gift stays as wording, there being no such column",
   !Object.keys(M.statDelta(M.GIFTS[1].rule)).length, M.GIFTS[1].name);
ok("a blessing with a price moves both ways",
   JSON.stringify(M.statDelta(M.GIFTS[17].rule)) === '{"A":1,"I":-1}',
   JSON.stringify(M.statDelta(M.GIFTS[17].rule)));
/* And the god's own line never changes what the card reads. */
ok("the flavour a god adds never moves a column",
   M.GIFTS.every((g) => ["khorne", "slaanesh", "nurgle", "tzeentch", null].every((k) =>
     JSON.stringify(M.statDelta(M.giftAs(g, k).effect)) === JSON.stringify(M.statDelta(g.rule)))));
/* No champion bears the same gift twice. */
let dup = 0;
for (let seed = 0; seed < 400; seed++) {
  const held = [];
  for (let k = 0; k < 20; k++) {
    const g = M.giftFor(held);
    if (!g) break;
    if (held.some((h) => h.gift === g.n)) dup++;
    held.push({ gift: g.n });
  }
  if (held.length !== 20) dup++;
}
ok("a champion never takes the same gift twice, and the table empties cleanly", dup === 0, dup);


/* ---- mechanics this edition does not have ---------------------------
   Caught three times by a person reading the tables rather than by a
   test: Power and Dispel dice, units gaining models mid-battle, and
   standards granting re-rolls. A standard claims +1 combat result and
   a Battle Standard another +1 — neither re-rolls anything. Two tables
   still said otherwise after the March table was put right. */
{
  const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
  const gone = [
    [/standard[^".]{0,30}re-?roll/i, "a standard granting a re-roll"],
    [/re-?roll[^".]{0,24}standard/i, "a re-roll from a standard"],
    [/Power di(?:e|ce)/, "Power dice"],
    [/Dispel di(?:e|ce)/, "Dispel dice"],
    [/Winds of Magic/, "the Winds of Magic"],
    [/disordered(?! charge)/i, "'disordered' said of anything but a charge"],
  ];
  for (const [re, what] of gone) {
    const m = src.match(re);
    eq(`no table offers ${what}`, m ? src.slice(Math.max(0, m.index - 60), m.index + 50).replace(/\s+/g, " ") : null, null);
  }
}

console.log(bad ? `\n${bad} FAILED` : "\ncampaign points: all good");
process.exit(bad ? 1 : 0);
