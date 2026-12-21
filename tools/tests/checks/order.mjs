/* The wiring behind taking a move back.

   qa-order drives the browser and proves the behaviour. This reads the
   source instead, and guards the few joins that would go wrong quietly
   rather than loudly — a draft that writes to the campaign, or a seal
   that no longer happens, would both still render a button that looks
   exactly right. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");
const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");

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

// ---- the draft is local, and only local -----------------------------
ok("there is a draft to hold an unsent order",
   /const \[orderDraft, setOrderDraft\] = useState\(null\)/.test(src));

/* The one thing that must never happen: a draft reaching the shared
   campaign. commit is the only way anything gets there, so the two
   drafting branches must not call it. */
const marchDraft = block("if (turn.running) {\n      setOrderDraft({", "sfx.seal();");
ok("a drafted march writes nothing to the campaign",
   marchDraft.length > 0 && !/commit\(/.test(marchDraft));

const holdDraft = block("const holdAndClaim = (generalId, tourney = false) => {",
                        "const sealHoldAndClaim");
ok("a drafted hold or claim writes nothing either",
   holdDraft.length > 0 && !/commit\(/.test(holdDraft));
ok("holding mid-round goes to the draft, not to the table",
   /if \(turn\.running\) \{[\s\S]*?setOrderDraft\(\{[\s\S]*?\}\);[\s\S]*?return;/.test(holdDraft));
ok("outside a round it still takes the ground at once",
   /sealHoldAndClaim\(generalId, tourney\);/.test(holdDraft));

// ---- confirming is the only way out ---------------------------------
const confirm = block("const confirmOrder = () => {", "const takeBackOrder");
ok("confirming a march gives the order, by the way through it chose",
   /giveOrder\(d\.gid, d\.to, d\.via \|\| null\)/.test(confirm));
ok("confirming a hold seals it", /sealHoldAndClaim\(d\.gid, !!d\.tourney\)/.test(confirm));
ok("confirming clears the draft first", /setOrderDraft\(null\);[\s\S]*giveOrder/.test(confirm));
ok("nothing is confirmed outside a running round",
   /if \(!d \|\| !turn\.running\) return;/.test(confirm));

ok("taking back clears the draft and the dialog with it",
   /const takeBackOrder = \(\) => \{[\s\S]*?setOrderDraft\(null\);[\s\S]*?setMarch\(null\);/.test(src));

// ---- a draft cannot outlive the round it was written in -------------
ok("a revealed or finished round drops the draft",
   /if \(!turn\.running \|\| turn\.reveal\) setOrderDraft\(null\);/.test(src));
ok("an order arriving by another route drops it too",
   /if \(orderDraft && orders\[orderDraft\.gid\]\) setOrderDraft\(null\);/.test(src));

// ---- the button, where he asked for it ------------------------------
/* One definition, two homes. Written twice they would drift, and the
   phone copy is the one nobody would notice drifting. */
const buttons = block("const orderButtons = orderDraft && turn.running ? (", "const footHint");
ok("the buttons are written once", buttons.length > 0);
ok("it only shows when there is something to confirm",
   /const orderButtons = orderDraft && turn\.running \? \(/.test(src));
ok("the take-back sits beside it", /aria-label="Take back the order"/.test(buttons));
ok("it says in words what it will send",
   /aria-label=\{`Confirm Order — \$\{orderDraft\.label\}`\}/.test(buttons));
ok("confirming and taking back are wired to the right handlers",
   /onClick=\{takeBackOrder\}/.test(buttons) && /onClick=\{confirmOrder\}/.test(buttons));

/* Anchored on the full-screen button, the last of the bar's own
   controls: whatever follows it is the right-hand end of the bar. */
const bar = block("{isFull ? \"", "</div>");
ok("they come after the last of the other bar buttons",
   /\{!phone && orderButtons\}/.test(bar), bar ? "" : "bar block not found");

/* The part that matters most, and the part that looks fine in a
   desktop screenshot while being unreachable on the device the
   campaign is actually played on: the round panel covers the bar at
   phone width, so there the buttons are pinned over the corner
   instead. Through a portal, or a transformed ancestor moves them. */
const pinned = block("{phone && orderButtons && createPortal(", "document.body");
ok("on a phone they are pinned over the corner instead", pinned.length > 0);
ok("pinned to the top right", /position: "fixed"/.test(pinned) &&
   /top: "calc\(env\(safe-area-inset-top/.test(pinned) &&
   /right: "calc\(env\(safe-area-inset-right/.test(pinned));
ok("above the panel that covers the bar", /zIndex: 95/.test(pinned));
ok("the bar copy and the pinned copy are never both shown",
   /\{!phone && orderButtons\}/.test(src) && /\{phone && orderButtons && createPortal/.test(src));

// ---- and the dialog no longer claims to be sending anything ---------
ok("the march dialog sets the order rather than giving it",
   /turn\.running \? "Set the order" : "March"/.test(src));
ok("nothing still offers to give the order",
   !/"Give the order"/.test(src));

// ---- every draft carries words for the bar to show ------------------
const labels = (src.match(/setOrderDraft\(\{[\s\S]*?\}\);/g) || []);
ok("every kind of draft is labelled", labels.length > 0 && labels.every((l) => /label:/.test(l)),
   `${labels.length} drafts`);

console.log(bad ? `\n${bad} FAILED` : "\nall good");
process.exit(bad ? 1 : 0);
