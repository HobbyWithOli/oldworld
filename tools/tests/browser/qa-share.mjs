/* Two players, one battle, two phones.

   The sheet a battle is scored on lives in the shared campaign, so
   every device holding it open is writing to the same document. Two
   things had to be true and neither was:

     - a player scores his own army and not anybody else's, because
       every panel on screen used to be a panel anyone could tap; and
     - two taps at the same moment both survive, because the write
       that was a millisecond slower used to be thrown away and the
       player who made it was told "synced".

   This drives two real browsers against one campaign to check both. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qashare";
const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};
const write = async (c) => {
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify({ ...c, updatedAt: Date.now() })),
  });
};

const fails = [];
const ok = (what, cond, detail) => {
  if (cond) console.log("ok    " + what + (detail ? `  → ${detail}` : ""));
  else { fails.push(what + (detail ? ` — ${detail}` : "")); console.log("FAIL  " + what + (detail ? `  → ${detail}` : "")); }
};

const base = await read();
/* Three armies, two phones. The third is nobody's device — it is
   there so a regiment killed by one player is visible on a sheet
   belonging to neither, which is the only way to see whether somebody
   else's claim can be tapped back up. */
const gens = base.generals.map((g) => g.id).slice(0, 3);
const names = gens.map((id) => (base.generals.find((g) => g.id === id) || {}).name);
const factions = gens.map((id) => (base.generals.find((g) => g.id === id) || {}).faction);
const region = base.territories.find((t) => t.name === "Crooked Moon Territory") || base.territories[6];

/* Both armies in one province, the round revealed, nothing scored. */
await write({
  ...base, round: 2, live: {},
  armies: Object.fromEntries(gens.map((g) => [g, region.id])),
  turn: { running: true, index: -1, reveal: { at: Date.now(), moves: [] },
          battles: [{ region: region.id, generals: gens,
            motive: { key: "border-dispute", generals: gens, road: null, owner: gens[0],
                      capitalOf: null, cornered: [], disputed: true, claimant: null,
                      attackers: gens.slice(1), defenders: [gens[0]], siege: false } }],
          claims: {}, orders: {} },
});

const browser = await chromium.launch();
const errs = [];

/* One page per player, each signed in as their own general. */
/* Two phones, so two separate contexts — a shared one would share the
   stored choice of general and both pages would be the same player.
   The picker is laid out by width: wide screens list factions, narrow
   ones list names, and a phone gets the narrow one. */
const open = async (name) => {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 1200 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(m.text()); });
  await p.goto(`${process.env.BASE || "http://localhost:8903"}/#${CODE}`, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(3200);
  const pick = p.locator("button").filter({ hasText: new RegExp(`^${name}$`) }).first();
  if (await pick.count()) { await pick.click({ force: true }); await p.waitForTimeout(1800); }
  return p;
};
const press = async (p, re) => {
  const n = p.locator("button, [role=tab]").filter({ hasText: re }).first();
  if (!(await n.count())) return false;
  await n.click({ force: true }); await p.waitForTimeout(900); return true;
};
const toTable = async (p) => {
  await press(p, /^Close$/);
  await p.locator("button").filter({ hasText: region.name })
                         .filter({ hasText: /a battle awaits|your battle/ }).first()
                         .click({ force: true });
  await p.waitForTimeout(1200);
  await press(p, /^Open at the table$/);
  await press(p, /^The game$/);
  await p.waitForTimeout(1200);
};

const [a, b2] = [await open(names[0]), await open(names[1])];
await toTable(a);
await toTable(b2);

/* ---- each player scores his own army ------------------------------ */
const bodyOf = async (p) => (await p.locator("body").innerText()).replace(/\s+/g, " ");
const aBody = await bodyOf(a);

ok("the scoreboard still names both armies",
  names.every((n) => aBody.includes(n)), names.join(" / "));

/* The brief shows both army lists for looking up stats at the table,
   so a unit's NAME appearing proves nothing. What matters is whose
   regiments are offered as things to destroy — the kill buttons, each
   of which carries an aria-label of "<unit>, N points". */
