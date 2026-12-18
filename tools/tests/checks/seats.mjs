/* A released seat should stay open as a phone goes round the table:
   taking it hands the release on rather than spending it. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const start = src.indexOf("const nextReleased = (list, from, to) => {");
const end = src.indexOf("};", start) + 2;
if (start < 0) { console.log("FAIL  nextReleased not found"); process.exit(1); }
fs.writeFileSync("./_s.mjs",
  src.slice(start, end) + "\nexport { nextReleased };");
const { nextReleased } = await import("./_s.mjs?" + Date.now());

let bad = 0;
const eq = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${what}  → ${JSON.stringify(got)}${ok ? "" : "  want " + JSON.stringify(want)}`);
};

// the seat follows whoever takes it
eq("jonny's seat passes to josh", nextReleased(["jonny"], "jonny", "josh"), ["josh"]);
eq("and on to nick",              nextReleased(["josh"], "josh", "nick"),   ["nick"]);
eq("and back to jonny",           nextReleased(["nick"], "nick", "jonny"),  ["jonny"]);

// it does not multiply, however many hops
let r = ["jonny"];
for (const [f, t] of [["jonny","josh"],["josh","nick"],["nick","phil"],["phil","oli"]]) r = nextReleased(r, f, t);
eq("five hops leave one open seat", r, ["oli"]);

// other devices' open seats are untouched
eq("another device's seat survives", nextReleased(["alex", "jonny"], "jonny", "josh"), ["alex", "josh"]);

// letting go of a seat drops it
eq("deselecting drops the seat", nextReleased(["jonny"], "jonny", null), []);

// picking the same general again is a no-op, not a duplicate
eq("re-picking yourself keeps one entry", nextReleased(["josh"], "josh", "josh"), ["josh"]);

// a seat already open for the target is not duplicated
eq("no duplicate when target already open", nextReleased(["jonny", "josh"], "jonny", "josh"), ["josh"]);

// nothing open, nothing happens
eq("from an empty list the taken seat opens", nextReleased([], "jonny", "josh"), ["josh"]);
eq("undefined list is safe", nextReleased(undefined, "jonny", null), []);

console.log(bad ? `\n${bad} FAILED` : "\nseats: all good");
process.exit(bad ? 1 : 0);
