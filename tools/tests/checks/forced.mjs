/* The Forced March table and what a two-leg march costs.

   A forced march buys a second region in one round. Everything on the
   table is bad; the roll decides only how dearly. It is rolled on top
   of the ordinary march, and the ordinary march pays for both legs. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const ROAD_MODIFIER =");
const b = src.indexOf("/* An army is fed down a line");
fs.writeFileSync("./_fm.mjs",
  src.slice(a, b) + "\nexport { FORCED_MARCH, rollForced, ROAD_MODIFIER };");
const M = await import("./_fm.mjs?" + Date.now());

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};

// --- the table itself ----------------------------------------------
const T = M.FORCED_MARCH;
ok("the table has entries", T.length > 0, `${T.length}`);
const nums = T.map((e) => e.n);
ok("numbered from 1 with no gaps",
   nums.every((n, i) => n === i + 1), `1–${nums[nums.length - 1]}`);
ok("every entry has a title and an effect",
   T.every((e) => e.title && e.effect));
ok("no two entries share a title",
   new Set(T.map((e) => e.title)).size === T.length);

// Nothing here may be a kindness. A result that grants, adds or
// improves something would turn a gamble into a free move.
const GOOD = /\b(\+\d|re-?roll one|you may re-?roll|gains?|ignores?|cannot misfire|improve)/i;
const kind = T.filter((e) => GOOD.test(e.effect));
ok("nothing on the table is a benefit", kind.length === 0,
   kind.map((e) => e.title).join(", ") || "all negative");
ok("nothing says 'no effect'",
   !T.some((e) => /no effect/i.test(e.effect)));

// --- the roll --------------------------------------------------------
const seen = new Set();
for (let i = 0; i < 4000; i++) {
  const r = M.rollForced();
  if (r.n < 1 || r.n > T.length) { bad++; console.log("FAIL  roll out of range", r.n); break; }
  if (T[r.n - 1].title !== r.title) { bad++; console.log("FAIL  roll points at the wrong row"); break; }
  seen.add(r.n);
}
ok("every row can come up", seen.size === T.length, `${seen.size} of ${T.length}`);

// --- what the going costs -------------------------------------------
const going = (kinds) => kinds.reduce((sum, k) => sum + (M.ROAD_MODIFIER[k] ?? 0), 0);
ok("two roads cost nothing extra", going(["land", "land"]) === 0, `${going(["land","land"])}`);
ok("a road then a pass is the pass", going(["land", "mountain"]) === -10, `${going(["land","mountain"])}`);
ok("two passes cost double", going(["mountain", "mountain"]) === -20, `${going(["mountain","mountain"])}`);
ok("two sea crossings cost double", going(["sea", "sea"]) === -10, `${going(["sea","sea"])}`);
ok("a forced march is never cheaper than one leg of it",
   going(["mountain", "sea"]) <= Math.min(M.ROAD_MODIFIER.mountain, M.ROAD_MODIFIER.sea),
   `${going(["mountain","sea"])}`);

console.log(bad ? `\n${bad} FAILED` : "\nforced march: all good");
process.exit(bad ? 1 : 0);
