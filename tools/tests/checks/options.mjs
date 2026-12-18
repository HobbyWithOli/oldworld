import { readFileSync } from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const UNIT_CATS = [");
const b = src.indexOf("/* The six deployment maps", a);
const slice = src.slice(a, b);
const M = await import("data:text/javascript," + encodeURIComponent(
  slice + "\nexport { musterCheck, unitPts, optionCost, unitN, factionKey, spentOn, overspends, itemsOf };"));
const { musterCheck, unitPts, optionCost, factionKey, spentOn, overspends, itemsOf } = M;
const bad = [];

// A Chaos Warrior unit, as the book has it: 13 each, options per model
// and per unit, plus a 50-point magic standard allowance.
const opts = [
  { label: "Great weapons", pts: 2, per: "model", group: 1, kind: "option" },   // 0
  { label: "Halberds", pts: 1, per: "model", group: 1, kind: "option" },        // 1
  { label: "Shields", pts: 1, per: "model", group: null, kind: "option" },      // 2
  { label: "Mark of Khorne", pts: 2, per: "model", group: null, kind: "option" },// 3
  { label: "Champion", pts: 6, per: "unit", group: null, kind: "option" },      // 4
  { label: "Magic standard up to", pts: 50, per: "unit", group: null, kind: "budget" }, // 5
];
const unit = (n, taken) => ({ name: "Chaos Warriors", cat: "core", per: 13, n, options: opts, opts: taken });

// 1 · no options is just the models
if (unitPts(unit(10, {})) !== 130) bad.push("base " + unitPts(unit(10, {})));

// 2 · a per-model option multiplies by the unit size
if (unitPts(unit(10, { 0: true })) !== 150) bad.push("per-model opt " + unitPts(unit(10, { 0: true })));

// 3 · a per-unit option is flat whatever the size
if (unitPts(unit(10, { 4: true })) !== 136) bad.push("per-unit opt " + unitPts(unit(10, { 4: true })));
if (unitPts(unit(20, { 4: true })) !== 266) bad.push("per-unit opt at 20 " + unitPts(unit(20, { 4: true })));

// 4 · several at once
if (unitPts(unit(10, { 0: true, 2: true, 3: true, 4: true })) !== 186)
  bad.push("combined " + unitPts(unit(10, { 0: true, 2: true, 3: true, 4: true })));

// 5 · an allowance on its own costs nothing; only what is picked
//     against it does, so ticking the budget cannot invent points
if (unitPts(unit(10, { 5: 25 })) !== 130) bad.push("bare budget should cost nothing: " + unitPts(unit(10, { 5: 25 })));
if (unitPts(unit(10, { 5: 0 })) !== 130) bad.push("budget 0 " + unitPts(unit(10, { 5: 0 })));

// 6 · and a number typed into it is ignored rather than charged
if (unitPts(unit(10, { 5: 9999 })) !== 130) bad.push("budget number charged: " + unitPts(unit(10, { 5: 9999 })));

// 7 · junk never poisons the total
if (unitPts(unit(10, { 5: "abc" })) !== 130) bad.push("budget junk " + unitPts(unit(10, { 5: "abc" })));
if (unitPts(unit(10, { 99: true })) !== 130) bad.push("unknown index " + unitPts(unit(10, { 99: true })));

// 8 · optionCost alone
if (optionCost(unit(5, { 0: true, 4: true })) !== 16) bad.push("optionCost " + optionCost(unit(5, { 0: true, 4: true })));

// 9 · upgrades count towards the Battle March single-unit cap.
//     14 warriors with great weapons and shields is 14*(13+2+1) = 224,
//     over the 175 a single Core unit may take at 500.
let r = musterCheck([{ name: "Lord", cat: "character", per: 120, n: 1 },
                     { name: "Chaos Warriors", cat: "core", per: 13, n: 14, options: opts, opts: { 0: true, 2: true } },
                     { name: "Marauders", cat: "core", per: 6, n: 10 }], 500);
if (!r.notes.some(n => /Chaos Warriors is 224 points, over the 35%/.test(n.text)))
  bad.push("upgrades not counted in the cap: " + r.notes.map(n => n.text).join(" / "));

// 10 · and towards the muster total
if (r.total !== 404) bad.push("total with upgrades " + r.total);

// 11 · both Chaos generals share one catalogue key
for (const [f, want] of [["Chaos (Khorne)", "Chaos"], ["Chaos (Slaanesh)", "Chaos"],
                         ["Bretonnia", "Bretonnia"], ["Orcs & Goblins", "Orcs & Goblins"],
                         ["High Elves", "High Elves"], ["Wood Elves", "Wood Elves"], ["", ""]])
  if (factionKey(f) !== want) bad.push(`factionKey(${f}) = ${factionKey(f)}, wanted ${want}`);

// 12 · a budget costs what has been picked against it, not the allowance
const withPicks = (n, picks) => ({ name: "Chaos Warriors", cat: "core", per: 13, n, options: opts, opts: {}, picks });
if (unitPts(withPicks(10, { 5: [{ name: "War Banner", pts: 25 }] })) !== 155)
  bad.push("picked budget " + unitPts(withPicks(10, { 5: [{ name: "War Banner", pts: 25 }] })));
if (unitPts(withPicks(10, { 5: [] })) !== 130) bad.push("empty budget should cost nothing");

// 13 · overspending is counted, not clipped, and reported
const over = withPicks(10, { 5: [{ name: "A", pts: 40 }, { name: "B", pts: 30 }] });
if (unitPts(over) !== 200) bad.push("overspend total " + unitPts(over));
if (spentOn(over, 5) !== 70) bad.push("spentOn " + spentOn(over, 5));
if (overspends(over).length !== 1) bad.push("overspend not detected");
let r2 = musterCheck([{ name: "Lord", cat: "character", per: 100, n: 1 }, over,
                      { name: "X", cat: "core", per: 10, n: 2 }], 1000);
if (!r2.notes.some(n => /70 points of .*against an allowance of 50/.test(n.text)))
  bad.push("overspend not reported: " + r2.notes.map(n => n.text).join(" / "));

// 14 · itemsOf reads both catalogue shapes
if (itemsOf({ catalogue: { Chaos: { units: [], items: [{ name: "X", pts: 5 }] } } }, "Chaos (Khorne)").length !== 1)
  bad.push("itemsOf new shape");
if (itemsOf({ catalogue: { Chaos: [] } }, "Chaos").length !== 0) bad.push("itemsOf old shape");

console.log(bad.length ? "FAIL\n  " + bad.join("\n  ") : "OK — 14 cases");
process.exit(bad.length ? 1 : 0);
