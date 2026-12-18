/* Supply lines, including the shoulder rule: an army one territory
   beyond its own border is still fed, and draws the bonus of the
   region feeding it. Two territories out and it is on its own. */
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

const consts = grab("const SUPPLY_CAP = 10;", "const D100 = [");
const body = grab("  const supplyLine = (regionId, generalId,", "  const supplyFor =");

fs.writeFileSync("./_sup.mjs",
  consts + "\nlet neighboursOf = {};\nlet campaign = { ownership: {}, capitals: {} };\n" +
  "let _shut = new Set();\nconst stepShut = (a, b) => _shut.has(`${a}|${b}`);\n" +
  "let _ups = new Set();\nconst hasUpgrade = (c, gid, id) => _ups.has(id);\n" +
  "let _forts = {};\n" +
  body.replace("  const supplyLine =", "export const supplyLine =") +
  "\nexport const setMap = (n) => { neighboursOf = n; };" +
  "\nexport const setUpgrades = (ids) => { _ups = new Set(ids); };" +
  "\nexport const setForts = (f) => { _forts = f; campaign = { ...campaign, forts: f }; };" +
  "\nexport const setShut = (pairs) => { _shut = new Set(pairs.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`])); };" +
  "\nexport { supplyBonus, SUPPLY_CAP, STRANDED_PENALTY };");

const M = await import("./_sup.mjs?" + Date.now());

/*  A simple chain, plus a spur:
      cap — b — c — d        (oli owns cap, b, c)
                  |
                  e          (nobody owns d or e)
*/
M.setMap({
  cap: ["b"], b: ["cap", "c"], c: ["b", "d"], d: ["c", "e"], e: ["d"],
});
const own = { cap: "oli", b: "oli", c: "oli" };
const caps = { oli: "cap" };
const line = (where, ownership = own) => M.supplyLine(where, "oli", ownership, caps);

