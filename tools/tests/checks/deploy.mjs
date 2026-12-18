/* Deployment maps, and the three that are not in the book.

   Every map the Generals Companion draws is drawn for two armies. The
   Old World's own multi-player rules are about armies sharing a side
   as allied contingents and say nothing about seating rivals, so three
   generals marching into one province had no map at all: the briefing
   drew a two-zone diagram and named the first two colours it found.
   These are the campaign's own, so they get checked rather than cited. */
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
fs.writeFileSync("./_dep.mjs",
  grabAll("const DEPLOYMENTS = {", "/* What the country puts on the table.") +
  grabAll("const inPoly = ", "const terrainFor = ") +
  "\nexport { DEPLOYMENTS, DEPLOY_GEOM, TBL, inPoly };\n");
const { DEPLOYMENTS, DEPLOY_GEOM, TBL, inPoly } = await import("./_dep.mjs");

let bad = 0;
const eq = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${ok ? "" : `  → ${JSON.stringify(got)} wanted ${JSON.stringify(want)}`}`);
};
const yes = (label, cond, extra = "") => { if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${label}${extra ? "  → " + extra : ""}`); };

/* The same choice the briefing makes, written out so it can be tested
   without a browser. */
const mapFor = (sides, road = false, biome = null) =>
  sides >= 5 ? "melee" : sides === 4 ? "four-quarters" : sides === 3 ? "three-roads"
  : road ? "meeting-engagement" : "pitched-battle";

// ---- every army gets a zone of its own ---------------------------------
for (const n of [2, 3, 4, 5, 6]) {
  const key = mapFor(n);
  const zones = DEPLOY_GEOM[key].zones;
  yes(`${n} armies get at least ${n} zones`, zones.length >= n, `${key} has ${zones.length}`);
}
eq("a duel still reads the country", mapFor(2, false, "forest"), "pitched-battle");
eq("a road still meets head on", mapFor(2, true), "meeting-engagement");
eq("three take the three roads", mapFor(3), "three-roads");
eq("four take a corner each", mapFor(4), "four-quarters");
eq("five and six get the melee", [mapFor(5), mapFor(6)], ["melee", "melee"]);

// ---- and every zone is on the table, and nobody shares one -------------
const area = (z) => {
  let a = 0;
  for (let i = 0; i < z.length; i++) {
    const [x1, y1] = z[i], [x2, y2] = z[(i + 1) % z.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
};
for (const [key, g] of Object.entries(DEPLOY_GEOM)) {
  const flat = g.zones.flat();
  yes(`${key}: every corner is on the table`,
      flat.every(([x, y]) => x >= -0.001 && x <= 1.001 && y >= -0.001 && y <= 1.001),
      JSON.stringify(flat.filter(([x, y]) => x < -0.001 || x > 1.001 || y < -0.001 || y > 1.001)));
  /* Sampled rather than solved: a point inside two zones at once is two
     armies deploying on the same ground. */
  let shared = 0;
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 40; j++) {
    const x = i / 60, y = j / 40;
    if (g.zones.filter((z) => inPoly(x, y, z)).length > 1) shared++;
  }
  yes(`${key}: no two armies deploy on the same ground`, shared === 0, `${shared} points`);
  yes(`${key}: every zone is big enough to hold an army`,
      g.zones.every((z) => area(z) * TBL.w * TBL.h >= 180),
      g.zones.map((z) => Math.round(area(z) * TBL.w * TBL.h) + " sq in").join(", "));
}

// ---- the campaign's own maps carry no page number ----------------------
for (const key of ["three-roads", "four-quarters", "melee"]) {
  yes(`${key} is named`, !!(DEPLOYMENTS[key] || {}).name, (DEPLOYMENTS[key] || {}).name);
  yes(`${key} cites no page, because there is none`, !(DEPLOYMENTS[key] || {}).page);
  yes(`${key} says what the ground looks like`, ((DEPLOYMENTS[key] || {}).note || "").length > 40);
}
for (const key of ["pitched-battle", "close-encounter", "opposed-flanks",
                   "meeting-engagement", "mountain-pass", "outflank"]) {
  yes(`${key} still cites the book`, !!DEPLOYMENTS[key].page, String(DEPLOYMENTS[key].page));
}
eq("every deployment named has a map drawn",
   Object.keys(DEPLOYMENTS).filter((k) => !DEPLOY_GEOM[k]), []);
eq("every map drawn has a deployment to name it",
   Object.keys(DEPLOY_GEOM).filter((k) => !DEPLOYMENTS[k]), []);

// ---- the three-way is as even as a rectangle allows --------------------
const mid = (z) => [z.reduce((n, p) => n + p[0], 0) / z.length * TBL.w,
                    z.reduce((n, p) => n + p[1], 0) / z.length * TBL.h];
const gaps = [];
const tz = DEPLOY_GEOM["three-roads"].zones.map(mid);
for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++)
  gaps.push(Math.hypot(tz[i][0] - tz[j][0], tz[i][1] - tz[j][1]));
yes("no general starts markedly closer to the fighting than another",
    Math.max(...gaps) - Math.min(...gaps) <= 6,
    gaps.map((g) => Math.round(g) + '"').join(" / "));

console.log(bad ? `\n${bad} FAILED` : "\ndeployment: all good");
process.exit(bad ? 1 : 0);
