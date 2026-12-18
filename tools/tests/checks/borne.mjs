/* What a model carries from the campaign, keyed by the unit it is
   bound to. Sliced live out of app.jsx so the tables under test are
   the ones that ship. */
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

const pre = `const tnum=(x)=>Number(x)||0;
const isGreenskin=(g)=>/(orc|goblin|greenskin)/i.test((g||{}).faction||"");
const isChaos=(g)=>/chaos|khorne|slaanesh|nurgle|tzeentch|undivided/i.test((g||{}).faction||"");
const isHighElf=(g)=>/high elf|high elves/i.test((g||{}).faction||"");
const isBretonnian=(g)=>/bretonn/i.test((g||{}).faction||"");
const rosterOf = (c, gid) => {
  const r = ((c && c.rosters) || {})[gid] || {};
  return { units: Array.isArray(r.units) ? r.units : [] };
};
const charactersOf = (c, gid) =>
  (rosterOf(c, gid).units || []).filter((u) => u && u.cat === "character" && u.name);
const titleOf = (u) => (u && String(u.title || "").trim()) || "";
`;

const body = [
  cut("const HONOURS = [", "const RIVAL_HOUSES = ["),
  cut("const WAAAGH_TIERS = [", "const ORC_NAMES = ["),
  cut("const DEEDS = [", "const ELF_NAMES = ["),
  cut("const rollOf = (c, gid) => {", "const deedsOpen"),
  cut("const PATRONS = {", "const CHAOS_NAMES = ["),
  cut("const gloryOf = (c, gid) => {", "/* What a model carries"),
  cut("const bearerOf = (c, gid, unitId) =>", "/* Taking a gift"),
].join("\n");

const M = await import("data:text/javascript," + encodeURIComponent(
  pre + body + "\nexport { borneBy, statDelta, shiftStat, ruleOnly, HONOURS, DISGRACES, WAAAGH_TIERS, DEEDS, BROKEN_WORDS };"));
const { borneBy, statDelta, shiftStat, ruleOnly, HONOURS, DISGRACES, WAAAGH_TIERS, DEEDS, BROKEN_WORDS } = M;

const bad = [];
const eq = (got, want, what) => { if (got !== want) bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); };

const G = {
  oli:  { id: "oli",  name: "Oli",  faction: "Bretonnia" },
  josh: { id: "josh", name: "Josh", faction: "Chaos (Slaanesh)" },
  alex: { id: "alex", name: "Alex", faction: "Chaos (Khorne)" },
  jonny:{ id: "jonny",name: "Jonny",faction: "Orcs & Goblins" },
  nick: { id: "nick", name: "Nick", faction: "High Elves" },
  phil: { id: "phil", name: "Phil", faction: "Wood Elves" },
};
const generals = Object.values(G);

// 1 · nothing bound, nothing borne
eq(Object.keys(borneBy({ generals }, "oli")).length, 0, "an unmarked Bretonnian bears nothing");
eq(Object.keys(borneBy({ generals }, "nobody")).length, 0, "an unknown general bears nothing");
eq(Object.keys(borneBy({}, "oli")).length, 0, "an empty campaign bears nothing");

// 2 · the lists: honours and disgraces land on the knight's own unit
{
  const c = { generals, retinue: { oli: [
    { id: "k1", name: "Bohemond of Beauclair", unitId: "u-pal", honours: [4], disgraces: [] },
    { id: "k2", name: "Reynard of Rosaile", honours: [2], disgraces: [] },          // unbound
    { id: "k3", name: "Perrin of Rosaile", unitId: "u-dam", honours: [], disgraces: [1, 6] },
  ] } };
  const b = borneBy(c, "oli");
  eq(Object.keys(b).sort().join(), "u-dam,u-pal", "only bound knights appear");
  eq(b["u-pal"].who, "Bohemond of Beauclair", "the knight's name leads the strip");
  eq(b["u-pal"].label, "in the lists", "the Bretonnian label");
  eq(b["u-pal"].lines.length, 1, "one honour");
  eq(b["u-pal"].lines[0].name, HONOURS[3].name, "honour 4 is The Gilded Harness");
  eq(b["u-pal"].lines[0].kind, "gain", "an honour is a gain");
  eq(b["u-dam"].lines.map((l) => l.kind).join(), "loss,loss", "two disgraces, both losses");
  eq(b["u-dam"].lines[1].name, DISGRACES[5].name, "disgrace 6 is Whispers at Court");
}