const unitsOf = (gid) => ((base.rosters[gid] || {}).units || [])
  .map((u) => (u.title || u.name || "").trim()).filter(Boolean);
const targetsOn = async (p) => {
  const labels = await p.locator("button[aria-label$='points']").evaluateAll(
    (els) => els.map((e) => e.getAttribute("aria-label").replace(/,\s*\d+\s*points$/, "").trim()));
  return labels;
};

/* Who the host is comes from the campaign, not from the page. Reading
   it off the "entering this as host" label would be circular: that
   label appears on any foreign panel, so a broken filter would print
   it and the check would excuse itself. */
const hostId = base.hostId;
ok("the campaign names a host, and one of these two is not it",
  hostId === gens[0] && gens[1] !== hostId, `host is ${hostId}`);

for (const [p, who, mine, foe] of [[a, names[0], gens[0], gens[1]], [b2, names[1], gens[1], gens[0]]]) {
  const targets = await targetsOn(p);
  const ownOffered = targets.filter((t) => unitsOf(mine).includes(t));
  const foeOffered = targets.filter((t) => unitsOf(foe).includes(t));

  ok(`${who} is offered the enemy to destroy`, foeOffered.length >= 1, `${foeOffered.length} targets`);
  /* Nobody passes a phone around, so nobody's screen starts on
     somebody else's sheet — the host's included. */
  ok(`${who} is not handed the other player's sheet`,
    ownOffered.length === 0,
    ownOffered.length ? `his own ${ownOffered.join(", ")} offered as targets` : "");
  ok(`${who} ${mine === hostId ? "runs the campaign, so he has a switch" : "has no switch, having one army"}`,
    (await p.locator("select").filter({ hasText: names[1] }).count() > 0) === (mine === hostId));
}

/* The host switches to the other player, and the sheet says so. One
   at a time: a phone has room for one, and the point is to be that
   player for a moment, not to see everybody at once. */
const switcher = a.locator("select").filter({ hasText: names[1] }).first();
await switcher.selectOption(gens[1]);
await a.waitForTimeout(1200);
const switched = await targetsOn(a);
ok("the host, switched over, is offered what that player can claim",
  switched.some((t) => unitsOf(gens[0]).includes(t)), switched.slice(0, 3).join(", "));
ok("...and not what he could claim himself",
  !switched.some((t) => unitsOf(gens[1]).includes(t)));
ok("...and the sheet is marked as not his own",
  (await bodyOf(a)).includes("as host"));
await switcher.selectOption(gens[0]);
await a.waitForTimeout(1000);

/* ---- two taps at the same moment ---------------------------------- */
/* Each page destroys a named regiment of its own choosing, so the two
   clicks are always two different buttons. Clicking "the first one on
   the page" would be the same button on both pages whenever both
   panels are on screen, and a test that cannot tell one tap from two
   is no use for a test about losing one. */
const killNamed = async (p, unitName) => {
  const btn = p.locator(`button[aria-label^="${unitName.replace(/"/g, '\\"')}, "]`).first();
  await btn.click({ force: true });
};

const before = await read();
const countEvents = (c) => Object.values((c.live || {}))
  .reduce((n, lv) => n + ((lv.events || []).length), 0);
const n0 = countEvents(before);

/* Fired together, deliberately: this is the collision the guard used
   to resolve by throwing one of them away. */
const aTarget = (await targetsOn(a)).find((t) => unitsOf(gens[1]).includes(t));
const bTarget = (await targetsOn(b2)).find((t) => unitsOf(gens[0]).includes(t));
ok("each player has a regiment of the other's to aim at",
  !!aTarget && !!bTarget && aTarget !== bTarget, `${aTarget} / ${bTarget}`);
await Promise.all([killNamed(a, aTarget), killNamed(b2, bTarget)]);
await a.waitForTimeout(4000);

const after = await read();
const n1 = countEvents(after);
ok("both taps survived the collision", n1 === n0 + 2, `${n0} → ${n1} events`);

