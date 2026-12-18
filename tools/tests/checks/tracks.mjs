import { readFileSync } from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
/* The four tracks and who they are about. */
const a = src.indexOf("const TRACK_ROLE = {");
const b = src.indexOf("const rollOf = (c, gid) => {", a);
const pre = `const isGreenskin=(g)=>/(orc|goblin|greenskin)/i.test((g||{}).faction||"");
const isChaos=(g)=>/chaos|khorne|slaanesh|nurgle|tzeentch|undivided/i.test((g||{}).faction||"");
const isHighElf=(g)=>/high elf|high elves/i.test((g||{}).faction||"");
const isBretonnian=(g)=>/bretonn/i.test((g||{}).faction||"");
const rosterOf=(c,gid)=>((c||{}).rosters||{})[gid]||{units:[]};
`;
const M = await import("data:text/javascript," + encodeURIComponent(
  pre + src.slice(a, b) + "\nexport { roleFor, charactersOf, callOf, titleOf, boundName };"));
const { roleFor, charactersOf, callOf, titleOf, boundName } = M;
const bad = [];

// 1 · each faction finds its own track, and the others find none
const G = { bret:{faction:"Bretonnia"}, orc:{faction:"Orcs & Goblins"}, he:{faction:"High Elves"},
            kh:{faction:"Chaos (Khorne)"}, we:{faction:"Wood Elves"} };
if (roleFor(G.bret).key !== "knight")   bad.push("Bretonnia is not the knights");
if (roleFor(G.orc).key !== "warboss")   bad.push("Greenskins are not the Warboss");
if (roleFor(G.he).key !== "prince")     bad.push("High Elves are not the prince");
if (roleFor(G.kh).key !== "champion")   bad.push("Khorne is not the champion");
if (roleFor(G.we) !== null)             bad.push("Wood Elves should have no track");
if (roleFor(G.bret).one !== false)      bad.push("there are three knights, not one");
if (roleFor(G.orc).one !== true)        bad.push("there is one Warboss");

// 2 · only characters can be bound, and a nameless row is not one
const c = { rosters: { oli: { units: [
  { id:"u1", name:"Duke", cat:"character", title:"Sir Gilles the Bold" },
  { id:"u2", name:"Paladin", cat:"character" },
  { id:"u3", name:"Men-at-Arms", cat:"core" },
  { id:"u4", name:"", cat:"character" },
] } } };
const chars = charactersOf(c, "oli").map((u) => u.id);
if (chars.join() !== "u1,u2") bad.push(`characters: ${chars.join() || "(none)"}`);
if (charactersOf(c, "nobody").length) bad.push("a general with no roster has no characters");

// 3 · a character is called what they are called, else what they are
if (callOf(c.rosters.oli.units[0]) !== "Sir Gilles the Bold") bad.push("a named character keeps their name");
if (callOf(c.rosters.oli.units[1]) !== "Paladin") bad.push("an unnamed one falls back to the unit");
if (titleOf(c.rosters.oli.units[1]) !== "") bad.push("no title means no title");
if (titleOf({ title: "   " }) !== "") bad.push("whitespace is not a name");

// 4 · the track shows the bound character, and its own name otherwise
if (boundName(c, "oli", "u1", "Huebald of Thornmere") !== "Sir Gilles the Bold")
  bad.push("a bound track shows the character");
if (boundName(c, "oli", "u2", "Huebald of Thornmere") !== "Paladin")
  bad.push("bound to an unnamed character, the unit's name shows");
if (boundName(c, "oli", null, "Huebald of Thornmere") !== "Huebald of Thornmere")
  bad.push("an unbound track keeps its own name");
if (boundName(c, "oli", "u3", "Huebald of Thornmere") !== "Huebald of Thornmere")
  bad.push("bound to something that is not a character, the track's name stands");
if (boundName(c, "oli", "gone", "Huebald of Thornmere") !== "Huebald of Thornmere")
  bad.push("a character since dropped from the roster leaves the name behind");

console.log(bad.length ? "FAIL\n  " + bad.join("\n  ") : "OK — 18 cases");
