/* Who may ride in the lists, and what happens when fewer than three can.

   There is no "knight" troop type in the data — Bretonnian characters
   are RI or HCa like anyone else — so eligibility is read off the Vow.
   A knight must also be on the roster and bound to a seat; the lists
   used to be padded out with invented household knights, which let the
   court raise a knight who was in no army at all. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const isBretonnian =");
const b = Math.min(...["/* The rules of the campaign", "/* The deployment map, drawn to scale"]
  .map((m) => src.indexOf(m, a)).filter((i) => i > 0));
fs.writeFileSync("./_k.mjs", src.slice(a, b) +
  "\nexport { newTourney, ensureRetinue, isKnightly, RETINUE_MAX };");
const T = await import("./_k.mjs?" + Date.now());

let bad = 0;
const eq = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${what}  → ${JSON.stringify(got)}${ok ? "" : "  want " + JSON.stringify(want)}`);
};

// --- who counts as a knight, straight off the real catalogue shapes --
const ch = (name, rules) => ({ id: name, cat: "character", name, rules: rules.map((n) => ({ name: n })) });
const baron    = ch("Baron",            ["Blessings of the Lady", "Rallying Cry", "The Knight's Vow"]);
const duke     = ch("Duke",             ["Blessings of the Lady", "The Grail Vow"]);
const paladin  = ch("Paladin",          ["Rallying Cry", "The Knight's Vow"]);
const cecil    = ch("Sir Cecil Gastonne", ["The Wyrm Slayer", "The Exile's Vow"]);
const damsel   = ch("Damsel",           ["Aura of the Lady", "Lore of the Lady"]);
const prophet  = ch("Prophetess",       ["Aura of the Lady", "Shield of the Lady"]);
const sergeant = ch("Sergeant-at-Arms", ["Levies", "Peasant's Duty", "Peasantry"]);
const elisse   = ch("Lady Élisse Duchaard", ["Aura of the Lady", "Beguiling Aura"]);
const green    = ch("The Green Knight", ["Blessed Knight", "Ethereal", "Loner"]);

eq("a baron has taken the Knight's Vow",  T.isKnightly(baron), true);
eq("a duke has the Grail Vow",            T.isKnightly(duke), true);
eq("a paladin rides",                     T.isKnightly(paladin), true);
eq("Sir Cecil has the Exile's Vow",       T.isKnightly(cecil), true);
eq("a damsel does not ride",              T.isKnightly(damsel), false);
eq("nor a prophetess",                    T.isKnightly(prophet), false);
eq("nor a sergeant-at-arms",              T.isKnightly(sergeant), false);
eq("nor Lady Élisse",                     T.isKnightly(elisse), false);
eq("the Green Knight has no vow of his own", T.isKnightly(green), false);

// not a character at all
eq("a unit of knights is not a character",
   T.isKnightly({ cat: "core", name: "Mounted Knights of the Realm", rules: [{ name: "The Knight's Vow" }] }), false);
eq("nothing is not a knight", T.isKnightly(null), false);

// --- the retinue is only ever bound roster knights -------------------
const seat = (id, unitId) => ({ id, name: id, honours: [], disgraces: [], unitId });

eq("an unbound seat is dropped",
   T.ensureRetinue([seat("k1", "u1"), { id: "k2", name: "invented" }], ["u1"]).map((k) => k.id), ["k1"]);
eq("a seat bound to someone off the roster is dropped",
   T.ensureRetinue([seat("k1", "u1"), seat("k2", "gone")], ["u1"]).map((k) => k.id), ["k1"]);
eq("three bound knights all ride",
   T.ensureRetinue([seat("k1","u1"), seat("k2","u2"), seat("k3","u3")], ["u1","u2","u3"]).length, 3);
eq("never more than three",
   T.ensureRetinue([seat("k1","u1"), seat("k2","u2"), seat("k3","u3"), seat("k4","u4")],
                   ["u1","u2","u3","u4"]).length, T.RETINUE_MAX);
eq("an empty retinue stays empty", T.ensureRetinue([], ["u1"]).length, 0);
eq("no retinue at all is safe", T.ensureRetinue(null, ["u1"]).length, 0);

// --- the day is sized to the knights who ride ------------------------
const day = (n) => T.newTourney("oli", "t-lyonesse",
  Array.from({ length: n }, (_, i) => seat(`k${i}`, `u${i}`)),
  Array.from({ length: n }, (_, i) => `u${i}`));

for (const n of [1, 2, 3]) {
  const t = day(n);
  eq(`${n} knight${n === 1 ? "" : "s"}: ${n} joust${n === 1 ? "" : "s"}`, t.jousts.length, n);
  eq(`${n}: the rival house sends the same number`, t.theirs.length, n);
  eq(`${n}: every rider is one of yours`, t.mine.length, n);
}

// everyone who rides keeps their own record
const t3 = day(3);
eq("riders keep their roster ids", t3.mine.map((k) => k.id), ["k0", "k1", "k2"]);

// a general with nobody eligible gets no tourney at all
const none = T.newTourney("oli", "t-lyonesse", [], []);
eq("nobody bound, nobody rides", none.jousts.length, 0);

console.log(bad ? `\n${bad} FAILED` : "\nknights: all good");
process.exit(bad ? 1 : 0);
