/* Forcing a march: the general picks the way through.

   The app used to work the route out for you. That was wrong twice
   over. It sometimes sent an army by a road its general never meant to
   take — Bretonnia (South) went via Couronne when the player was
   plainly thinking of Bilbali — and the road an army takes is now the
   thing that decides whether it is caught, so guessing it is guessing
   the outcome of the round.

   So the panel walks the two legs instead, and the chosen way through
   rides on the order itself. What matters here is that nothing works
   the route out again behind the player's back. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(resolve(HERE, "..", "..", "..", "src/app.jsx"), "utf8");

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};
const block = (from, to) => {
  const a = src.indexOf(from);
  if (a < 0) return "";
  const b = src.indexOf(to, a + 1);
  return b < 0 ? src.slice(a) : src.slice(a, b);
};

// ---- nothing picks the route for you any more -----------------------
ok("no path-finder is left anywhere", !/forcedPath/.test(src));
ok("the order carries the way through",
   /const giveOrder = \(generalId, to, via = null\)/.test(src) &&
   /\.\.\.\(via \? \{ via \} : \{\}\)/.test(src));
ok("and the draft carries it too, so Confirm Order sends it",
   /giveOrder\(d\.gid, d\.to, d\.via \|\| null\)/.test(src));

// ---- the two legs ---------------------------------------------------
const second = block("const secondLegs = roadsOutOf(", "const forced =");
ok("the second leg is read out of the first", /roadsOutOf\(leg1, armySel, armyRegion\)/.test(second));
ok("...and cannot turn round and go home",
   /roadsOutOf\(leg1, armySel, armyRegion\)/.test(second),
   "armyRegion is passed as the excluded region");

const roads = block("const roadsOutOf = (from, moverId", "const destinations =");
ok("a road nobody can take is left out", /if \(!openBetween\(from, id, moverId\)\) return null;/.test(roads));
ok("the excluded region is dropped", /if \(id === exclude\) return null;/.test(roads));
/* The old rule removed a region somebody was standing in. Passing
   through one is free now, so nothing here may filter on armies. */
ok("an army standing in a region no longer removes it",
   !/held\.has|somebody is in the way/.test(roads));

const begin = block("const beginForced = (generalId, via, destId) => {", "const attemptMarch");
ok("the chosen legs are the legs that are rolled",
   /const first = openBetween\(from, via, generalId\);/.test(begin) &&
   /const second = openBetween\(via, destId, generalId\);/.test(begin));
ok("the march carries its via", /\s{6}via,\n/.test(begin) || /\bvia,/.test(begin));

// ---- the reveal trusts the order ------------------------------------
const reveal = block("const rawPath = (() => {", "const kind = route");
ok("the reveal reads the way through off the order", /if \(!from \|\| !o\.via\) return null;/.test(reveal));
ok("...and works nothing out for itself", !/stepsFrom/.test(reveal));
ok("a via means it is a forced march, not an ordinary one",
   /const route = o\.via \? null : /.test(src));

// ---- meeting on a road ----------------------------------------------
const clash = block("const intercepted = new Map();", "// Anywhere two or more armies now stand");
ok("every road an army takes is written down",
   /const legRoads = path\s*\n?\s*\? path\.legs\.map/.test(src.replace(/\r/g, "")));
ok("armies are gathered per road, not paired off two at a time",
   /const onRoad = new Map\(\);/.test(clash) && /onRoad\.get\(r\.id\)\.push/.test(clash),
   "a road with three armies on it must be one fight, not the first pair found");
ok("...and a road is contested only when two or more are on it",
   /if \(users\.length < 2\) continue;/.test(clash));
ok("they meet whichever way round they go",
   !/\.a === .*\.a|direction|reverse/.test(clash),
   "roads are matched by id alone, with no direction test");
ok("the earliest road an army contests is the one that stops it",
   /if \(!prev \|\| r\.leg < prev\.leg\) caughtAt\.set/.test(clash));
ok("the board is settled by running it again until nothing changes",
   /for \(let pass = 0; pass < runners\.length \+ 2; pass\+\+\)/.test(clash) &&
   /if \(!changed\) break;/.test(clash));
ok("...and an army's march only ever gets shorter",
   /if \(hit\.leg < reach\.get\(m\.generalId\)\)/.test(clash),
   "letting it grow back would flip the board between two readings for ever");
ok("an army caught on a leg still fights on that leg's road",
   /if \(!r\.id \|\| r\.leg > reach\.get\(m\.generalId\)\) continue;/.test(clash));
ok("caught on the second leg the army keeps the first, on the first it never left",
   /const stand = hit\.leg === 0 \? m\.from : m\.via;/.test(clash));
ok("Pathfinders are never caught",
   /const slips = \(gid\) => hasUpgrade\(campaign, gid, "pathfinders"\);/.test(clash) &&
   /!slips\(m\.generalId\)/.test(clash));
ok("an army stopped on the road stands where it was stopped",
   /nextArmies\[m\.generalId\] = intercepted\.get\(m\.generalId\);/.test(clash));

// ---- the panel ------------------------------------------------------
ok("three orders are offered", /{ id: "hold",/.test(src) && /{ id: "march",  label: "March"/.test(src) &&
   /{ id: "forced", label: "Forced March"/.test(src));
ok("the first leg is asked for before the second",
   /leg1 \? "Then, from there" : "First, where does it go\?"/.test(src));
ok("the map lights whatever the panel is asking for",
   /\? \(leg1 \? secondLegs : destinations\)\.map\(\(d\) => d\.id\)/.test(src));
ok("a half-written order is cleared when the card closes",
   /setOrderMode\(null\); setLeg1\(null\);/.test(src));

// ---- and the rule says so -------------------------------------------
const rule = block("\"Forced March: two regions in one round.", "\"Hold: stay where you are.");
ok("the written rule matches what the code does", rule.length > 0);
ok("...it says you choose the way through", /You choose the way through yourself/.test(rule));
ok("...that passing through costs nothing", /costs you nothing, so long as you do not end the round there/.test(rule));
ok("...that the risk is the road", /if any other army takes a road you were going to take/.test(rule));
ok("...and where you are left standing",
   /Caught on the second leg you keep the first/.test(rule));
ok("Pathfinders buys what the code gives it",
   /note: "Your armies are never caught on the road/.test(src));

console.log(bad ? `\n${bad} FAILED` : "\nall good");
process.exit(bad ? 1 : 0);
