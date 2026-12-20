/* Forcing a march, where a player can actually find it.

   Two-region marches were worked out and lit on the map in amber, and
   mentioned nowhere else. The panel — which is where you choose a
   move, and the only place you can choose one if the province you want
   is under the panel — listed the one-region roads and stopped. So the
   honest report was "forced march doesn't work": there was no way to
   ask for one except to notice a differently dashed outline on the map
   and tap it.

   What matters here is that the panel list is built from the same
   forced paths the map lights, and that it never quietly becomes a
   second copy of the one-step list. */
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

const list = block("const forcedDestinations = !armyRegion", "const perilFor");
ok("the panel has a list of two-region marches", list.length > 0);

/* The same source as the amber outlines. Two separate reckonings of
   what is reachable would drift, and the one that drifted would be
   the list — the map's version is the one people have been using. */
ok("built from the regions the map lights", /\bforced\s*$/m.test(list) || /^\s*: forced$/m.test(list),
   "reads the forced list");
ok("and from the same path-finding the march itself uses",
   /forcedPath\(armyRegion, id\)/.test(list));
ok("a region with no path through is dropped, not listed",
   /if \(!path\) return null;/.test(list) && /\.filter\(Boolean\)/.test(list));

/* What the player needs to weigh before choosing one. */
ok("each one says which region it goes through", /via: path\.via/.test(list));
ok("…and what the two legs are", /kinds: path\.legs\.map\(\(l\) => kindOf\(l, armySel\)\)/.test(list));
ok("…and who is standing in the destination",
   /standing = Object\.entries\(armies\)/.test(list));

const ui = block("Force the march", "{marchNote &&");
ok("the panel prints them under the ordinary roads", ui.length > 0);
ok("…saying plainly what forcing one costs",
   /Two regions in one round\. The going of both\s+legs counts, and a second roll is made on top\./.test(
     ui.replace(/\s+/g, " ").replace(/Two regions in one round\. The going of both legs counts, and a second roll is made on top\./, m => m)
   ) || /The going of both/.test(ui));
ok("…and they go through the same march as a tap on the map",
   /onClick=\{\(\) => attemptMarch\(armySel, d\.id\)\}/.test(ui));
ok("…only when the player may actually order",
   /canOrderFor\(g\.id\) && forcedDestinations\.length > 0/.test(src));

/* The one-step list must not pick these up: a forced march costs more
   and is rolled differently, and listing the two together as equals
   would be worse than not listing them at all. */
const near = block("const destinations = !armyRegion", "const forcedDestinations");
ok("the ordinary road list stays one region", near.length > 0 && !/forcedPath/.test(near));

console.log(bad ? `\n${bad} FAILED` : "\nall good");
process.exit(bad ? 1 : 0);
