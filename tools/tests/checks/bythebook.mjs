/* The numbers the briefing prints, against the Battle March Generals
   Companion. Page references are to the printed page, which is the
   PDF page less two. */
import { readFileSync } from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = readFileSync(resolve(REPO, "src/app.jsx"), "utf8");

const cut = (from, to) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + from.length);
  if (a < 0 || b < 0) throw new Error(`cannot find ${a < 0 ? from : to}`);
  return src.slice(a, b);
};

const body = [
  cut("const HAPPENINGS = {", "const HAPPENING_OF_BIOME"),
  cut("const HAPPENING_OF_BIOME = {", "/* Who moves first."),
  cut("const tableFor = (pts)", "/* ---- Muster lists"),
  /* roundsFor asks how big the game is, so it needs the line that
     divides a Battle March from an ordinary battle. */
  cut("const BATTLE_MARCH_MAX = ", "\n"),
  cut("const BATTLE_MARCH_ROUNDS", "/* What is actually being fought over."),
  cut("const hashOf = (s)", "const LANDMARK_PROPS"),
  cut("const LANDMARK_PROPS = [", "const scenarioFor"),
].join("\n");

const M = await import("data:text/javascript," + encodeURIComponent(
  body + "\nexport { HAPPENINGS, HAPPENING_OF_BIOME, tableFor, formatFor, roundsFor, rolledOnce, objectiveFor };"));
const { HAPPENINGS, HAPPENING_OF_BIOME, tableFor, formatFor, roundsFor, rolledOnce, objectiveFor } = M;

const bad = [];
const eq = (got, want, what) => { if (got !== want) bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); };

// 1 · game length. p27: all games of Battle March last five rounds.
eq(roundsFor("property-damage"), 5, "a seat of power is still five rounds");
eq(roundsFor("access-rights"), 5, "so is a pass");
eq(roundsFor("lost-riches"), 5, "and so is everything else");

// 2 · the table. p24: no less than 30x44, no more than 36x48; the
//     smaller for 400-600 points, the larger above that.
eq(tableFor(500), "30″ × 44″", "500 points is the smaller table");
eq(tableFor(400), "30″ × 44″", "and so is 400");
eq(tableFor(600), "30″ × 44″", "600 is the top of the smaller table");
eq(tableFor(601), "36″ × 48″", "past 600 it is the larger one");
eq(tableFor(750), "36″ × 48″", "up to the Battle March ceiling");
eq(tableFor(751), "6′ × 4′", "above it, an ordinary game on an ordinary table");
eq(formatFor(750), "Battle March", "750 is still Battle March");
eq(formatFor(751), "Standard game", "751 is not");

// 3 · which tables are rolled before the battle and which are not
eq(!!HAPPENINGS.weather.once, true, "Disruptive Weather is rolled before deployment (p39)");
eq(!!HAPPENINGS.chaos.once, false, "the Chaos of War is rolled from the second turn on (p41)");
eq(!!HAPPENINGS.wilderness.once, false, "Wilderness Terrain is rolled when a unit ends its move in it (p40)");
for (const [key, h] of Object.entries(HAPPENINGS)) {
  eq(h.rolls.length, 6, `${key} is a D6 table`);
}

// 4 · the pre-battle roll is settled by the battle, so every player
//     and every reload sees the same weather
{
  const a = rolledOnce(HAPPENINGS.weather, "t-norsca-north");
  const b = rolledOnce(HAPPENINGS.weather, "t-norsca-north");
  eq(JSON.stringify(a), JSON.stringify(b), "the same battle rolls the same weather twice running");
  eq(a.n >= 1 && a.n <= 6, true, `the roll is a D6, got ${a && a.n}`);
  eq(a.name, HAPPENINGS.weather.rolls[a.n - 1][0], "the name matches the number rolled");
  eq(a.effect, HAPPENINGS.weather.rolls[a.n - 1][1], "and so does the effect");
  eq(rolledOnce(HAPPENINGS.chaos, "t-norsca-north"), null, "a table rolled in play is not pre-rolled");
  eq(rolledOnce(HAPPENINGS.wilderness, "x"), null, "nor is Wilderness Terrain");
  eq(rolledOnce(null, "x"), null, "and no table rolls nothing");
}
// different battles get their own weather, and all six come up
{
  const seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(rolledOnce(HAPPENINGS.weather, `t-${i}`).n);
  eq(seen.size, 6, `all six weather results are reachable, saw ${[...seen].sort().join(",")}`);
}

// 5 · the objective table. p24: 1-2 two troves, 3-4 three troves,
//     5-6 one strategic landmark.
{
  const kinds = {};
  for (let i = 0; i < 600; i++) {
    const o = objectiveFor(`t-${i}`);
    kinds[`${o.kind}${o.n}`] = (kinds[`${o.kind}${o.n}`] || 0) + 1;
  }
  eq(Object.keys(kinds).sort().join(), "landmark1,troves2,troves3", `the three outcomes, saw ${Object.keys(kinds)}`);
}
// and the values the book gives them (p27)
eq(objectiveFor("t-x").note.includes("10 victory points") || objectiveFor("t-x").note.includes("25 victory points"),
   true, "an objective says what it is worth");

// 6 · the weather table reads as the book has it, in order
const WEATHER = ["Heavy Downpour", "Fierce Gale", "Scorching Heat", "Lightning Strikes", "Dust Devil", "Freezing Winds"];
HAPPENINGS.weather.rolls.forEach(([n], i) => eq(n, WEATHER[i], `weather ${i + 1}`));
const CHAOS = ["Aetheric Instability", "Misplaced Resources", "Dwindling Ammunition",
               "Treasures of the Backcountry", "Drawn-out Conflict", "Wandering Mercenaries"];
HAPPENINGS.chaos.rolls.forEach(([n], i) => eq(n, CHAOS[i], `chaos of war ${i + 1}`));
const WILD = ["Briar Patch", "Defensive Position", "Toxic Spores", "Lingering Magic", "Healing Herbs", "Troll's Lair"];
HAPPENINGS.wilderness.rolls.forEach(([n], i) => eq(n, WILD[i], `wilderness ${i + 1}`));

// 7 · Drawn-out Conflict is six rounds, not an open licence
eq(HAPPENINGS.chaos.rolls[4][1].includes("six rounds"), true,
   "Drawn-out Conflict takes a game to six rounds");
eq(/concede|time limit/i.test(HAPPENINGS.chaos.rolls[4][1]), true,
   "and says it can still end early by concession or the agreed limit");

// 8 · every biome lands on a table that exists
for (const [biome, key] of Object.entries(HAPPENING_OF_BIOME)) {
  if (!HAPPENINGS[key]) bad.push(`biome ${biome} points at a table that is not there: ${key}`);
}

console.log(bad.length ? `bythebook: ${bad.length} FAILED\n - ${bad.join("\n - ")}` : "bythebook: all checks pass");
process.exit(bad.length ? 1 : 0);
