/* Who may be mustered, and what counts.

   The percentages are the Old World's own and were right; what was
   wrong was the arithmetic of "non-character units". Everything that
   was not a character counted towards the minimum, so a general with
   two hounds, or two snotling bases, passed a check the rulebook
   fails — and a war machine counted towards the three in a large game,
   where it does not. */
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
fs.writeFileSync("./_muster.mjs",
  grabAll("const UNIT_CATS = [", "let DEPLOYMENTS = {") +
  grabAll("const TROOP_TYPES = {", "\n/* One statline.") +
  "\nexport { musterCheck, UNIT_CATS, STD_CAT, BM_SINGLE, BM_MIN_UNITS, STD_MIN_UNITS," +
  " BATTLE_MARCH_MAX, TROOP_NEVER_COUNTS, TROOP_WAR_MACHINE, unitPts, TROOP_TYPES };\n");
const M = await import("./_muster.mjs");
const { musterCheck, STD_CAT, BM_SINGLE, BM_MIN_UNITS, STD_MIN_UNITS, BATTLE_MARCH_MAX } = M;

let bad = 0;
const eq = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${ok ? "" : `  → ${JSON.stringify(got)} wanted ${JSON.stringify(want)}`}`);
};

/* ---- the percentages, against the rulebook's own ---------------------
   Characters up to 50, Core at least 25, Special up to 50, Rare up to
   25, Mercenaries up to 20. Every list in the campaign is judged by
   these, so they are worth stating twice. */
eq("characters are capped at half the army", STD_CAT.character.max, 0.5);
eq("core must be at least a quarter", STD_CAT.core.min, 0.25);
eq("special is capped at half", STD_CAT.special.max, 0.5);
eq("rare is capped at a quarter", STD_CAT.rare.max, 0.25);
eq("mercenaries are capped at a fifth", STD_CAT.mercenary.max, 0.2);
/* And the Battle March caps on any single unit. */
eq("a Battle March caps one character at a quarter", BM_SINGLE.character, 0.25);
eq("...one Core unit at 35 per cent", BM_SINGLE.core, 0.35);
eq("...one Special at 30", BM_SINGLE.special, 0.3);
eq("...and one Rare or Mercenary at 25", [BM_SINGLE.rare, BM_SINGLE.mercenary], [0.25, 0.25]);
eq("a Battle March is fought up to 750", BATTLE_MARCH_MAX, 750);
eq("it asks for two units where a larger game asks three", [BM_MIN_UNITS, STD_MIN_UNITS], [2, 3]);


/* ---- which units count towards the minimum --------------------------
   Battle March asks for two non-character units and a larger game for
   three, but not everything that is not a character counts. Swarms and
   war beasts never do; a war machine counts in a Battle March and not
   above it. Everything used to count, so a Wood Elf could field a
   general and two hounds and be told the list was legal. */
const CAT = [
  { name: "Glade Guard", cat: "core", troop: "RI", per: 10, min: 10 },
  { name: "Deepwood Hound", cat: "core", troop: "WB", per: 6, min: 5 },
  { name: "Snotling Mob", cat: "core", troop: "Sw", per: 4, min: 3 },
  { name: "Field Trebuchet", cat: "rare", troop: "WM", per: 100, min: 1 },
  { name: "Glade Lord", cat: "character", troop: "RI", per: 100, min: 1 },
];
const unit = (name, n) => ({ id: name, name, n, per: (CAT.find((c) => c.name === name) || {}).per,
                             cat: (CAT.find((c) => c.name === name) || {}).cat });
const shortBy = (rows, muster) => {
  const n = musterCheck(rows, muster, CAT).notes.find((x) => /non-character units needed/.test(x.text));
  return n ? n.text : null;
};
const lord = unit("Glade Lord", 1);
eq("a war beast does not count towards the minimum",
   /this list has 1\./.test(shortBy([lord, unit("Glade Guard", 10), unit("Deepwood Hound", 5)], 500) || ""), true);
eq("...and the list says which one did not",
   /Deepwood Hound does not count/.test(shortBy([lord, unit("Glade Guard", 10), unit("Deepwood Hound", 5)], 500) || ""), true);
eq("a swarm does not count either",
   /this list has 1\./.test(shortBy([lord, unit("Glade Guard", 10), unit("Snotling Mob", 3)], 500) || ""), true);
eq("a war machine counts in a Battle March",
   shortBy([lord, unit("Glade Guard", 10), unit("Field Trebuchet", 1)], 750), null);
eq("...and does not above it",
   /this list has 2\./.test(shortBy([lord, unit("Glade Guard", 10), unit("Glade Guard2", 10),
                                      unit("Field Trebuchet", 1)], 1000) || ""), true);
eq("two real units are still two real units",
   shortBy([lord, unit("Glade Guard", 10), { ...unit("Glade Guard", 10), id: "b" }], 500), null);
/* And a roster written before any of this, with no troop on the row and
   no catalogue to read it from, is judged as it always was. */
eq("an unknown unit still counts, as it always did",
   musterCheck([lord, { id: "x", name: "Something Odd", cat: "core", per: 50, n: 5 },
                { id: "y", name: "Another", cat: "core", per: 50, n: 5 }], 500, []).notes
     .some((x) => /non-character units needed/.test(x.text)), false);


/* ---- every troop code the catalogue uses has a name ------------------
   The catalogue spells four of these differently from the rulebook's
   two-letter forms, and the screen falls back to printing the raw code:
   every Treeman in the Wood Elf list said "Be" where its troop type
   should have been. These are the codes the five loaded catalogues
   actually carry. */
const CODES = ["Be", "HCa", "HCh", "HI", "LCa", "LCh", "MCa", "MCr", "MI", "NChar", "RI", "Sw", "WB", "WM"];
for (const code of CODES)
  eq(`${code} has a name`, M.TROOP_TYPES[code] !== undefined, true);
eq("the four the catalogue spells its own way are named",
   ["Be", "Sw", "WB"].map((c) => M.TROOP_TYPES[c]), ["Behemoth", "Swarm", "War Beast"]);
eq("a named character is not given a troop type it does not have",
   M.TROOP_TYPES.NChar, "");

/* ---- how long the game lasts ---------------------------------------
   A Battle March is five rounds. But a Battle March is fought up to
   750 points and the campaign climbs past that, and above it the
   armies are fighting an ordinary Warhammer battle, which is six at a
   fixed length. Five was being handed out at every size. */
{
  const src2 = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
  const m = src2.match(/(?:const|let) BATTLE_MARCH_ROUNDS[\s\S]{0,320}?muster \|\| 0[\s\S]{0,120}?;\n/);
  const f = new Function("BATTLE_MARCH_MAX", `${m[0]} return roundsFor;`)(750);
  eq("a 500 point muster is a Battle March", f(500), 5);
  eq("so is 750, the largest there is", f(750), 5);
  eq("751 is an ordinary battle", f(751), 6);
  eq("and so is 1000", f(1000), 6);
  eq("and 1250", f(1250), 6);
}

console.log(bad ? `\n${bad} FAILED` : "\nmustering: all good");
process.exit(bad ? 1 : 0);
