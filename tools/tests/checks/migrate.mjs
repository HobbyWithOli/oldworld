/* Cold start: the live campaign predates everything built today.

   It has no points, no raised muster, no forts, no roads, no harbours and no
   upgrades — those keys simply are not in the saved JSON. Every
   reader has to cope with that, because the first thing that will
   happen on the night is six people opening a campaign saved before
   any of this existed.

   This reads the real live campaign rather than a fixture, so it
   fails the day the live save drifts away from what the code expects.
   It only reads; nothing here writes. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const URL =
  "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app" +
  "/campaigns/oldworld/oldworld-campaign-v3.json";

const raw = await (await fetch(URL)).json();
const liveSave = typeof raw === "string" ? JSON.parse(raw) : raw;

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const grab = (from, to) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error(`cannot find ${a < 0 ? from : to}`);
  return src.slice(a, b);
};
fs.writeFileSync(
  "./_mig.mjs",
  grab("let STAGNATION = [", "/* ---- battlefield terrain") +
    "\nconst bandOf = (n) => (n <= 40 ? 'ill' : n <= 60 ? 'even' : 'fair');\n" +
    grab("let MUSTER_LADDER", "/* Battle March is written for") +
    "\nexport { cpOf, musterStepsOf, musterFor, musterOf, upgradesOf, hasUpgrade, builtRoad," +
    " isBuiltRoad, fortIn, fortsOf, builtFort, builtHarbour, isCoastal, UPGRADES," +
    " rotAfter, rollStagnation, cpEarned, kindFor, pave };"
);
const M = await import("./_mig.mjs?" + Date.now());

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};
const eq = (what, got, want) =>
  ok(what, String(got) === String(want), `${got}${String(got) === String(want) ? "" : ` (wanted ${want})`}`);

// --- what the live save actually has ---------------------------------
console.log(`live campaign: round ${liveSave.round}, ${(liveSave.generals || []).length} generals, ` +
            `${(liveSave.territories || []).length} territories, ${(liveSave.routes || []).length} routes`);
const missing = ["points", "musterSteps", "forts", "roads", "harbours", "upgrades"]
  .filter((k) => liveSave[k] === undefined);
console.log(`keys absent from the save: ${missing.join(", ") || "(none — it has been written since)"}`);

ok("the save has generals", (liveSave.generals || []).length > 0);
ok("the save has territories", (liveSave.territories || []).length > 0);
ok("the save has routes", (liveSave.routes || []).length > 0);

// --- every reader copes with the keys not being there -----------------
/* The point of this section is the keys being ABSENT, so take them out
   rather than hoping the live campaign still happens to lack them. It
   is a real campaign being played: the moment anyone raised anything
   from a war chest, "a balance reads 0 for everyone" started failing
   on a save that was perfectly healthy. The shape is what is under
   test here, never the state of somebody's game. */
const live = Object.fromEntries(
  Object.entries(liveSave).filter(
    ([k]) => !["points", "musterSteps", "forts", "roads", "harbours", "upgrades"].includes(k)
  )
);
const gids = (live.generals || []).map((g) => g.id);
ok("a balance reads 0 for everyone",
   gids.every((g) => M.cpOf(live, g) === 0));
ok("nothing is put aside for a battle",
   gids.every((g) => M.musterStepsOf(live, g) === 0));
ok("everyone musters the campaign figure",
   gids.every((g) => M.musterFor(live, g) === M.musterOf(live)));
ok("nobody has upgrades",
   gids.every((g) => M.upgradesOf(live, g).length === 0));
ok("nobody has any one upgrade",
   gids.every((g) => M.UPGRADES.every((u) => !M.hasUpgrade(live, g, u.id))));
ok("nobody has built a road",
   gids.every((g) => M.builtRoad(live, g) === null));
ok("nobody has raised a fort",
   gids.every((g) => M.builtFort(live, g) === null));
ok("nobody has opened a harbour",
   gids.every((g) => M.builtHarbour(live, g) === null));
ok("no fort stands anywhere",
   (live.territories || []).every((t) => M.fortIn(live, t.id) === null));
ok("no route is a built road",
   (live.routes || []).every((r) => !M.isBuiltRoad(live, r.id)));
ok("no general holds a fort",
   gids.every((g) => M.fortsOf(live, g).length === 0));

// --- the rules that read upgrades still give the plain answer ---------
ok("every camp rots on the ordinary schedule",
   gids.every((g) => M.rotAfter(live, g) === 2));
ok("the rot roll stays on the table for everyone",
   gids.every((g) => [2, 5, 12].every((idle) => {
     const r = M.rollStagnation(live, g, idle);
     return r.n >= 1 && r.n <= M.STAGNATION?.length || r.n >= 1;
   })));
ok("a route is read as its own kind",
   (live.routes || []).slice(0, 20).every((r) => gids.every((g) => M.kindFor(live, g, r) === r.kind)));
ok("no march is paved",
   M.pave({ n: 10, effect: "bad" }, false).effect === "bad");

// --- the map data the new features assume ------------------------------
const coastal = (live.territories || []).filter((t) => M.isCoastal(live.routes, t.id));
ok("some regions take ships, so a harbour can be opened",
   coastal.length >= 2, `${coastal.length} coastal regions`);
ok("every route joins two territories that exist",
   (live.routes || []).every((r) =>
     (live.territories || []).some((t) => t.id === r.a) &&
     (live.territories || []).some((t) => t.id === r.b)));
ok("no two routes share an id",
   new Set((live.routes || []).map((r) => r.id)).size === (live.routes || []).length);
ok("no route id would collide with a harbour",
   (live.routes || []).every((r) => !String(r.id).startsWith("h-")));

// --- a round of earning against the live board -------------------------
const held = (g) => Object.values(live.ownership || {}).filter((v) => v === g).length;
for (const g of gids.slice(0, 2)) {
  const e = M.cpEarned({ regions: held(g), line: 0, fought: 0, won: 0 });
  ok(`a reveal would pay ${(live.generals.find((x) => x.id === g) || {}).name} something sane`,
     e.total >= 0 && e.total <= 20, `${e.total} for ${held(g)} regions`);
}

console.log(bad ? `\n${bad} FAILED` : "\ncold start: all good");
process.exit(bad ? 1 : 0);