// 3 · a knight with no marks at all makes no strip
{
  const c = { generals, retinue: { oli: [{ id: "k1", name: "A", unitId: "u1", honours: [], disgraces: [] }] } };
  eq(Object.keys(borneBy(c, "oli")).length, 0, "an unmarked bound knight makes no strip");
}

// 4 · the gods: the note is the line, and a blank note still says something
{
  const c = { generals, glory: { josh: { champion: "Sa'vhel", unitId: "u-sorc",
    gifts: [{ note: "Serpentine limbs — +1 Attack" }, { note: "" }], husks: [], pending: 0 } } };
  const b = borneBy(c, "josh");
  eq(b["u-sorc"].who, "Sa'vhel", "the champion's name");
  eq(b["u-sorc"].label, "2 indulgences", "Slaanesh counts indulgences");
  eq(b["u-sorc"].lines[0].effect, "Serpentine limbs — +1 Attack", "a written gift reads as written");
  eq(b["u-sorc"].lines[0].name, null, "a gift has no name of its own");
  eq(b["u-sorc"].lines[1].effect, "an indulgence of the Dark Prince, not yet written down",
     "a blank gift still names the patron");
}
{
  const c = { generals, glory: { alex: { champion: "Kar'gul", unitId: "u-asp",
    gifts: [{ note: "x" }], husks: [], pending: 2 } } };
  eq(borneBy(c, "alex")["u-asp"].label, "1 blessings", "Khorne counts blessings");
}
{   // a champion with no gifts yet, however many he owes, bears nothing
  const c = { generals, glory: { josh: { champion: "Sa'vhel", unitId: "u-sorc",
    gifts: [], husks: [], pending: 3 } } };
  eq(Object.keys(borneBy(c, "josh")).length, 0, "pending answers are not yet gifts");
}

// 5 · the Waaagh: every tier grown through, not just the one he stands on
{
  const c = { generals, waaagh: { jonny: { size: 7, boss: "Gurzag da Basher", unitId: "u-bigboss" } } };
  const b = borneBy(c, "jonny");
  eq(b["u-bigboss"].label, "Big an' Mean", "the tier he stands on names the strip");
  eq(b["u-bigboss"].lines.length, 2, "two tiers grown through at size 7");
  eq(b["u-bigboss"].lines[0].name, WAAAGH_TIERS[1].name, "the first tier is still carried");
  eq(b["u-bigboss"].lines.every((l) => l.kind === "gain"), true, "the Waaagh only gives");
}
{
  const c = { generals, waaagh: { jonny: { size: 2, boss: "Snagga", unitId: "u-b" } } };
  eq(Object.keys(borneBy(c, "jonny")).length, 0, "below the first tier he has gained nothing");
}
{
  const c = { generals, waaagh: { jonny: { size: 99, boss: "Grimgor", unitId: "u-b" } } };
  eq(borneBy(c, "jonny")["u-b"].lines.length, WAAAGH_TIERS.length - 1, "size is capped at the top tier");
}

// 6 · the Roll of Honour: kept, broken and promised, told apart
{
  const c = { generals, roll: { nick: { name: "Prince Aedhmar", unitId: "u-noble",
    inscribed: [1], broken: [3], declared: { deed: 5, purpose: "inscribe" } } } };
  const b = borneBy(c, "nick");
  eq(b["u-noble"].label, "the Roll of Honour", "the High Elf label");
  eq(b["u-noble"].lines.length, 3, "one kept, one broken, one promised");
  eq(b["u-noble"].lines[0].kind, "gain", "an inscribed deed is a gain");
  eq(b["u-noble"].lines[0].effect, DEEDS[0].gain, "and it carries the deed's gain");
  eq(b["u-noble"].lines[1].kind, "loss", "a broken word is a loss");
  eq(b["u-noble"].lines[1].name, BROKEN_WORDS[2].name, "mark 3 is A Name Diminished");
  eq(b["u-noble"].lines[2].kind, "vow", "a declared deed is neither");
  eq(b["u-noble"].lines[2].effect, `Declared — ${DEEDS[4].needs}`, "and says what it needs");
}
{   // a prince who has promised nothing and done nothing bears nothing
  const c = { generals, roll: { nick: { name: "N", unitId: "u1", inscribed: [], broken: [], declared: null } } };
  eq(Object.keys(borneBy(c, "nick")).length, 0, "an unproven prince bears nothing");
}

