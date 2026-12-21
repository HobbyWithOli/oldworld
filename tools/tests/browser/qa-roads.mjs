/* Meeting on the road.

   A forced march is on two roads, and any other army on either of them
   meets it there, whichever way round that army is going. Where it is
   caught decides where it is left standing: on the second leg it keeps
   the first and stands in the region it had reached; on the first it
   never left.

   The cases are set by writing the orders straight into the campaign
   and pressing reveal, because what is under test is the resolution and
   not the panel that writes the order — qa-flow drives the panel.

   Geography, all of it read off the campaign rather than assumed:
     Lyonesse — Bilbali & Novareno — Estalia
     Lyonesse — Bilbali & Novareno — Bretonnia (South)
   so a march from Lyonesse through Bilbali has two roads, and either
   of them can be shared with somebody. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaroads";
const PORT = process.env.QA_PORT || "8903";
const U = `${DB}/${CODE}/oldworld-campaign-v3.json`;

const read = async () => {
  const r = await (await fetch(`${U}?x=${Math.random()}`)).json();
  return typeof r === "string" ? JSON.parse(r) : r;
};
const base = await read();
const G = base.generals.map((g) => g.id);
const [OLI, NICK, JONNY] = G;
const idOf = (name) => {
  const t = base.territories.find((x) => x.name === name);
  if (!t) throw new Error(`no territory called ${name}`);
  return t.id;
};
const LY = idOf("Lyonesse"), BIL = idOf("Bilbali & Novareno");
const EST = idOf("Estalia"), BRS = idOf("Bretonnia (South)");
const nameOf = (id) => (base.territories.find((x) => x.id === id) || {}).name || id;
const who = (id) => (base.generals.find((g) => g.id === id) || {}).name || id;

/* The geography this file leans on, checked rather than assumed. */
const joined = (a, b) => (base.routes || []).some((r) =>
  (r.a === a && r.b === b) || (r.a === b && r.b === a));

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};

ok("Lyonesse and Bilbali are joined", joined(LY, BIL));
ok("Bilbali reaches Estalia", joined(BIL, EST));
ok("Bilbali reaches Bretonnia (South)", joined(BIL, BRS));
ok("Lyonesse does not reach Estalia directly", !joined(LY, EST),
   "otherwise it would be an ordinary march, not a forced one");

const seed = async (armies, orders, upgrades = {}) => {
  const c = JSON.parse(JSON.stringify(base));
  Object.assign(c, {
    round: 2, armies, upgrades,
    capitals: { [OLI]: LY, [NICK]: EST },
    ownership: { [LY]: OLI, [EST]: NICK },
    points: Object.fromEntries(G.map((g) => [g, 12])),
    log: [], live: {}, effects: {}, idle: {},
    turn: {
      running: true, index: 0, reveal: null, battles: [], claims: {},
      orders: { ...Object.fromEntries(G.map((g) => [g, { to: null }])), ...orders },
    },
    updatedAt: Date.now(),
  });
  await fetch(U, { method: "PUT", headers: { "Content-Type": "application/json" },
                   body: JSON.stringify(JSON.stringify(c)) });
  await new Promise((r) => setTimeout(r, 900));
};

const b = await chromium.launch();
const errs = [];

/* Open the campaign, take the seat that may reveal, and turn the
   round. Returns where everyone ended up and what battles were called. */
const revealAndRead = async () => {
  const p = await b.newPage({ viewport: { width: 1280, height: 950 } });
  p.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
  p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(m.text().slice(0, 120)); });
  try {
    await p.goto(`http://localhost:${PORT}/#${CODE}`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(3600);
    const seat = p.locator("button").filter({ hasText: /Bretonnia$/ }).first();
    if (await seat.count()) { await seat.evaluate((el) => el.click()); await p.waitForTimeout(1400); }
    const rev = p.locator("button").filter({ hasText: /^Reveal the round$/ }).first();
    const t0 = Date.now();
    let turned = false;
    while (Date.now() - t0 < 14000) {
      if (await rev.count()) { try { await rev.evaluate((el) => el.click()); turned = true; break; } catch {} }
      await p.waitForTimeout(300);
    }
    await p.waitForTimeout(3000);
    const c = await read();
    return {
      turned,
      armies: Object.fromEntries(Object.entries(c.armies || {}).map(([g, t]) => [g, t])),
      battles: ((c.turn || {}).battles || []).map((x) => ({
        region: x.region || null,
        road: x.road || null,
        between: (x.between || []).map(nameOf),
        generals: (x.generals || []).slice().sort(),
      })),
    };
  } finally { await p.close(); }
};

// ---- caught on the second leg ---------------------------------------
/* Oli forces Lyonesse → Bilbali → Estalia. Nick marches Estalia →
   Bilbali, straight up the road Oli means to finish on. */
console.log("\ncaught on the second leg");
await seed({ [OLI]: LY, [NICK]: EST }, { [OLI]: { to: EST, via: BIL }, [NICK]: { to: BIL } });
let r = await revealAndRead();
ok("the round turned", r.turned);
ok("a battle is called on the road", r.battles.length === 1 && !r.battles[0].region,
   JSON.stringify(r.battles));
ok("...the road they shared", r.battles[0] &&
   r.battles[0].between.includes("Bilbali & Novareno") && r.battles[0].between.includes("Estalia"),
   (r.battles[0] || {}).between?.join(" ↔ "));
