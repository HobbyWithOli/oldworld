import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const isHighElf =");
const b = Math.min(...['/* The rules of the campaign','/* The deployment map, drawn to scale'].map(m=>src.indexOf(m,a)).filter(i=>i>0));
fs.writeFileSync("./_r.mjs",
  "const pick=xs=>xs[Math.floor(Math.random()*xs.length)];\n" + src.slice(a,b) +
  "\nexport { isHighElf, DEEDS, BROKEN_WORDS, BROKEN_CAP, deedsOpen, deedMet, rollOf, elfName };");
const R = await import("./_r.mjs");

console.log("faction match:", ["High Elves","High Elf Realms","Wood Elves","Dark Elves"].map(f=>`${f}=${R.isHighElf({faction:f})}`).join("  "));
console.log();
const cases = [
  [1, {warlord:true}, {won:false}, true,  "warlord felled, lost the battle"],
  [1, {warlord:false}, {won:true}, false, "won but the warlord lived"],
  [2, {vp:20}, {won:true, foeVp:10}, true,  "won at twice their points"],
  [2, {vp:19}, {won:true, foeVp:10}, false, "won, but short of twice"],
  [2, {vp:20}, {won:false, foeVp:10}, false, "twice the points but lost"],
  [2, {vp:0},  {won:true, foeVp:0},  false, "nobody tracked points"],
  [3, {lost:2}, {won:true}, true,  "won losing two"],
  [3, {lost:3}, {won:true}, false, "won losing three"],
  [3, {lost:0}, {won:false}, false, "lost the battle, lost nothing"],
  [4, {slain:2}, {won:false, foeUnits:3}, true,  "two of their three"],
  [4, {slain:1}, {won:false, foeUnits:3}, false, "one of their three"],
  [4, {slain:4}, {won:false, foeUnits:7}, true,  "four of their seven"],
  [4, {slain:3}, {won:false, foeUnits:7}, false, "three of their seven"],
  [4, {slain:3}, {won:false, foeUnits:0}, true,  "no list typed in, the old flat bar"],
  [5, {}, {won:true, repaid:true}, true,  "beat an old conqueror"],
  [5, {}, {won:true, repaid:false}, false, "no debt owed"],
  [5, {}, {won:false, repaid:true}, false, "debt owed but lost"],
  [6, {lost:0}, {won:true}, true,  "won unscathed"],
  [6, {lost:1}, {won:true}, false, "won losing one"],
  [6, {lost:0}, {won:false}, false, "unscathed but lost"],
];
let bad=0;
for (const [n, line, ctx, want, label] of cases) {
  const got = R.deedMet(n, line, ctx);
  const ok = got === want; if(!ok) bad++;
  console.log(`${ok?"ok  ":"FAIL"}  ${R.DEEDS[n-1].name.padEnd(22)} ${label} → ${got?"kept":"broken"}`);
}
// empty tally never passes anything by accident
for (const d of R.DEEDS) if (R.deedMet(d.n, {}, {won:false, repaid:false})) { console.log("FAIL  empty tally passed", d.name); bad++; }
/* The rule the deeds are now held to: a prince spends a deed for good
   when he names it, so none of them may be unmeetable against an army
   somebody in this campaign actually brings. These are the six lists
   as they stand at the opening muster — units fielded, and standards
   carried. Before this, "take two standards" was impossible against
   four of the five and "slay five units" against two of them. */
const FIELDED = [["Oli · Bretonnia",5,0],["Jonny · Greenskins",7,0],
                 ["Phil · Wood Elves",5,1],["Josh · Chaos",4,2],["Alex · Chaos",3,2]];
console.log("\nevery deed is meetable against every army in the group:");
for (const [who, units, standards] of FIELDED) {
  const dead = [];
  for (const d of R.DEEDS) {
    /* The best tally a prince could possibly post against that army:
       he cannot take more standards than they carry, nor slay more
       units than they field. */
    const best = { warlord: true, lost: 0, slain: units, banners: standards, vp: 100 };
    const ctx = { won: true, repaid: true, foeUnits: units, foeVp: 0 };
    if (!R.deedMet(d.n, best, ctx)) dead.push(d.name);
  }
  if (dead.length) bad++;
  console.log(`  ${dead.length ? "FAIL" : "ok  "}  ${who.padEnd(20)} ${units} units, ` +
              `${standards} standard(s)${dead.length ? "  dead: " + dead.join(", ") : ""}`);
}

// pool shrinks only on inscription
const r0 = {inscribed:[], broken:[1,2,3], declared:null};
console.log("\nbroken words do not take deeds off the list:", R.deedsOpen(r0).length === R.DEEDS.length);
console.log("inscribed deeds do:", R.deedsOpen({inscribed:[1,4], broken:[], declared:null}).length === R.DEEDS.length-2);
console.log("\nproblems:", bad?bad+" FAILED":"none");
process.exit(bad?1:0);