// 7 · a track only reads its own faction's record
{
  const c = { generals,
    retinue: { phil: [{ id: "k", name: "K", unitId: "u1", honours: [1], disgraces: [] }] },
    waaagh:  { phil: { size: 12, boss: "B", unitId: "u2" } },
    glory:   { phil: { champion: "C", unitId: "u3", gifts: [{ note: "x" }], husks: [], pending: 0 } },
    roll:    { phil: { name: "P", unitId: "u4", inscribed: [1], broken: [], declared: null } } };
  eq(Object.keys(borneBy(c, "phil")).length, 0, "a Wood Elf has no track to read");
}

// 8 · two knights bound to the same model share one strip
{
  const c = { generals, retinue: { oli: [
    { id: "k1", name: "First", unitId: "u1", honours: [1], disgraces: [] },
    { id: "k2", name: "Second", unitId: "u1", honours: [], disgraces: [2] },
  ] } };
  const b = borneBy(c, "oli");
  eq(Object.keys(b).length, 1, "one model, one strip");
  eq(b.u1.who, "First", "the first knight named keeps the heading");
  eq(b.u1.lines.length, 2, "and both sets of marks are carried");
}

// 9 · bad data does not throw
for (const c of [
  { generals, retinue: { oli: [{ unitId: "u1", honours: [99], disgraces: [0] }] } },
  { generals, waaagh: { jonny: { size: null, unitId: "u1" } } },
  { generals, roll: { nick: { unitId: "u1", inscribed: [42], broken: [99], declared: { deed: 77 } } } },
  { generals, glory: { josh: { unitId: "u1", gifts: [{}] } } },
]) {
  try { borneBy(c, Object.keys(c.retinue || c.waaagh || c.roll || c.glory)[0]); }
  catch (err) { bad.push(`nonsense data threw: ${err.message}`); }
}

// ---------------------------------------------------------------
// The profile modifiers. A wrong answer here silently changes
// somebody's stats, so the cases that matter are the ones that must
// NOT move: conditions, other targets, and columns that do not exist.
// ---------------------------------------------------------------
const delta = (s) => JSON.stringify(statDelta(s));

// 10 · a bare modifier moves its column
eq(delta("+1 Strength"), '{"S":1}', "a bare modifier");
eq(delta("+1 Strength."), '{"S":1}', "a trailing full stop is not part of it");
eq(delta("-1 Leadership."), '{"Ld":-1}', "a minus reads as a minus");
eq(delta("+1 Leadership. The lads have started listening."), '{"Ld":1}',
   "a sentence of flavour after it is ignored");
eq(delta("+2 Wounds"), '{"W":2}', "the plural the books use");
eq(delta("+1 Wound."), '{"W":1}', "the singular the campaign's tables use");
eq(delta("+1 to Strength"), '{"S":1}', "a player may write 'to'");
eq(delta("+1 WS"), '{"WS":1}', "an abbreviation");

// 11 · a player's own gift note, written the way they write them
eq(delta("Serpentine limbs — +1 Attack"), '{"A":1}', "an em dash separates name from effect");
eq(delta("Serpentine limbs - +1 Attack"), '{"A":1}', "a spaced hyphen does too");
eq(delta("Unnatural speed · +1 Initiative"), '{"I":1}', "and a middle dot");

// 12 · THE ONES THAT MUST NOT MOVE
eq(delta("+1 Strength on any turn this character charges."), "{}",
   "a conditional modifier is not applied");
eq(delta("Scented aura — enemies in base contact take -1 Leadership"), "{}",
   "a modifier aimed at the enemy is not taken off this model");
eq(delta("Your opponent is -1 Leadership"), "{}", "nor one aimed at the opponent");
eq(delta("+1 to armour value. The duke's own armourers saw to it."), "{}",
   "armour is not a column on the profile");
