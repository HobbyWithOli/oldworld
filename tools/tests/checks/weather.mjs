/* The table the book rolls once, before anything else.

   Disruptive Weather is the only one of the three Random Happenings
   tables that can be settled in advance, so the app rolls it and hands
   both players the answer instead of printing six results and leaving
   them to it. Two things have to hold: both screens must show the same
   weather for the same battle, and the same province must not be under
   the same sky all year. The seed was the province alone, so Praag was
   fought in freezing wind in the first round and in the twelfth. */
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
fs.writeFileSync("./_weather.mjs",
  grabAll("const hashOf = (s) => {", "\n/* The opening draft.") +
  grabAll("const HAPPENINGS = {", "const HAPPENING_OF_BIOME") +
  grabAll("/* A table the book rolls once", "const scenarioFor = ") +
  "\nexport { HAPPENINGS, rolledOnce, hashOf };\n");
const { HAPPENINGS, rolledOnce } = await import("./_weather.mjs");

let bad = 0;
const eq = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${ok ? "" : `  → ${JSON.stringify(got)} wanted ${JSON.stringify(want)}`}`);
};
const yes = (label, cond, extra = "") => { if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${label}${extra ? "  → " + extra : ""}`); };

const seed = (region, round) => `${region}:${round}`;
const roll = (region, round) => rolledOnce(HAPPENINGS.weather, seed(region, round));

// ---- only the table the book settles in advance is settled ------------
yes("the weather is rolled for the players", !!roll("t-praag", 1));
eq("the wilderness table is not, because nobody is standing in it yet",
   rolledOnce(HAPPENINGS.wilderness, "t-athel-loren:1"), null);
eq("nor is the chaos of war", rolledOnce(HAPPENINGS.chaos, "t-praag:1"), null);

// ---- both screens show the same sky ------------------------------------
eq("two readings of one battle agree",
   roll("t-praag", 4).name, roll("t-praag", 4).name);
yes("the roll is a real D6 result",
   [1, 2, 3, 4, 5, 6].includes(roll("t-praag", 4).n), String(roll("t-praag", 4).n));
eq("the name and the effect come from the table",
   HAPPENINGS.weather.rolls[roll("t-praag", 4).n - 1][0], roll("t-praag", 4).name);

// ---- and a province is not under one sky all year ----------------------
const year = [...new Set(Array.from({ length: 12 }, (_, i) => roll("t-praag", i + 1).name))];
yes("one province sees different weather across a campaign year",
    year.length >= 4, `${year.length} of 6: ${year.join(", ")}`);

/* Spread, over every province and every round of a year. A table of six
   rolled 200-odd times should not be leaving results unused. */
const ids = ["t-praag", "t-estalia", "t-athel-loren", "t-the-badlands", "t-westerland",
             "t-couronne-gisoreux", "t-marienburg", "t-norsca", "t-nordland", "t-kislev",
             "t-the-sarl-coast", "t-the-skaeling-fjords", "t-bretonnia-south",
             "t-averland-stirland", "t-bilbali-novareno", "t-crooked-moon-territory"];
const seen = {};
for (const id of ids) for (let r = 1; r <= 12; r++) { const n = roll(id, r).n; seen[n] = (seen[n] || 0) + 1; }
const counts = [1, 2, 3, 4, 5, 6].map((n) => seen[n] || 0);
yes("every result on the table comes up", counts.every((n) => n > 0), counts.join(" / "));
yes("and none of them runs away with it",
    Math.max(...counts) <= Math.min(...counts) * 2, counts.join(" / "));

console.log(bad ? `\n${bad} FAILED` : "\nthe weather: all good");
process.exit(bad ? 1 : 0);