const byGen = {};
for (const lv of Object.values(after.live || {}))
  for (const e of (lv.events || [])) byGen[e.gid] = (byGen[e.gid] || 0) + 1;
/* Only the two who tapped; the third army is on nobody's phone here
   and should have claimed nothing. */
ok("each player's claim is filed under his own name",
  byGen[gens[0]] === 1 && byGen[gens[1]] === 1 && !byGen[gens[2]],
  JSON.stringify(byGen));

/* ---- the stale write, deterministically ----------------------------
   The collision above is a race, and a race only catches a fault when
   the timing falls the wrong way. The fault itself is not about
   timing: it is a write built on a copy that has since changed, which
   the old rule let through whenever the writer's own clock read
   later. That is worth pinning down exactly rather than hoping the
   two phones land a millisecond apart.

   Write as another player would, then try to save something built on
   what was there BEFORE that — but stamped later, which is what a
   second player's clock does. It has to stand down. */
const stale = await a.evaluate(async ({ dbUrl, code }) => {
  const KEY = "oldworld-campaign-v3";
  const url = `${dbUrl}/${code}/oldworld-campaign-v3.json`;
  const raw = await (await fetch(url)).json();
  const now = typeof raw === "string" ? JSON.parse(raw) : raw;
  const base = now.updatedAt || 0;

  // another player saves; the stored copy is no longer the one we read
  const theirs = { ...now, updatedAt: base + 1000, QA_MARK: "theirs" };
  await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" },
                     body: JSON.stringify(JSON.stringify(theirs)) });

  // ours: built on the older copy, but stamped later, as a second clock would
  const mine = { ...now, updatedAt: base + 5000, QA_MARK: "mine" };
  let threw = null;
  try {
    await window.storage.set(KEY, JSON.stringify(mine), true, base);
  } catch (e) { threw = e && e.overtaken ? "overtaken" : String(e && e.message); }

  const after = await (await fetch(url)).json();
  const landed = JSON.parse(typeof after === "string" ? after : JSON.stringify(after));
  return { threw, mark: landed.QA_MARK };
}, { dbUrl: DB, code: CODE });

ok("a write built on a copy that has moved stands down",
  stale.threw === "overtaken", `threw ${stale.threw}`);
ok("...and the other player's save is the one still there",
  stale.mark === "theirs", `stored mark is "${stale.mark}"`);

/* ---- a claim is yours to take back, and nobody else's --------------
   Tapping a regiment again puts it back up. That has to stop at your
   own entries: a regiment struck through on your screen because the
   man opposite killed it is his to correct, and a stray tap must not
   quietly hand him his points back. */
await a.waitForTimeout(1500);
const aKilled = aTarget;                    // Oli claimed this one, above
const btnFor = (p, name) => p.locator(`button[aria-label^="${name.replace(/"/g, '\\"')}, "]`).first();

/* Seen from the third army's sheet, that regiment is down — and down
   by somebody else's hand, so it is not theirs to stand back up. The
   host switch is how a single browser gets to look at it. */
await switcher.selectOption(gens[2]);
await a.waitForTimeout(1300);
const onThird = btnFor(a, aKilled);
ok("a regiment somebody else claimed shows as down on the third army's sheet",
  (await onThird.evaluate((n) => getComputedStyle(n).textDecorationLine)) === "line-through");
ok("...and that army cannot tap it back up", await onThird.isDisabled());

await switcher.selectOption(gens[0]);
await a.waitForTimeout(1300);
const mineOnOli = btnFor(a, aKilled);
ok("your own claim is still tappable, to take it back",
  !(await mineOnOli.isDisabled()));
const n2 = countEvents(await read());
await mineOnOli.click({ force: true });
await a.waitForTimeout(2500);
ok("tapping your own claim again takes it back",
  countEvents(await read()) === n2 - 1, `${n2} → ${countEvents(await read())}`);

ok("no page errors", errs.length === 0, errs.slice(0, 2).join(" | "));

await browser.close();

if (fails.length) { console.log(`\n${fails.length} FAILED`); process.exit(1); }
console.log("\ntwo phones, one battle: all good");
