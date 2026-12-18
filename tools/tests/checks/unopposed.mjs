/* Who the matchups screen announces as having marched in unopposed.

   The bug this guards: the screen worked out "unopposed" from the
   battles still pending, so once a battle was fought it dropped off
   that list and the side that LOST it was announced as having marched
   in unopposed and taken the territory it had just been thrown out of.
   Contested-ness has to come from the reveal, which does not change
   when a battle is settled. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const endedIn = (m) => (m.held ? m.from : m.to);");
const b = src.indexOf("const unopposed = moves.filter(", a);
const c = src.indexOf(");", b) + 2;
if (a < 0 || b < 0) { console.log("FAIL  unopposed logic not found"); process.exit(1); }

const body = src.slice(a, c);
fs.writeFileSync("./_u.mjs",
  "export const unopposedOf = (moves, battles) => {\n" +
  "  const fighting = new Set(battles.flatMap((x) => x.generals || []));\n" +
  body + "\n  return unopposed.map((m) => m.generalId);\n};");
const { unopposedOf } = await import("./_u.mjs?" + Date.now());

let bad = 0;
const eq = (what, got, want) => {
  const ok = JSON.stringify(got.slice().sort()) === JSON.stringify(want.slice().sort());
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${what}  → ${JSON.stringify(got)}${ok ? "" : "  want " + JSON.stringify(want)}`);
};

// The real case: Oli marched into Athel Loren, Phil was sitting there,
// Oli lost and fell back. The battle is gone from the pending list.
const athel = [
  { generalId: "oli", from: "t-couronne", to: "t-athel-loren" },
  { generalId: "phil", held: true, from: "t-athel-loren" },
];
eq("loser is not announced as unopposed", unopposedOf(athel, []), []);
eq("nor is he while the battle is pending",
   unopposedOf(athel, [{ generals: ["oli", "phil"] }]), []);

// Marching into empty ground really is unopposed.
eq("empty ground is a genuine unopposed march",
   unopposedOf([{ generalId: "oli", from: "t-couronne", to: "t-lyonesse" }], []), ["oli"]);

// Two armies racing for the same empty region contest it.
eq("two into one empty region contest it", unopposedOf([
  { generalId: "josh", from: "t-a", to: "t-praag" },
  { generalId: "jonny", from: "t-b", to: "t-praag" },
], []), []);

// Staying put is never a march.
eq("holding is not a march", unopposedOf([
  { generalId: "phil", held: true, from: "t-athel-loren" },
], []), []);

// Several unopposed marches at once all count.
eq("separate destinations are all unopposed", unopposedOf([
  { generalId: "oli", from: "t-a", to: "t-lyonesse" },
  { generalId: "nick", from: "t-b", to: "t-estalia" },
], []), ["oli", "nick"]);

// A general with no destination is not marching anywhere.
eq("no destination, no march", unopposedOf([
  { generalId: "oli", from: "t-a", to: null },
], []), []);

// Three in one place: none of them walked in unopposed.
eq("three in one region", unopposedOf([
  { generalId: "a", from: "t-x", to: "t-praag" },
  { generalId: "b", from: "t-y", to: "t-praag" },
  { generalId: "c", held: true, from: "t-praag" },
], []), []);

console.log(bad ? `\n${bad} FAILED` : "\nunopposed: all good");
process.exit(bad ? 1 : 0);
