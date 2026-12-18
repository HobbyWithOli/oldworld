/* Two campaign years, round by round.

   The individual rules are tested elsewhere; this walks the clock and
   checks the things that only go wrong over time — that the closures
   appear and clear, that the year turns in the right place twice
   running, and that the economy does not quietly run away from a
   general who never moves. */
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
  "./_rounds.mjs",
  grab("const MONTHS = [", "/* Small text controls on a phone.") +
    grab("const ROAD_MODIFIER =", "/* A forced march covers two regions") +
    grab("const SUPPLY_CAP = 10;", "const D100 = [") +
    grab("const STAGNATION = [", "/* ---- battlefield terrain") +
    "\nconst bandOf = (n) => (n <= 40 ? 'ill' : n <= 60 ? 'even' : 'fair');\n" +
    grab("const BIOME_OF = {", "const biomeOf =") +
    grab("/* ---- the seasons", "/* ---- why the battle is being fought") +
    "\nconst ROUTES = " + JSON.stringify(
      JSON.parse(/routes: (\[\{"id":"r-000".*?\]),\n/s.exec(src)[1])) + ";" +
    grab("const MUSTER_LADDER", "/* Battle March is written for") +
    "\nexport { dateOf, dateLabel, seasonOf, seasonRule, shutRouteIds, ROUTES," +
    " cpEarned, UPGRADES, goingFor, supplyNow, rollStagnation, rotAfter, ROAD_MODIFIER };"
);
const M = await import("./_rounds.mjs?" + Date.now());

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};
const eq = (what, got, want) =>
  ok(what, String(got) === String(want), `${got}${String(got) === String(want) ? "" : ` (wanted ${want})`}`);

// --- the clock, walked -------------------------------------------------
const log = [];
for (let r = 1; r <= 24; r++) {
  log.push({ r, label: M.dateLabel(r), season: M.seasonOf(r), shut: M.shutRouteIds(M.ROUTES, r).size });
}
console.log("round  month                 season   passes shut");
for (const e of log)
  console.log(`${String(e.r).padStart(5)}  ${e.label.padEnd(20)}  ${e.season.padEnd(7)}  ${String(e.shut).padStart(5)}`);
console.log("");

eq("the campaign opens in Jahrdrung 2276", log[0].label, "Jahrdrung 2276 IC");
eq("round 12 has turned the year",         log[11].label, "Nachexen 2277 IC");
eq("round 13 opens the second spring",     log[12].label, "Jahrdrung 2277 IC");
eq("round 24 turns it again",              log[23].label, "Nachexen 2278 IC");
ok("no month repeats inside a year",
   new Set(log.slice(0, 12).map((e) => e.label)).size === 12);
ok("the second year is the first with a different number",
   log.slice(12).every((e, i) => e.label.replace(/\d+/, "") === log[i].label.replace(/\d+/, "")));

// Closures come and go with the season and nothing else.
ok("passes are open outside winter",
   log.filter((e) => e.season !== "Winter").every((e) => e.shut === 0));
ok("passes are shut in every winter round",
   log.filter((e) => e.season === "Winter").every((e) => e.shut > 0));
ok("the same number is shut in every winter round",
   new Set(log.filter((e) => e.season === "Winter").map((e) => e.shut)).size === 1,
   `${log.find((e) => e.season === "Winter").shut} roads`);
ok("the thaw reopens everything",
   log[12].shut === 0 && log[11].shut > 0);

// --- the going, over the whole clock ------------------------------------
ok("a road is never worse than −5 in any round",
   Array.from({ length: 24 }, (_, i) => M.goingFor("land", i + 1)).every((v) => v >= -5));
ok("nothing is ever better than the bare terrain",
   ["land", "mountain", "sea"].every((k) =>
     Array.from({ length: 24 }, (_, i) => M.goingFor(k, i + 1)).every((v) => v <= M.ROAD_MODIFIER[k])));

// --- the economy, over a year -------------------------------------------
// Three generals: one sits on a big empire, one fights for a small one,
// one is being beaten. Nobody should be able to buy the shop.
const year = (per) => {
  let purse = 0;
  const bought = [];
  const costs = M.UPGRADES.map((u) => u.cost).sort((a, b) => a - b);
  for (let r = 1; r <= 12; r++) {
    purse += M.cpEarned(per).total;
    while (costs.length && purse >= costs[0]) { purse -= costs.shift(); bought.push(r); }
  }
  return { purse, bought: bought.length };
};
const turtle  = year({ regions: 9, line: 6 });
const fighter = year({ regions: 5, line: 4, fought: 1, won: 1 });
const beaten  = year({ regions: 2, line: 0, fought: 1, won: 0 });

console.log(`\nover one year: turtle bought ${turtle.bought}, fighter ${fighter.bought}, beaten ${beaten.bought}` +
            ` (of ${M.UPGRADES.length})`);
ok("a year of fighting buys more than a year of sitting",
   fighter.bought > turtle.bought, `${fighter.bought} against ${turtle.bought}`);
ok("nobody buys the whole list in a year",
   Math.max(turtle.bought, fighter.bought) < M.UPGRADES.length);
ok("even the beaten general buys something",
   beaten.bought >= 1, `${beaten.bought}`);
ok("the gap between the best and worst off is not a rout",
   fighter.bought - beaten.bought <= 5, `${fighter.bought} against ${beaten.bought}`);

// Spending on muster instead has to stay a live alternative all year.
const CAP = 15;
ok("a fighter's year could instead buy muster many times over",
   M.cpEarned({ regions: 5, line: 4, fought: 1, won: 1 }).total * 12 > CAP * 2,
   "so the choice between a bigger army and a permanent upgrade is a real one");

// --- supply across the year ----------------------------------------------
const fed = { connected: true, length: 8 };
const byRound = Array.from({ length: 12 }, (_, i) => M.supplyNow(fed, i + 1, "t-averland-stirland"));
ok("the line is worth less in winter than at any other time",
   Math.min(...byRound) === Math.min(...byRound.slice(9)),
   `${byRound.join(", ")}`);
ok("and worse again in the far north",
   M.supplyNow(fed, 10, "t-praag") < M.supplyNow(fed, 10, "t-averland-stirland"));

console.log(bad ? `\n${bad} FAILED` : "\ntwo campaign years: all good");
process.exit(bad ? 1 : 0);
