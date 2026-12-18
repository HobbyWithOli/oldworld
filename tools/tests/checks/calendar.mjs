/* The campaign calendar and the opening draft's ordering. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const grab = (from, to) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`could not slice ${from.slice(0, 40)}`);
  return src.slice(a, b);
};

const cal = grab("const MONTHS = [", "/* Small text controls on a phone.");
const hash = grab("const hashOf = (s) => {", "/* The opening draft.");
const drafting = grab("const draftOrder = (generals, seed) => {", "const LANDMARK_PROPS =");

fs.writeFileSync("./_cal.mjs",
  cal + hash + drafting +
  "\nexport { dateOf, dateLabel, MONTHS, draftOrder, draftTurn, draftLeft };");
const M = await import("./_cal.mjs?" + Date.now());

let bad = 0;
const eq = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${what}  → ${JSON.stringify(got)}${ok ? "" : "  want " + JSON.stringify(want)}`);
};

// --- the calendar -------------------------------------------------
// A round is a month, the Imperial year has twelve, and they fall
// three to a season. The campaign opens in spring, not at the head of
// the Imperial year, because nobody musters an army in the snow.
eq("round 1 opens the campaign in spring", M.dateLabel(1), "Jahrdrung 2276 IC");
eq("round 3 closes spring",   M.dateOf(3).month + " " + M.dateOf(3).season, "Sigmarzeit Spring");
eq("round 4 opens summer",    M.dateOf(4).month + " " + M.dateOf(4).season, "Sommerzeit Summer");
eq("round 7 opens autumn",    M.dateOf(7).month + " " + M.dateOf(7).season, "Erntezeit Autumn");
eq("round 10 opens winter",   M.dateOf(10).month + " " + M.dateOf(10).season, "Ulriczeit Winter");
eq("round 13 comes round to spring again", M.dateLabel(13), "Jahrdrung 2277 IC");

// three rounds to every season, four seasons to the year
const seasons = [];
for (let r = 1; r <= 12; r++) seasons.push(M.dateOf(r).season);
eq("every season gets exactly three rounds",
   JSON.stringify(["Spring","Summer","Autumn","Winter"].map((x) => seasons.filter((y) => y === x).length)),
   JSON.stringify([3, 3, 3, 3]));
eq("the months run in Imperial order",
   seasons.join(","), "Spring,Spring,Spring,Summer,Summer,Summer,Autumn,Autumn,Autumn,Winter,Winter,Winter");

// the Imperial year turns at Nachexen, so the last month of winter is
// already the next year even though the campaign year has not rolled
eq("Ulriczeit is still the old year", M.dateLabel(10), "Ulriczeit 2276 IC");
eq("Vorhexen is still the old year",  M.dateLabel(11), "Vorhexen 2276 IC");
eq("Nachexen has turned the year",    M.dateLabel(12), "Nachexen 2277 IC");
eq("and the next Nachexen too",       M.dateLabel(24), "Nachexen 2278 IC");

eq("no two months share a name", String(new Set(M.MONTHS.map((m) => m.name)).size), "12");
eq("round 0 does not go backwards", M.dateLabel(0), "Jahrdrung 2276 IC");
eq("a missing round is the first",  M.dateLabel(undefined), "Jahrdrung 2276 IC");

// --- the draft order ----------------------------------------------
const gens = ["oli", "phil", "josh", "jonny", "alex", "nick"].map((id) => ({ id }));

const order = M.draftOrder(gens, "seed-a");
eq("everyone is in the order exactly once", order.slice().sort(), ["alex", "jonny", "josh", "nick", "oli", "phil"]);
eq("the order is the same for the same draw", M.draftOrder(gens, "seed-a"), order);

// different draws should not all come out the same
const draws = new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((k) => M.draftOrder(gens, k).join()));
const varied = draws.size > 1;
if (!varied) bad++;
console.log(`${varied ? "ok  " : "FAIL"}  different draws give different orders  → ${draws.size} distinct of 8`);

// --- whose pick it is ---------------------------------------------
const d = { order: ["josh", "oli", "nick"], index: 0 };
eq("first to pick",   M.draftTurn(d), "josh");
eq("then the second", M.draftTurn({ ...d, index: 1 }), "oli");
eq("nobody once it is done", M.draftTurn({ ...d, index: 3 }), null);
eq("no draft, nobody picking", M.draftTurn(null), null);
eq("three still to choose", M.draftLeft(d), 3);
eq("one left at the last pick", M.draftLeft({ ...d, index: 2 }), 1);
eq("none left when finished",  M.draftLeft({ ...d, index: 3 }), 0);
eq("no draft, none left", M.draftLeft(null), 0);

console.log(bad ? `\n${bad} FAILED` : "\ncalendar and draft: all good");
process.exit(bad ? 1 : 0);
