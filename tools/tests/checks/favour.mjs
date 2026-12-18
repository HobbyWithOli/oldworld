import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const bio = src.slice(src.indexOf("const BIOME_OF = {"), src.indexOf("const biomeOf ="));
const fav = src.slice(src.indexOf("const isWoodElf ="), src.indexOf("/* The deployment map, drawn to scale"));
// No territory carries the chaos-waste biome any more — the northern
// wastes were removed from the map — but the rule that it costs a wood
// elf favour is still defined, so cover it against a stand-in region.
fs.writeFileSync("./_f.mjs", bio + fav +
  '\nBIOME_OF["t-stand-in-waste"] = "chaos-waste"; BIOME_OF["t-stand-in-waste-2"] = "chaos-waste";' +
  "\nexport { isWoodElf, favourLean, favourStep, favourOf, FAVOUR_MIN, FAVOUR_MAX, BIOME_OF, FAVOUR_STEPS };");
const M = await import("./_f.mjs");

const own = (o) => o;
const cases = [
  ["only the home forest", {"t-athel-loren":"phil"}, 1],
  ["forest + marsh", {"t-athel-loren":"phil","t-troll-country":"phil"}, 1],
  ["two forest, one farmland", {"t-athel-loren":"phil","t-westerland":"phil","t-lyonesse":"phil"}, 1],
  ["one forest, two farmland", {"t-athel-loren":"phil","t-lyonesse":"phil","t-bretonnia-south":"phil"}, -1],
  ["balanced", {"t-athel-loren":"phil","t-lyonesse":"phil"}, 0],
  ["mountains only — no opinion", {"t-the-goromadny":"phil","t-peak-pass":"phil"}, 0],
  ["chaos waste counts against", {"t-athel-loren":"phil","t-stand-in-waste":"phil","t-stand-in-waste-2":"phil"}, -1],
  ["someone else's forest is not yours", {"t-athel-loren":"oli","t-lyonesse":"phil"}, -1],
  ["holds nothing", {}, 0],
];
let bad=0;
for (const [label, o, want] of cases) {
  const got = M.favourLean(own(o), "phil");
  const ok = got === want;
  if (!ok) bad++;
  console.log(`${ok?"ok  ":"FAIL"}  ${label}  → ${got>0?"+1 rises":got<0?"-1 falls":"0 holds"}`);
}
// the five northern wastes are gone: nothing on the map is blighted now
{
  const real = Object.entries(M.BIOME_OF).filter(([id, b]) => b === "chaos-waste" && !id.startsWith("t-stand-in-waste"));
  const ok = real.length === 0;
  if (!ok) bad++;
  console.log(`${ok?"ok  ":"FAIL"}  no territory is chaos-waste any more  → ${real.length} found`);
}
// clamping
const clamp = (from, lean) => Math.max(M.FAVOUR_MIN, Math.min(M.FAVOUR_MAX, from + lean));
for (const [f,l,w] of [[3,1,3],[-3,-1,-3],[0,1,1],[2,-1,1]]) {
  const got = clamp(f,l); const ok = got===w; if(!ok) bad++;
  console.log(`${ok?"ok  ":"FAIL"}  clamp ${f}${l>0?"+":""}${l} → ${got}`);
}
console.log("\nladder:");
for (let n=3;n>=-3;n--) console.log(`  ${n>0?"+":""}${n}  ${M.favourStep(n).name}`);

/* The same rule the Boons table lives under: the favour may not ask a
   general to put a model on the table he did not bring. Phil musters
   elves and nothing else, so a step that hands out tree spirits is a
   shopping list, and a step that takes them away is no effect at all.
   The forest is terrain; terrain is what the favour moves. */
console.log("\nnothing here asks for a model:");
const ASKS = /\bfield\b|\bmuster(ed)?\b|tree spirit|\badds? a (model|unit)|over and above your points/i;
for (const st of M.FAVOUR_STEPS) {
  const asks = ASKS.test(st.table); if (asks) bad++;
  console.log(`  ${asks?"FAIL":"ok  "}  ${st.n>0?"+":""}${st.n} ${st.name}`);
}
/* And every step but the still one must actually change the battle. */
for (const st of M.FAVOUR_STEPS) {
  if (st.n === 0) continue;
  const does = /\b(wood|woods|cover|terrain|Leadership|deploy|shooting|bows|target)\b/i.test(st.table);
  if (!does) { bad++; console.log(`  FAIL  ${st.n} ${st.name} changes nothing at the table`); }
}
const names = new Set(M.FAVOUR_STEPS.map((s) => s.name));
if (names.size !== 7) { bad++; console.log("  FAIL  the ladder is not seven distinct moods"); }
console.log("\nwood elf match:", M.isWoodElf({faction:"Wood Elves"}), M.isWoodElf({faction:"Wood Elf Realms"}), M.isWoodElf({faction:"High Elves"}));
console.log(bad ? `\n${bad} FAILED` : "\nall pass");
process.exit(bad?1:0);