ok("...between the two of them",
   JSON.stringify((r.battles[0] || {}).generals) === JSON.stringify([OLI, NICK].slice().sort()));
ok("the forced march keeps the leg it finished", r.armies[OLI] === BIL,
   `${who(OLI)} is in ${nameOf(r.armies[OLI])}`);
ok("the other army never left", r.armies[NICK] === EST,
   `${who(NICK)} is in ${nameOf(r.armies[NICK])}`);

// ---- caught on the first leg ----------------------------------------
/* Nick starts in Bilbali and marches down to Lyonesse — the road Oli's
   first leg takes. He is stopped before he has gone anywhere. */
console.log("\ncaught on the first leg");
await seed({ [OLI]: LY, [NICK]: BIL }, { [OLI]: { to: EST, via: BIL }, [NICK]: { to: LY } });
r = await revealAndRead();
ok("a battle is called on the road", r.battles.length === 1 && !r.battles[0].region);
ok("...the first leg's road", r.battles[0] &&
   r.battles[0].between.includes("Lyonesse") && r.battles[0].between.includes("Bilbali & Novareno"),
   (r.battles[0] || {}).between?.join(" ↔ "));
ok("the army that never left is back where it started", r.armies[OLI] === LY,
   `${who(OLI)} is in ${nameOf(r.armies[OLI])}`);

// ---- a road nobody shares -------------------------------------------
/* Nick ends his round in Bilbali, which is the middle of Oli's march —
   but he gets there by the Bretonnia road, not either of Oli's. Passing
   through a region somebody is standing in costs nothing. */
console.log("\npassing through, by roads nobody shares");
await seed({ [OLI]: LY, [NICK]: BRS }, { [OLI]: { to: EST, via: BIL }, [NICK]: { to: BIL } });
r = await revealAndRead();
ok("no battle is called", r.battles.length === 0, JSON.stringify(r.battles));
ok("the forced march goes the whole way", r.armies[OLI] === EST,
   `${who(OLI)} is in ${nameOf(r.armies[OLI])}`);
ok("and the other army stands in the middle of it", r.armies[NICK] === BIL);

// ---- meeting where you end the round --------------------------------
console.log("\nmeeting where the round ends");
await seed({ [OLI]: LY, [NICK]: EST }, { [OLI]: { to: EST, via: BIL } });
r = await revealAndRead();
ok("a battle is called in the region", r.battles.length === 1 && r.battles[0].region === EST,
   JSON.stringify(r.battles));
ok("both armies are standing in it", r.armies[OLI] === EST && r.armies[NICK] === EST);

// ---- Pathfinders -----------------------------------------------------
/* The same clash as the first leg case, with the upgrade bought. */
console.log("\nPathfinders");
await seed({ [OLI]: LY, [NICK]: BIL }, { [OLI]: { to: EST, via: BIL }, [NICK]: { to: LY } },
           { [OLI]: [{ id: "pathfinders" }] });
r = await revealAndRead();
ok("nobody is caught", r.battles.length === 0, JSON.stringify(r.battles));
ok("the forced march goes the whole way", r.armies[OLI] === EST,
   `${who(OLI)} is in ${nameOf(r.armies[OLI])}`);
ok("and the army it slipped past arrives too", r.armies[NICK] === LY);

// ---- three with a claim on one road ----------------------------------
/* Pairing armies two at a time would settle the first clash and let a
   third army walk the same road untouched. A contested road is one
   fight, with everyone on it. */
console.log("\nthree on one road");
await seed({ [OLI]: LY, [NICK]: EST, [JONNY]: BIL },
           { [OLI]: { to: EST, via: BIL }, [NICK]: { to: BIL }, [JONNY]: { to: EST } });
r = await revealAndRead();
ok("one battle, not two", r.battles.length === 1, JSON.stringify(r.battles));
ok("...on the road all three wanted", r.battles[0] &&
   r.battles[0].between.includes("Bilbali & Novareno") && r.battles[0].between.includes("Estalia"));
ok("...with all three in it", r.battles[0] && r.battles[0].generals.length === 3,
   (r.battles[0] || {}).generals?.join(", "));
ok("the forced march keeps its first leg", r.armies[OLI] === BIL);
ok("the two ordinary marches never left", r.armies[NICK] === EST && r.armies[JONNY] === BIL,
   `${who(NICK)} in ${nameOf(r.armies[NICK])}, ${who(JONNY)} in ${nameOf(r.armies[JONNY])}`);

// ---- stopped early, so a later meeting never happens -----------------
/* Oli is caught on his first leg. The army that was only ever going to
   meet him on his second leg meets nobody, because he never gets
   there. */
console.log("\nstopped early, so the second clash never happens");
await seed({ [OLI]: LY, [NICK]: BIL, [JONNY]: EST },
           { [OLI]: { to: EST, via: BIL }, [NICK]: { to: LY }, [JONNY]: { to: BIL } });
r = await revealAndRead();
ok("only the first-leg road is fought over", r.battles.length === 1,
   JSON.stringify(r.battles));
ok("...by the two who shared it", r.battles[0] &&
   r.battles[0].between.includes("Lyonesse") && r.battles[0].between.includes("Bilbali & Novareno"));
ok("the army waiting further on is untouched", r.armies[JONNY] === BIL,
   `${who(JONNY)} is in ${nameOf(r.armies[JONNY])}`);

ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nmeeting on the road: all good");
process.exit(bad ? 1 : 0);
