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
   fallback copy is the one nobody would notice drifting. */
const buttons = block("const orderBar = (roomy) => orderDraft && turn.running ? (", "const orderButtons = orderBar(false);");
ok("the buttons are written once", buttons.length > 0);
ok("it only shows when there is something to confirm",
   /const orderBar = \(roomy\) => orderDraft && turn\.running \? \(/.test(src));
ok("the take-back sits beside it", /aria-label="Take back the order"/.test(buttons));
ok("it says in words what it will send",
   /aria-label=\{`Confirm Order — \$\{orderDraft\.label\}`\}/.test(buttons));
ok("confirming and taking back are wired to the right handlers",
   /onClick=\{takeBackOrder\}/.test(buttons) && /onClick=\{confirmOrder\}/.test(buttons));
ok("the take-back says what it does where there is room for the words",
   /roomy \? <span> take it back<\/span>/.test(buttons));

/* Home: the round panel, under its own header, because that is where
   the order was chosen. Not the top bar — at a middling width the bar
   wrapped and dropped the button to the left, and at phone width the
   panel covers the bar entirely. */
ok("the buttons no longer sit in the top bar", !/\{!phone && orderButtons\}/.test(src),
   "the bar wraps, and on a phone it is behind the panel");
const inPanel = block("{orderInPanel && orderDraft && turn.running && (", "{showCampaign && draft && (");
ok("they sit in the round panel instead", inPanel.length > 0);
ok("...with the words, the panel being wide enough", /\{orderBar\(true\)\}/.test(inPanel));
ok("...directly under the panel's header, before everything else",
   src.indexOf("{orderInPanel && orderDraft") < src.indexOf("{showCampaign && draft &&"));
ok("...picked out from the rest of the panel", /backgroundColor: INK\.panelHi/.test(inPanel));

/* The panel is not always there to hold them: folded shut, or while
   the map is being edited, there is nowhere in it to put them, and
   they go back to the corner. Through a portal, or a transformed
   ancestor moves them. */
ok("the panel is only a home when it is open and on screen",
   /const orderInPanel = !editing && !routing && showCampaign;/.test(src));
const pinned = block("{!orderInPanel && orderButtons && createPortal(", "document.body");
ok("otherwise they are pinned over the corner", pinned.length > 0);
ok("pinned to the top right", /position: "fixed"/.test(pinned) &&
   /top: "calc\(env\(safe-area-inset-top/.test(pinned) &&
   /right: "calc\(env\(safe-area-inset-right/.test(pinned));
ok("above the panel, folded or not", /zIndex: 95/.test(pinned));
ok("the two homes are never both shown",
   /\{orderInPanel && orderDraft && turn\.running && \(/.test(src) &&
   /\{!orderInPanel && orderButtons && createPortal/.test(src));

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
