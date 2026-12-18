import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const MOTIVES = {");
const b = Math.min(...['/* The rules of the campaign','/* The deployment map, drawn to scale'].map(m=>src.indexOf(m,a)).filter(i=>i>0));
const mod = src.slice(a, b) + "\nexport { MOTIVES, motiveKeyFor, motiveWhy };";
fs.writeFileSync("./_m.mjs", mod);
const { MOTIVES, motiveKeyFor, motiveWhy } = await import("./_m.mjs");

const NAMES = { oli: "Oli", nick: "Nick", josh: "Josh", phil: "Phil" };
const nameOf = (id) => NAMES[id] || null;
const placeOf = (id) => ({ "t-westerland": "Westerland", "t-black-fire-pass": "Black Fire Pass", "t-estalia": "Estalia" })[id] || id;

const base = (o) => ({
  region: null, generals: [], road: false, pass: false, owner: null, capitalOf: null,
  cornered: [], disputed: false, claimant: null, attackers: [], defenders: [], ...o,
});

const cases = [
  ["capital beats everything", base({
    region: "t-westerland", generals: ["oli", "nick"], owner: "nick", capitalOf: "nick",
    cornered: ["oli"], pass: false, attackers: ["oli"], defenders: ["nick"],
  }), "property-damage"],
  ["stranded attacker in a pass now reads as the pass", base({
    region: "t-black-fire-pass", generals: ["nick", "josh"], pass: true, owner: "josh",
    cornered: ["nick"], attackers: ["nick"], defenders: ["josh"],
  }), "access-rights"],
  ["pass, everyone supplied", base({
    region: "t-black-fire-pass", generals: ["oli", "josh"], pass: true, owner: "josh",
    attackers: ["oli"], defenders: ["josh"],
  }), "access-rights"],
  ["road clash", base({ generals: ["oli", "phil"], road: true, attackers: ["oli", "phil"] }), "access-rights"],
  ["invasion of owned ground", base({
    region: "t-estalia", generals: ["oli", "phil"], owner: "phil",
    attackers: ["oli"], defenders: ["phil"],
  }), "conquer-new-lands"],
  ["owner absent", base({
    region: "t-estalia", generals: ["oli", "josh"], owner: "phil", attackers: ["oli", "josh"],
  }), "conquer-new-lands"],
  ["broken claim on empty ground", base({
    region: "t-estalia", generals: ["oli", "josh"], disputed: true, claimant: "oli",
    attackers: ["josh"], defenders: ["oli"],
  }), "border-dispute"],
  ["empty ground, no claim", base({
    region: "t-estalia", generals: ["oli", "josh"], attackers: ["oli", "josh"],
  }), "lost-riches"],
  ["both cut off on empty ground", base({
    region: "t-estalia", generals: ["oli", "nick"], cornered: ["oli", "nick"], attackers: ["oli", "nick"],
  }), "nowhere-to-run"],
  ["cut off, but invading owned ground", base({
    region: "t-estalia", generals: ["nick", "phil"], owner: "phil", cornered: ["nick"],
    attackers: ["nick"], defenders: ["phil"],
  }), "conquer-new-lands"],
  ["cut off, and the claim was challenged", base({
    region: "t-estalia", generals: ["oli", "nick"], cornered: ["nick"], disputed: true, claimant: "nick",
    attackers: ["oli"], defenders: ["nick"],
  }), "nowhere-to-run"],
];

let bad = 0;
for (const [label, facts, want] of cases) {
  const key = motiveKeyFor(facts);
  const m = { ...facts, key };
  const why = motiveWhy(m, nameOf, placeOf);
  const ok = key === want;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}`);
  console.log(`      ${MOTIVES[key].name} — ${why}`);
}
console.log(bad ? `\n${bad} FAILED` : "\nall pass");
process.exit(bad ? 1 : 0);