let bad = 0;
const eq = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${what}  → ${JSON.stringify(got)}${ok ? "" : "  want " + JSON.stringify(want)}`);
};
const shape = (l) => [l.connected, l.length, !!l.forward];

// the old behaviour, unchanged
eq("standing on the capital",          shape(line("cap")), [true, 1, false]);
eq("standing on own ground up a chain", shape(line("c")),  [true, 3, false]);

// the new rule
eq("one step over the border is fed",   shape(line("d")),  [true, 3, true]);
eq("two steps over the border is not",  shape(line("e")),  [false, 0, false]);

// it is the region behind that sets the bonus, not the foreign ground
eq("forward bonus equals the feeding region's",
   M.supplyBonus(line("d")), M.supplyBonus(line("c")));
eq("stranded still takes the penalty",
   M.supplyBonus(line("e")), M.STRANDED_PENALTY);

// a fallen capital strands everything, shoulder or not
const fallen = { ...own, cap: "josh" };
eq("fallen capital, on own ground",   shape(line("c", fallen)), [false, 0, false]);
eq("fallen capital, on the shoulder", shape(line("d", fallen)), [false, 0, false]);

// a break in the middle cuts off everything past it
const cut = { cap: "oli", b: "josh", c: "oli" };
eq("broken chain strands the far region", shape(line("c", cut)), [false, 0, false]);
eq("and the shoulder beyond it",          shape(line("d", cut)), [false, 0, false]);

// the trail reaches the army: the path starts where it stands
eq("forward path starts at the army", line("d").path, ["d", "c", "b", "cap"]);

// no capital at all
eq("no capital, no line", shape(M.supplyLine("c", "oli", own, {})), [false, 0, false]);


/* ---- a shut pass part way along the line ---------------------------
   Winter does not cut the line — the capital is still standing and the
   army is not stranded — but nothing comes over a snowed-up pass, so
   only the run on the army's own side of it is counted. */
M.setShut([]);
eq("with every road open the whole chain counts", line("c").length, 3);

M.setShut([["b", "c"]]);
const snow = line("c");
eq("a pass behind the army stops the count there", snow.length, 1);
eq("…but the army is not stranded",                 snow.connected, true);
eq("…and the chain is still drawn whole",           snow.path, ["c", "b", "cap"]);
eq("…with only the near side feeding it",           snow.fedPath, ["c"]);
eq("the bonus is what the near side is worth",      M.supplyBonus(snow), 1);
eq("standing in the capital is unaffected",         line("cap").length, 1);
eq("a region before the pass still counts in full", line("b").length, 2);

/* The shoulder rule meets the snow: an army on foreign ground draws on
   the region feeding it, unless the road to that region is the shut
   one, in which case nothing reaches it — though it is still not cut
   off, and the road opens again in spring. */
M.setShut([]);
eq("over the border, fed in full", line("d").length, 3);
M.setShut([["c", "d"]]);
const shoulder = line("d");
eq("over the border and over a shut pass, nothing is fed", shoulder.length, 0);
eq("…but it is not stranded either",                       shoulder.connected, true);
eq("…and draws no bonus at all",                           M.supplyBonus(shoulder), 0);
eq("…which is not the stranded penalty",
   M.supplyBonus(shoulder) > M.STRANDED_PENALTY, true);

/* Given a choice, the line that feeds best wins — which is not always
   the longest one. Here the long way home crosses the snow and the
   short way does not, so the short way is the line.
       cap — b — c — army        (long way, 4, but b—c is shut)
       cap — x — army            (short way, 3, open)                */
M.setMap({
  cap: ["b", "x"], b: ["cap", "c"], c: ["b", "army"],
  x: ["cap", "army"], army: ["c", "x"],
});
const own2 = { cap: "oli", b: "oli", c: "oli", x: "oli", army: "oli" };
const pick = (sh) => { M.setShut(sh); return M.supplyLine("army", "oli", own2, { oli: "cap" }); };
eq("with both roads open it takes the longer line", pick([]).length, 4);
const chosen = pick([["b", "c"]]);
eq("with the long way snowed it takes the short one", chosen.length, 3);
eq("…and that line is the one drawn",                 chosen.path, ["army", "x", "cap"]);
/* With both roads snowed it still takes the one that feeds more: the
   long way is shut at b—c, which leaves army and c on the near side,
   while the short way is shut at the army's own doorstep and leaves
   only the ground it stands on. */
const bothShut = pick([["b", "c"], ["x", "army"]]);
eq("with both snowed it takes the one that feeds more", bothShut.length, 2);
eq("…by the line with the pass furthest away",          bothShut.fedPath, ["army", "c"]);
eq("…and is still not stranded",                        bothShut.connected, true);


/* ---- The Quartermaster ---------------------------------------------
   The wagons normally reach one region past your border. With the
   Quartermaster they reach two, so an army can work that much deeper
   into somebody else's country and still be fed.
       cap — b — c — d — e      (oli owns cap, b, c; d and e are nobody's) */
M.setShut([]);
M.setMap({ cap: ["b"], b: ["cap", "c"], c: ["b", "d"], d: ["c", "e"], e: ["d"] });
const far = () => M.supplyLine("e", "oli", { cap: "oli", b: "oli", c: "oli" }, { oli: "cap" });

M.setUpgrades([]);
eq("two regions out is stranded",            far().connected, false);
eq("…and draws the penalty",                 M.supplyBonus(far()), M.STRANDED_PENALTY);
M.setUpgrades(["quarter"]);
const q = far();
eq("the Quartermaster reaches it",           q.connected, true);
eq("…drawing what the country behind is worth", q.length, 3);
eq("…by way of the ground between",          q.path, ["e", "d", "c", "b", "cap"]);
eq("one region out is unchanged by it",
   M.supplyLine("d", "oli", { cap: "oli", b: "oli", c: "oli" }, { oli: "cap" }).length, 3);
M.setUpgrades([]);
eq("and without it, stranded again",         far().connected, false);

/* Three regions out is beyond even the Quartermaster. */
M.setMap({ cap: ["b"], b: ["cap", "c"], c: ["b", "d"], d: ["c", "e"], e: ["d", "f"], f: ["e"] });
M.setUpgrades(["quarter"]);
eq("three regions out is still too far",
   M.supplyLine("f", "oli", { cap: "oli", b: "oli", c: "oli" }, { oli: "cap" }).connected, false);

/* The wagons do not cross a shut pass to get there either. */
M.setMap({ cap: ["b"], b: ["cap", "c"], c: ["b", "d"], d: ["c", "e"], e: ["d"] });
M.setShut([["e", "d"]]);
eq("a shut pass stops the Quartermaster too",
   M.supplyLine("e", "oli", { cap: "oli", b: "oli", c: "oli" }, { oli: "cap" }).connected, false);
M.setShut([]);
M.setUpgrades([]);


/* ---- a fort is a second seat ---------------------------------------
   A line may run home to a fort as well as to the capital, which is
   the campaign's only answer to losing a capital. A fort belongs to
   whoever holds the ground, so it is read off the ownership.
       cap — b — c — d — e      (oli owns everything but e) */
M.setUpgrades([]); M.setShut([]); M.setForts({});
M.setMap({ cap: ["b"], b: ["cap", "c"], c: ["b", "d"], d: ["c", "e"], e: ["d"] });
const allOli = { cap: "oli", b: "oli", c: "oli", d: "oli" };
const capGone = { cap: "josh", b: "oli", c: "oli", d: "oli" };
const at = (where, own) => M.supplyLine(where, "oli", own, { oli: "cap" });

eq("with no fort, a fallen capital strands everything", at("d", capGone).connected, false);
M.setForts({ d: { by: "oli" } });
const held = at("d", capGone);
eq("a fort keeps the army supplied when the capital has fallen", held.connected, true);
eq("…standing in the fort itself is a line of one",            held.length, 1);
eq("…and the line is named for the fort",                      held.capital, "d");
eq("an army back down the chain reaches the fort",             at("b", capGone).connected, true);
eq("…counting the ground between",                             at("b", capGone).length, 3);

// With the capital standing, the longer of the two homes wins.
M.setForts({ b: { by: "oli" } });
eq("the line takes whichever home is further", at("d", allOli).length, 4);
M.setForts({});
eq("and without the fort it is the same by the capital", at("d", allOli).length, 4);

// A fort in ground somebody else holds is not yours.
M.setForts({ d: { by: "oli" } });
eq("a fort in ground you have lost is no home to you",
   M.supplyLine("d", "oli", { cap: "josh", b: "josh", c: "josh", d: "josh" }, { oli: "cap" }).connected,
   false);
M.setForts({});

/* ---- a harbour carries supply --------------------------------------
   A harbour is a route like any other, so the supply walk crosses it
   without being told about it. This is what makes two scattered
   coastal holdings into one empire. */
M.setMap({ cap: ["b"], b: ["cap"], far: [] });            // far is cut off
eq("an island holding is stranded", M.supplyLine("far", "oli", { cap: "oli", b: "oli", far: "oli" }, { oli: "cap" }).connected, false);
M.setMap({ cap: ["b"], b: ["cap", "far"], far: ["b"] });  // the harbour joins b and far
eq("with the lane open it is supplied",
   M.supplyLine("far", "oli", { cap: "oli", b: "oli", far: "oli" }, { oli: "cap" }).connected, true);
eq("…counting the whole chain",
   M.supplyLine("far", "oli", { cap: "oli", b: "oli", far: "oli" }, { oli: "cap" }).length, 3);

console.log(bad ? `\n${bad} FAILED` : "\nsupply: all good");
process.exit(bad ? 1 : 0);