eq(delta("-1 to armour value, and no armourer will touch it."), "{}",
   "nor is it when it is taken away");
eq(delta("May carry 10 points of magic items beyond what the list allows."), "{}",
   "points of magic items are not a stat");
eq(delta("May not be the army's General while any other character could be."), "{}",
   "nor is being passed over");
eq(delta("Declared — Beat someone who has beaten you before."), "{}",
   "a deed's wording never moves a profile");
eq(delta("+1 Leadership against Orcs"), "{}", "a modifier against one enemy is conditional");
eq(delta(""), "{}", "nothing in, nothing out");
eq(delta(null), "{}", "and nothing at all does not throw");

// 13 · every gain and loss in the campaign's own tables is read the
//      way it was meant, checked by hand against each table
const expect = {
  honours:  [{ Ld: 1 }, { WS: 1 }, { I: 1 }, {}, {}, {}],
  disgraces:[{ Ld: -1 }, { WS: -1 }, { I: -1 }, {}, {}, {}],
  deeds:    [{ WS: 1 }, { W: 1 }, { Ld: 1 }, { A: 1 }, { I: 1 }, {}],
  broken:   [{ Ld: -1 }, { WS: -1 }, { I: -1 }, {}, {}, {}],
};
HONOURS.forEach((h, i) => eq(delta(h.effect), JSON.stringify(expect.honours[i]), `honour ${i + 1} (${h.name})`));
DISGRACES.forEach((d, i) => eq(delta(d.effect), JSON.stringify(expect.disgraces[i]), `disgrace ${i + 1} (${d.name})`));
DEEDS.forEach((d, i) => eq(delta(d.gain), JSON.stringify(expect.deeds[i]), `deed ${i + 1} (${d.name})`));
BROKEN_WORDS.forEach((w, i) => eq(delta(w.effect), JSON.stringify(expect.broken[i]), `broken word ${i + 1} (${w.name})`));
WAAAGH_TIERS.slice(1).forEach((t) => {
  if (!Object.keys(statDelta(t.gain)).length) bad.push(`Waaagh tier "${t.name}" moves nothing`);
});

// 14 · the tracks add up on the unit
{
  const c = { generals, waaagh: { jonny: { size: 9, boss: "Gurzag", unitId: "u1" } } };
  eq(JSON.stringify(borneBy(c, "jonny").u1.delta), '{"Ld":1,"S":1,"W":1}',
     "three tiers stack into one set of changes");
}
{
  const c = { generals, roll: { nick: { name: "P", unitId: "u1",
    inscribed: [1], broken: [2], declared: { deed: 1, purpose: "inscribe" } } } };
  eq(JSON.stringify(borneBy(c, "nick").u1.delta), "null",
     "a deed kept and the same word broken cancel to nothing");
}
{
  const c = { generals, retinue: { oli: [
    { id: "k", name: "K", unitId: "u1", honours: [4, 5], disgraces: [] } ] } };
  eq(JSON.stringify(borneBy(c, "oli").u1.delta), "null",
     "marks that touch no column leave the profile alone");
  eq(borneBy(c, "oli").u1.lines.every((l) => l.moves === false), true,
     "and each is flagged as not moving one");
}
{
  const c = { generals, glory: { josh: { champion: "S", unitId: "u1", gifts: [
    { note: "Serpentine limbs — +1 Attack" },
    { note: "Scented aura — enemies in base contact take -1 Leadership" },
  ], husks: [], pending: 0 } } };
  const b = borneBy(c, "josh").u1;
  eq(JSON.stringify(b.delta), '{"A":1}', "the gift about him counts, the one about them does not");
  eq(b.lines.map((l) => l.moves).join(), "true,false", "and the card knows which is which");
}

// 15 · a vow never moves a profile, however it is worded
{
  const c = { generals, roll: { nick: { name: "P", unitId: "u1", inscribed: [], broken: [],
    declared: { deed: 1, purpose: "inscribe" } } } };
  eq(JSON.stringify(borneBy(c, "nick").u1.delta), "null", "a declared deed is a promise, not a gain");
}

