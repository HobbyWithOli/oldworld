/* The seasons: what each one does to the road and to the table.

   Three rounds to a season, twelve to the year. Every season shifts
   the going on some kind of road, and winter shuts the passes that
   climb out of the high country while leaving the ones between two
   mountain regions open — the people up there cross those all winter.
   Nothing here replaces the Random Happenings: it stacks with them. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const grab = (from, to) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error(`cannot find ${a < 0 ? from : to}`);
  return src.slice(a, b);
};

fs.writeFileSync(
  "./_seasons.mjs",
  grab("const MONTHS = [", "/* Small text controls on a phone.") +
    grab("const ROAD_MODIFIER =", "/* A forced march covers two regions") +
    grab("const SUPPLY_CAP = 10;", "const D100 = [") +
    grab("const BIOME_OF = {", "const biomeOf =") +
    grab("/* ---- the seasons", "/* ---- why the battle is being fought") +
    "\nconst ROUTES = " + JSON.stringify(
      JSON.parse(/routes: (\[\{"id":"r-000".*?\]),\n/s.exec(src)[1])) + ";" +
    "\nexport { SEASON_RULES, seasonOf, seasonRule, goingFor, routeShut," +
    " supplyNow, isHighland, BIOME_OF, dateOf, ROAD_MODIFIER, supplyBonus," +
    " shutRouteIds, ROUTES, CLIMATE, climateOf, seasonBattle, HEAT_GROUND };"
);
const M = await import("./_seasons.mjs?" + Date.now());

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};
const eq = (what, got, want) =>
  ok(what, String(got) === String(want), `${got}${String(got) === String(want) ? "" : ` (wanted ${want})`}`);

// --- the table ------------------------------------------------------
const NAMES = ["Spring", "Summer", "Autumn", "Winter"];
ok("there is a rule for every season",
   NAMES.every((n) => M.SEASON_RULES[n]));
ok("every season says what it does on the road and on the table",
   NAMES.every((n) => {
     const r = M.SEASON_RULES[n];
     return r.blurb && r.road && Array.isArray(r.battle) && r.battle.length > 0;
   }));
ok("no season's battle effects duplicate another's",
   new Set(NAMES.flatMap((n) => M.SEASON_RULES[n].battle)).size ===
     NAMES.reduce((t, n) => t + M.SEASON_RULES[n].battle.length, 0));

// Every season modifier is a penalty or nothing. The seasons make
// campaigning harder; they never hand out a bonus on the road.
ok("no season makes any road easier",
   NAMES.every((n) => Object.values(M.SEASON_RULES[n].going).every((v) => v <= 0)));
ok("summer is the free season", Object.keys(M.SEASON_RULES.Summer.going).length === 0);

// --- which round is which season ------------------------------------
eq("round 1 is spring", M.seasonOf(1), "Spring");
eq("round 6 is summer", M.seasonOf(6), "Summer");
eq("round 9 is autumn", M.seasonOf(9), "Autumn");
eq("round 11 is winter", M.seasonOf(11), "Winter");
eq("round 13 is spring again", M.seasonOf(13), "Spring");
ok("every round lands in a season",
   Array.from({ length: 36 }, (_, i) => M.seasonOf(i + 1)).every((x) => NAMES.includes(x)));

// --- what a leg of the march costs ----------------------------------
// Terrain and season together, never one or the other.
eq("a spring road is −5",        M.goingFor("land", 1), -5);
eq("a summer road is free",      M.goingFor("land", 5), 0);
eq("a summer pass is still −10", M.goingFor("mountain", 5), -10);
eq("an autumn crossing is −15",  M.goingFor("sea", 8), -15);
eq("an autumn road is free",     M.goingFor("land", 8), 0);
eq("a winter pass is −25",       M.goingFor("mountain", 10), -25);
eq("a winter crossing is −20",   M.goingFor("sea", 10), -20);
eq("a winter road is free",      M.goingFor("land", 10), 0);
ok("no season ever makes a leg better than the bare terrain",
   ["land", "mountain", "sea"].every((k) =>
     Array.from({ length: 12 }, (_, i) => M.goingFor(k, i + 1))
       .every((v) => v <= M.ROAD_MODIFIER[k])));

// Two legs of a winter pass is the worst a forced march can cost.
eq("forcing two winter passes is −50",
   M.goingFor("mountain", 10) * 2, -50);

// --- winter shuts the passes out of the high country -----------------
const MOUNTAINS = Object.keys(M.BIOME_OF).filter((t) => M.isHighland(t));
ok("the high country is the mountain and pass regions",
   MOUNTAINS.length > 0, `${MOUNTAINS.length} regions`);
ok("every highland region is a mountain or a pass",
   MOUNTAINS.every((t) => ["mountain", "pass"].includes(M.BIOME_OF[t])));
ok("the lowlands are not highland",
   !M.isHighland("t-lyonesse") && !M.isHighland("t-averland-stirland"));

const mountainRoute = (a, b) => ({ kind: "mountain", a, b });
const high = MOUNTAINS[0], high2 = MOUNTAINS[1], low = "t-lyonesse";

ok("a pass out of the mountains is shut in winter",
   M.routeShut(mountainRoute(high, low), 10));
ok("…and in both directions",
   M.routeShut(mountainRoute(low, high), 10));
ok("a pass between two mountain regions stays open",
   !M.routeShut(mountainRoute(high, high2), 10));
ok("nothing is shut in spring",
   !M.routeShut(mountainRoute(high, low), 1));
ok("nothing is shut in summer",
   !M.routeShut(mountainRoute(high, low), 5));
ok("nothing is shut in autumn",
   !M.routeShut(mountainRoute(high, low), 9));
ok("a road is never shut",
   !M.routeShut({ kind: "land", a: high, b: low }, 10));
ok("a sea crossing is never shut",
   !M.routeShut({ kind: "sea", a: high, b: low }, 10));
ok("nothing is a shut route", !M.routeShut(null, 10));

// Winter must not cut the board in two by closing a pass whose ends
// are both in the lowlands — there is no such thing, but if a route is
// ever drawn with an unknown region the rule must still answer.
ok("an unknown region counts as lowland",
   M.routeShut(mountainRoute("t-nowhere", "t-elsewhere"), 10));

// --- the board in winter ---------------------------------------------
// Worked out over the whole board, because of the one thing the rule
// cannot see leg by leg: nobody may be benched for three rounds.
const R = M.ROUTES;
const ids = (round) => M.shutRouteIds(R, round);
const open = (round) => R.filter((r) => !ids(round).has(r.id));

ok("the board is whole in spring", ids(1).size === 0);
ok("the board is whole in summer", ids(5).size === 0);
ok("the board is whole in autumn", ids(9).size === 0);
ok("winter shuts a good share of the passes", ids(10).size > 5, `${ids(10).size} roads`);
ok("winter shuts nothing but mountain passes",
   R.filter((r) => ids(10).has(r.id)).every((r) => r.kind === "mountain"));
ok("winter leaves every road that is not a pass alone",
   R.filter((r) => r.kind !== "mountain").every((r) => !ids(10).has(r.id)));
ok("the passes between two mountain regions all stay open",
   R.filter((r) => r.kind === "mountain" && M.isHighland(r.a) && M.isHighland(r.b))
    .every((r) => !ids(10).has(r.id)));

// No region may be stranded: every territory keeps a road out, and the
// whole board stays reachable from every other part of it.
const reach = (rs) => {
  const adj = {};
  for (const r of rs) {
    (adj[r.a] = adj[r.a] || []).push(r.b);
    (adj[r.b] = adj[r.b] || []).push(r.a);
  }
  return (from) => {
    const seen = new Set([from]), q = [from];
    while (q.length) for (const n of adj[q.shift()] || [])
      if (!seen.has(n)) { seen.add(n); q.push(n); }
    return seen;
  };
};
const all = [...new Set(R.flatMap((r) => [r.a, r.b]))];
for (const round of [1, 5, 9, 10, 11, 12, 22]) {
  const rs = open(round);
  const from = reach(rs);
  const stranded = all.filter((t) => !rs.some((r) => r.a === t || r.b === t));
  ok(`round ${round}: nobody is stranded`, stranded.length === 0,
     stranded.length ? stranded.join(", ") : "every region keeps a road out");
  ok(`round ${round}: the whole board is still reachable`,
     all.every((t) => from(t).size === all.length));
}

// Winter must still bite: the board gets measurably harder to cross.
const hops = (rs) => {
  const from = (() => {
    const adj = {};
    for (const r of rs) {
      (adj[r.a] = adj[r.a] || []).push(r.b);
      (adj[r.b] = adj[r.b] || []).push(r.a);
    }
    return (s) => {
      const d = { [s]: 0 }, q = [s];
      while (q.length) { const n = q.shift();
        for (const m of adj[n] || []) if (!(m in d)) { d[m] = d[n] + 1; q.push(m); } }
      return d;
    };
  })();
  let tot = 0, cnt = 0;
  for (const a of all) { const d = from(a);
    for (const b of all) if (a < b && b in d) { tot += d[b]; cnt++; } }
  return tot / cnt;
};
const summer = hops(open(5)), winter = hops(open(10));
ok("winter makes the board harder to cross", winter > summer + 0.5,
   `${summer.toFixed(2)} hops in summer, ${winter.toFixed(2)} in winter`);

// --- climate ---------------------------------------------------------
// The same season is not the same weather everywhere.
const REGIONS = Object.keys(M.BIOME_OF);
ok("every region has a climate", REGIONS.every((t) => M.CLIMATE[t]), `${REGIONS.length} regions`);
ok("every climate is one of the three bands",
   Object.values(M.CLIMATE).every((c) => ["north", "temperate", "south"].includes(c)));
ok("the climate table has no region the board does not",
   Object.keys(M.CLIMATE).every((t) => REGIONS.includes(t)));
const band = (c) => REGIONS.filter((t) => M.climateOf(t) === c).length;
eq("eight regions in the far north", band("north"), 8);
eq("nine temperate",                 band("temperate"), 9);
eq("ten in the south",               band("south"), 10);
ok("Norsca is northern",
   ["t-the-sarl-coast", "t-baersonling-moors", "t-the-skaeling-fjords",
    "t-bjornling-reach", "t-the-graeling-spur"].every((t) => M.climateOf(t) === "north"));
ok("Bretonnia south is temperate, not southern", M.climateOf("t-bretonnia-south") === "temperate");
ok("the Border Princes and the Badlands bake", M.climateOf("t-the-border-princes") === "south" &&
   M.climateOf("t-the-badlands") === "south");
ok("an unknown region is temperate", M.climateOf("t-nowhere") === "temperate");

// Winter on a northern pass
const N = "t-praag", T = "t-averland-stirland", S = "t-tilea";
eq("a winter pass in the far north is \u221235", M.goingFor("mountain", 10, N, T), -35);
eq("…either way round",                          M.goingFor("mountain", 10, T, N), -35);
eq("a winter pass elsewhere is still \u221225", M.goingFor("mountain", 10, T, S), -25);
eq("a summer pass in the north is unchanged",    M.goingFor("mountain", 5, N, T), -10);
eq("a northern road in winter is still free",    M.goingFor("land", 10, N, T), 0);

// Autumn gales do not reach the south
eq("an autumn crossing in the south is the bare \u22125", M.goingFor("sea", 8, S, "t-estalia"), -5);
eq("…but one that touches temperate water is \u221215",   M.goingFor("sea", 8, S, T), -15);
eq("a winter crossing in the south is still \u221220",     M.goingFor("sea", 10, S, "t-estalia"), -20);
ok("with no ground named the plain season applies",
   M.goingFor("mountain", 10) === -25 && M.goingFor("sea", 8) === -15);
ok("no climate ever makes a leg easier than the bare terrain",
   REGIONS.every((a) => REGIONS.every((b2) => ["land", "mountain", "sea"].every((k) =>
     Array.from({ length: 12 }, (_, i) => M.goingFor(k, i + 1, a, b2))
       .every((v) => v <= M.ROAD_MODIFIER[k])))));

// What the season puts on the table, where
ok("the southern summer is harsher than the temperate one",
   M.seasonBattle(5, "t-tilea")[0].includes("southern sun") &&
   !M.seasonBattle(5, "t-averland-stirland")[0].includes("southern sun"));
ok("the Crooked Moon is southern but takes no heat \u2014 it is not that kind of ground",
   !M.seasonBattle(5, "t-crooked-moon-territory")[0].includes("southern sun"));
ok("the autumn rains skip the south",
   M.seasonBattle(8, "t-tilea")[0].includes("never reach"));
ok("…but fall on temperate ground",
   M.seasonBattle(8, "t-averland-stirland").some((l) => l.includes("Low cloud")));
ok("winter says more in the far north",
   M.seasonBattle(10, "t-praag").length > M.seasonBattle(10, "t-averland-stirland").length);
ok("every region gets at least one line in every season",
   REGIONS.every((t) => [1, 5, 8, 10].every((r) => M.seasonBattle(r, t).length > 0)));
ok("with no region named the plain season rules come back",
   JSON.stringify(M.seasonBattle(5)) === JSON.stringify(M.SEASON_RULES.Summer.battle));

// --- what the line home is worth ------------------------------------
const fed = (n) => ({ connected: true, length: n });
const cut = { connected: false, length: 0 };
eq("a four-region line is worth 4 in summer", M.supplyNow(fed(4), 5, T), 4);
eq("…and 2 in winter",                        M.supplyNow(fed(4), 10, T), 2);
eq("a one-region line is worth nothing in winter", M.supplyNow(fed(1), 10, T), 0);
eq("the cap is halved too",                   M.supplyNow(fed(10), 10, T), 5);
eq("an army past the cap gains no more",      M.supplyNow(fed(40), 10, T), 5);
eq("being cut off is no milder in winter",    M.supplyNow(cut, 10, T), M.supplyBonus(cut));
eq("wintering in the far north quarters it",  M.supplyNow(fed(8), 10, N), 2);
eq("…against four in temperate country",      M.supplyNow(fed(8), 10, T), 4);
eq("the northern summer leaves it alone",     M.supplyNow(fed(8), 5, N), 8);
eq("being cut off in the north is no worse",  M.supplyNow(cut, 10, N), M.supplyBonus(cut));
ok("the north is never kinder than temperate in winter",
   [1, 4, 8, 10, 30].every((n) => M.supplyNow(fed(n), 10, N) <= M.supplyNow(fed(n), 10, T)));
ok("winter never improves the line",
   [0, 1, 2, 5, 10, 30].every((n) => M.supplyNow(fed(n), 10, T) <= M.supplyNow(fed(n), 5, T)));
ok("the other seasons leave supply alone",
   [1, 5, 9].every((r) => [1, 4, 10].every((n) => M.supplyNow(fed(n), r, N) === M.supplyBonus(fed(n)))));

// --- winter quarters --------------------------------------------------
ok("only winter puts armies into quarters",
   NAMES.filter((n) => M.SEASON_RULES[n].quarters).join() === "Winter");
ok("only winter halves supply",
   NAMES.filter((n) => M.SEASON_RULES[n].halveSupply).join() === "Winter");
ok("only winter shuts anything",
   NAMES.filter((n) => M.SEASON_RULES[n].closes).join() === "Winter");

console.log(bad ? `\n${bad} FAILED` : "\nseasons: all good");
process.exit(bad ? 1 : 0);