// 16 · shifting a stat only works on a number
eq(shiftStat("4", 1), "5", "a number shifts");
eq(shiftStat(4, -1), "3", "even given as a number");
eq(shiftStat("10", 1), "11", "and through ten");
eq(shiftStat("-", 1), null, "a dash is left alone");
eq(shiftStat("*", 1), null, "so is a star");
eq(shiftStat("4+", 1), null, "and so is a roll");
eq(shiftStat("2D6", 1), null, "and a dice value");
eq(shiftStat("", 1), null, "and nothing at all");
eq(shiftStat("1", -5), "0", "a stat does not go below nothing");


// Both signs must parse. The rules text uses a real minus because that
// is what reads right in print; a hyphen typed by hand has to work too.
eq(JSON.stringify(M.statDelta("-1 Leadership.")), '{"Ld":-1}', "a hyphen parses");
eq(JSON.stringify(M.statDelta("\u22121 Leadership.")), '{"Ld":-1}', "a minus sign parses");
eq(JSON.stringify(M.statDelta("\u22122 Weapon Skill")), '{"WS":-2}', "a minus with a stat word");
eq(JSON.stringify(M.statDelta("+1 Initiative.")), '{"I":1}', "plus still parses");


/* A track whose character nobody has bound to a model still has to
   reach a card. Josh's champion carried two gifts with unitId null,
   and borneBy dropped the lot — which is every Chaos general until
   somebody thinks to bind a champion, and every gift that moves no
   column has nowhere else to be read. */
{
  const c = {
    generals: [{ id: "x", name: "Josh", faction: "Chaos (Slaanesh)" }],
    rosters: { x: { units: [{ id: "u-sorc", name: "Exalted Sorcerer", cat: "character" },
                            { id: "u-warr", name: "Chaos Warriors", cat: "core" }] } },
    glory: { x: { champion: "Valnir the Pale", unitId: null,
                  gifts: [{ gift: 11, note: "Distracting Beauty — Enemy models in base contact are −1 to hit this character." },
                          { gift: 3, note: "One Hand More — +1 Attack." }], husks: [], pending: 0 } },
  };
  const b = borneBy(c, "x");
  const slot = b["u-sorc"];
  eq(!!slot, true, "an unbound champion is written on the first character");
  if (slot) {
    eq(slot.lines.length, 2, "both gifts are on the card");
    eq(slot.lines.filter((l) => l.moves).length, 1,
       "the one that moves a column is marked as moving");
    eq(slot.lines.filter((l) => !l.moves).length, 1,
       "the one that moves nothing is still shown");
    eq(JSON.stringify(slot.delta), JSON.stringify({ A: 1 }),
       "and the profile moves by exactly the one that moves it");
  }
  /* The hide-flavour button reaches these lines too: the rule stays,
     the colour after it goes. */
  const gift = "Distracting Beauty — Enemy models in base contact are −1 to hit this character. It is very hard to hit a thing you have stopped wanting to.";
  eq(ruleOnly(gift).includes("−1 to hit"), true, "hiding flavour keeps the rule");
  eq(ruleOnly(gift).includes("stopped wanting"), false, "hiding flavour drops the colour");
  eq(ruleOnly("+1 Attack. It came out of his back, and it holds a weapon well enough.").trim(),
     "+1 Attack.", "a stat line keeps only its stat");
  eq(ruleOnly("Athel Loren is neither with you nor against you. Nothing changes."),
     "Athel Loren is neither with you nor against you. Nothing changes.",
     "a line with no rule in it is left whole rather than blanked");

  /* A model named in the list builder is called by that name. */
  const c3 = JSON.parse(JSON.stringify(c));
  c3.rosters.x.units[0].title = "Valnir, Chosen of the Prince";
  eq(borneBy(c3, "x")["u-sorc"].who, "Valnir, Chosen of the Prince",
     "the name comes from the list builder when it is set");
  eq(borneBy(c, "x")["u-sorc"].who, "Valnir the Pale",
     "and the track's own name stands in when it is not");

  /* An explicit binding still wins. */
  const c2 = JSON.parse(JSON.stringify(c));
  c2.glory.x.unitId = "u-warr";
  eq(!!borneBy(c2, "x")["u-warr"], true, "a champion bound to a unit stays on that unit");
}
console.log(bad.length ? `borne: ${bad.length} FAILED\n - ${bad.join("\n - ")}` : "borne: all checks pass");
process.exit(bad.length ? 1 : 0);
