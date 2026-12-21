let MOTIVES = {
  "property-damage": {
    name: "Property Damage",
    table:
      "A seat of power stands here — a keep, a shrine, a gatehouse — and one of you has come to pull it down. The strategic landmark, or if there is none the objective nearest the centre of the table, is that seat. Whoever already holds this ground controls it from the first turn and the other must wrest it from them. It is worth double victory points to whoever controls it at the end of each of their turns.",
  },
  "nowhere-to-run": {
    name: "Nowhere to Run",
    table:
      "The cut-off army has nothing behind it. It may not voluntarily leave the battlefield and may not Give Ground, and it scores nothing for any unit that ends the game fleeing.",
  },
  "access-rights": {
    name: "Access Rights",
    table:
      "The way through runs the length of the table. At the end of the game, whoever has more units wholly within 6 inches of the centre line holds the passage and wins 50 victory points.",
  },
  "conquer-new-lands": {
    name: "Conquer New Lands",
    table:
      "Their ground, and you have come to take it. Quarter the table. A quarter belongs to whichever player has the most units wholly within it at the end of the game, and the player holding the most quarters has taken the land. Each quarter you hold is worth 25 victory points.",
  },
  "border-dispute": {
    name: "Border Dispute",
    table:
      "No prize here but the field itself, and the only way to settle it is to drive them off it. At the end of the game, whichever player has more units left on the battlefield has held the ground; units that have fled the field do not count. Every one of your units wholly within the enemy's half is worth a further 10 victory points.",
  },
  "lost-riches": {
    name: "Lost Riches",
    table:
      "There is more here than either of you came for. Whichever player controls the most objectives at the end of the game carries the riches away. Treasure troves are worth 20 victory points rather than 10, and a strategic landmark 50 rather than 25.",
  },
};

/* The order is the point. More than one of these is usually true at
   once, and the most specific reading of the position wins: an army
   cut off from home while defending its own capital is defending its
   capital, because the keep on the table is the more urgent fact than
   the broken line behind it.

   Nowhere to Run sits low deliberately. Being cut off is a lasting
   condition rather than a single round's event — a general whose
   capital has fallen is cut off in every battle until they take it
   back — so put it above the motives and it becomes the only one
   that general ever plays, and a hard scenario turns into a
   punishment. Below the ground-holding motives it keeps its force:
   it comes up when the fight is out in open country with no line
   home, which is where a last stand belongs. */
const motiveKeyFor = (f) => {
  if (f.capitalOf) return "property-damage";
  if (f.road || f.pass) return "access-rights";
  if (f.owner) return "conquer-new-lands";
  if (f.cornered.length) return "nowhere-to-run";
  if (f.disputed) return "border-dispute";
  return "lost-riches";
};

/* Small numbers read better spelled out in a sentence. Anything above
   ten keeps its digits, where the word would be the harder read. */
const WORD_FOR = ["zero", "one", "two", "three", "four", "five",
                  "six", "seven", "eight", "nine", "ten"];
const roundWord = (n) => {
  const w = WORD_FOR[n];
  return w ? w.charAt(0).toUpperCase() + w.slice(1) : String(n);
};

/* The one line of why, written from the facts rather than stored as a
   sentence, so it still reads correctly if a general is renamed. */
const motiveWhy = (m, nameOf, placeOf) => {
  if (!m) return null;
  const list = (ids) => ids.map(nameOf).filter(Boolean).join(" and ");
  const them = list(m.attackers && m.attackers.length ? m.attackers : m.generals || []);
  switch (m.key) {
    case "property-damage": {
      const seat = nameOf(m.capitalOf);
      return (m.generals || []).includes(m.capitalOf)
        ? `${seat}’s seat of power, and ${seat} is here to hold it.`
        : `${seat}’s seat of power — and ${seat} is not here to hold it.`;
    }
    case "nowhere-to-run": {
      if (m.cornered.length > 1)
        return m.cornered.length === (m.generals || []).length
          ? "Not one of these armies has a line home. They all fight with their backs to the wall."
          : `${list(m.cornered)} are both cut off from home, and both fight with their backs to the wall.`;
      return `${list(m.cornered)} set out with no line home. There is no supply, and no road out of this one.`;
    }
    case "access-rights":
      return m.road
        ? "Two columns met head-on, and neither can go on until the other is driven off."
        : "The pass is the only way through, and whoever holds it decides who may pass through.";
    case "conquer-new-lands": {
      const held = nameOf(m.owner);
      return (m.generals || []).includes(m.owner)
        ? `${held} holds this ground. ${them} came to take it.`
        : `This is ${held}’s ground, and ${held} is not here to defend it.`;
    }
    case "border-dispute":
      return `${nameOf(m.claimant)} laid claim to ${placeOf(m.region)} this round. The claim did not go unchallenged.`;
    default:
      return "Nobody’s ground, and two armies have found each other on it.";
  }
};

/* ---- the scenario ---------------------------------------------------
   Motive and terrain say how a battle is won and what the table looks
   like. A scenario is the rest of what two people need before they can
   play: how big the armies are, how they deploy, who goes first, how
   long it runs, and what else is loose on the field.

   Nothing here is stored. Every part of it falls out of the motive and
   the region, both of which are already settled, so the scenario is
   worked out fresh each time it is looked at and there is nothing to
   migrate or to go stale. */

/* What everyone musters to. It climbs as the campaign does: the early
   rounds are Battle March skirmishes between vanguards, and the late
   ones are the armies behind them arriving. The Grand Duke decides
   when the war escalates. */
let MUSTER_LADDER = [500, 750, 1000, 1250, 1500, 1750, 2000];
let DEFAULT_MUSTER = 500;
const musterOf = (c) =>
  MUSTER_LADDER.includes(c && c.muster) ? c.muster : DEFAULT_MUSTER;
/* How far a general may raise his own muster, and what it costs.
   Bought once and kept for the rest of the campaign, in 250-point
   steps up the same ladder the campaign itself uses.

   A flat hundred a step, however many you have already. That is about
   a year of a good general's whole income, so a second step is a
   second year rather than a dearer purchase — and what holds the
   runaway in check is not the price but the Boons table, which pays
   out once for every step anybody has over the man opposite. */
let MUSTER_UP = 250;
let MUSTER_UP_BASE = 50;
/* Worked out from the ladder, so it follows the ladder when the
   ladder is tuned. TUNE_DERIVED keeps it in step. */
let MUSTER_CEILING = MUSTER_LADDER[MUSTER_LADDER.length - 1];
const musterStepsOf = (c, gid) =>
  Math.max(0, ((c && c.musterSteps) || {})[gid] || 0);
const musterUpCost = () => MUSTER_UP_BASE;

/* What one general brings. Everyone starts at the campaign muster;
   campaign points raise a general above it for good. */
const musterFor = (c, gid) =>
  Math.min(MUSTER_CEILING, musterOf(c) + musterStepsOf(c, gid) * MUSTER_UP);
const canRaiseMuster = (c, gid) => musterFor(c, gid) < MUSTER_CEILING;

/* ---- campaign points ------------------------------------------------
   A currency, not a score. Points are earned at every reveal and spent
   until they are gone, so the table never shows who is "winning on
   points" — it shows who has something saved up and who has already
   spent it.

   That distinction is the whole design. Every earning rule here
   rewards the player who is already doing well, so left alone they
   would hand the leader a larger army, which wins more ground, which
   earns more points. Three things stop that:

     - holding ground pays full rate for three regions and half rate
       for every one after, so an empire twice the size of yours is
       not earning twice what you are;
     - a beaten army still earns for turning up, so losing a battle is
       better than avoiding one;
     - what you may bring to any single battle is capped, so a hoard
       cannot be dropped on one game.

   Campaign points buy logistics and the size of an army, never
   anything that moves a
   model's profile. What a unit or a character is worth on the table
   is earned on the table — the Path to Glory, the Roll of Honour,
   the WAAAGH and the knights' honours are all won in battle, and
   none of them is for sale at any price.

   The numbers are deliberately small. A quiet round on your own
   ground pays four or five; a round in which you fought and won pays
   ten or so; the cheapest permanent upgrade is twelve. A general who
   sits still and holds cannot buy one every round, and a general who
   fights has to choose between saving for an upgrade and spending the
   same points on a bigger army this weekend. That choice is the
   point of the whole system. */

let CP_GROUND_FULL = 3;     // regions paid at full rate before the taper
let CP_FOUGHT = 2;          // for being in a battle at all, win or lose
let CP_WON = 3;             // on top, for holding the field
let CP_SUPPLY_SHORT = 3;    // a line this long pays
let CP_SUPPLY_LONG = 6;     // and this long pays double


/* What a round pays one general. `regions` is what they hold at the
   reveal, `line` the length of the supply line behind their army,
   `fought` and `won` counted from this round's battles. */
const cpEarned = ({ regions = 0, line = 0, fought = 0, won = 0 } = {}) => {
  const held = Math.max(0, Math.floor(regions));
  const ground = Math.min(held, CP_GROUND_FULL) +
                 Math.floor(Math.max(0, held - CP_GROUND_FULL) / 2);
  const supply = line >= CP_SUPPLY_LONG ? 2 : line >= CP_SUPPLY_SHORT ? 1 : 0;
  const battles = fought * CP_FOUGHT + won * CP_WON;
  return { ground, supply, battles, total: ground + supply + battles };
};

/* What the points buy. Muster is bought a battle at a time and is
   gone afterwards; everything below is bought once and kept. Each
   upgrade leans on a rule the campaign already has rather than
   inventing a new one to remember. */
let UPGRADES = [
  { id: "drill", cost: 12, name: "Forced March Drill",
    note: "Your forced marches roll the Forced March table twice and keep the better result." },
  { id: "engineers", cost: 14, name: "Engineers’ Corps",
    note: "Your marches shrug off the first 10 of whatever the terrain and the season take off your march roll." },
  { id: "foragers", cost: 14, name: "Foragers",
    note: "Your armies are never Stranded. A supply line that has been cut is worth nothing rather than −10." },
  { id: "camp", cost: 14, name: "Fortified Camp",
    note: "The Rot begins on your third round of holding rather than your second, and worsens a round later at every step." },
  { id: "pathfinders", cost: 14, name: "Pathfinders",
    note: "Your armies are never caught on the road. They know the country well enough to go round whatever else is using it." },
  { id: "quarter", cost: 14, name: "The Quartermaster",
    note: "Your wagons reach two regions beyond your border rather than one." },
  { id: "pilots", cost: 16, name: "Coastal Pilots",
    note: "Your sea crossings count as roads, in every season." },
  { id: "guides", cost: 16, name: "Mountain Guides",
    note: "Winter does not shut the passes to your armies." },
  { id: "pioneers", cost: 16, name: "Pioneers",
    note: "When your camp rots it rolls twice on The Rot table and keeps the better result." },
  { id: "depots", cost: 16, name: "Supply Depots",
    note: "Your supply bonus caps at 14 rather than 10." },
  { id: "annex", cost: 18, name: "Swift Annexation",
    note: "Your armies may claim a region in the round they march into it. An enemy marching into the same region still breaks the claim." },
  { id: "harbour", cost: 18, name: "A Harbour", picks: "harbour",
    note: "Open a sea lane between two regions you hold where ships already put in. It is a route on the map from then on: armies sail it and supply lines run along it like any other route, and whoever holds the ends has the use of it." },
  { id: "road", cost: 20, name: "A Road Built", picks: "route",
    note: "Build a road along one route. It takes nothing off the march roll in any season, winter never shuts it, and an army that marches it suffers no ill result from the March table. It is a public work: every army may use it, yours and everyone else\u2019s. Chosen once on the map, and it cannot be moved." },
  { id: "siege", cost: 20, name: "A Siege Train",
    note: "When you attack a seat of power \u2014 a capital or a fort \u2014 it is not held against you from the first turn. Neither side controls the seat at the start of the game, and it is worth double victory points to you as much as to them." },
  { id: "fort", cost: 25, name: "A Fort Raised", picks: "region",
    note: "Raise a fort in a region you hold. It is a second seat: your supply lines may run home to it as well as to your capital, and an enemy attacking into it fights for a seat of power. A fort belongs to whoever holds the ground, so if the region is taken the fort is taken with it." },
];
const upgradeById = (id) => UPGRADES.find((u) => u.id === id) || null;
/* The route a general has paid to make a road of. Who built it decides
   only who may not build another and what colour it is drawn in: a
   road is a public work, and once it is there every army uses it. */
/* A general may build as many roads, harbours and forts as he can pay
   for, so each of these is a list. Campaigns begun before that was
   true hold a single id, which reads as a list of one. */
const asList = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);
const roadsOf = (c, gid) => asList(((c && c.roads) || {})[gid]);
const builtRoad = (c, gid) => roadsOf(c, gid)[0] || null;
/* A fort belongs to whoever holds the ground it stands in, so who
   paid for it decides only that they may not raise another. */
const fortIn = (c, regionId) => ((c && c.forts) || {})[regionId] || null;
const fortsOf = (c, gid) =>
  Object.keys((c && c.forts) || {}).filter((rid) => (c.ownership || {})[rid] === gid);
const fortsBuiltBy = (c, gid) =>
  Object.keys((c && c.forts) || {}).filter((rid) => c.forts[rid].by === gid);
const builtFort = (c, gid) => fortsBuiltBy(c, gid)[0] || null;
/* Where ships already put in: a region with a sea route is a place a
   harbour can be opened, and anywhere else is inland. */
const isCoastal = (routes, regionId) =>
  (routes || []).some((r) => r.kind === "sea" && (r.a === regionId || r.b === regionId));
const harboursOf = (c, gid) => asList(((c && c.harbours) || {})[gid]);
const builtHarbour = (c, gid) => harboursOf(c, gid)[0] || null;

const isBuiltRoad = (c, routeId) =>
  !!routeId && Object.values((c && c.roads) || {}).some((v) => asList(v).includes(routeId));
/* A march made entirely along built roads takes no ill result from the
   March table. The roll still happens and is still shown — a metalled
   road does not turn a bad day into a good one — but the setback does
   not follow the army onto the field. */
const PAVED_NOTE = "The road held. Nothing came of it.";
const pave = (result, paved) =>
  paved && result && bandOf(result.n) === "ill"
    ? { ...result, title: result.title, effect: PAVED_NOTE, paved: true }
    : result;
const kindFor = (c, gid, route) => {
  if (!route) return null;
  if (isBuiltRoad(c, route.id)) return "land";
  /* Pilots who know the water make a road of it. */
  if (route.kind === "sea" && hasUpgrade(c, gid, "pilots")) return "land";
  return route.kind;
};

/* How long a camp may sit before it begins to rot, and how the roll
   is made when it does. Lower is milder on The Rot table —
   the opposite of every other table in the campaign, because its
   worst results are at the bottom. */
const rotAfter = (c, gid) => (hasUpgrade(c, gid, "camp") ? 3 : 2);
const rollStagnation = (c, gid, idle) => {
  const d20 = () => 1 + Math.floor(Math.random() * 20);
  let raw = d20();
  if (hasUpgrade(c, gid, "pioneers")) raw = Math.min(raw, d20());
  const n = Math.max(1, Math.min(STAGNATION.length, raw + (idle - rotAfter(c, gid))));
  return { raw, n, entry: STAGNATION[n - 1] };
};
let DEPOT_CAP = 14;
/* What a general's upgrades do to a march. Kept beside the list so
   the rule and the wording on the card cannot drift apart. */
const supplyCapFor = (c, gid) => (hasUpgrade(c, gid, "depots") ? DEPOT_CAP : SUPPLY_CAP);
/* Engineers make the first ten of the going disappear, never turning
   a penalty into a bonus. */
const engineered = (c, gid, road) =>
  hasUpgrade(c, gid, "engineers") ? Math.min(0, road + 10) : road;
/* The drill rolls twice and keeps the milder — higher is milder on
   every table in this campaign. */
const rollForcedFor = (c, gid) => {
  const a = rollForced();
  if (!hasUpgrade(c, gid, "drill")) return a;
  const b = rollForced();
  return b.n > a.n ? b : a;
};
const hasUpgrade = (c, gid, id) => ((c && c.upgrades && c.upgrades[gid]) || []).some((u) => u.id === id);
const upgradesOf = (c, gid) => ((c && c.upgrades && c.upgrades[gid]) || []);
const cpOf = (c, gid) => Math.max(0, ((c && c.points) || {})[gid] || 0);

/* Battle March is written for 400-750 points on a small table. Past
   that it is simply a game of Warhammer, so say so rather than
   pretending a 2,000 point battle fits on 30 by 44 inches. */
/* One size for every game, whatever the muster: the deployment maps
   are held as proportions of the table, so they fit it either way and
   nobody has to own two boards. */
/* Battle March is not played on a six by four. The Companion gives a
   range — no less than 30 by 44 inches and no more than 36 by 48 —
   with the smaller end meant for 400 to 600 points and the larger for
   anything above that (p24). Past the Battle March ceiling it is an
   ordinary game again, and an ordinary game wants an ordinary table. */
const tableFor = (pts) =>
  pts > 750 ? "6′ × 4′" : pts <= 600 ? "30″ × 44″" : "36″ × 48″";
const formatFor = (pts) => (pts <= 750 ? "Battle March" : "Standard game");

/* ---- Muster lists ------------------------------------------------
   A general keeps one standing list all campaign. It is the same
   army between battles, which is the whole reason the faction tracks
   work: the knight who was disgraced last month is still on it, and
   the champion carrying four gifts is the one who earned them.

   What a list may contain changes shape at 750 points, and not just
   by degree. Below that the Generals' Companion's Battle March rules
   apply (p25): a smaller minimum, and a ceiling on any ONE unit of
   each kind. From 750 up the Core Rulebook's ordinary percentages
   apply (p278), which cap each CATEGORY's total instead and put a
   floor under Core. So the panel has to show whichever set is in
   force rather than one list of numbers. */
const UNIT_CATS = [
  { key: "character", name: "Characters", one: "character" },
  { key: "core", name: "Core", one: "Core unit" },
  { key: "special", name: "Special", one: "Special unit" },
  { key: "rare", name: "Rare", one: "Rare unit" },
  { key: "mercenary", name: "Mercenaries", one: "Mercenary unit" },
];
const CAT_NAME = Object.fromEntries(UNIT_CATS.map((c) => [c.key, c.name]));
const CAT_ONE = Object.fromEntries(UNIT_CATS.map((c) => [c.key, c.one]));

/* Both sets of rules apply below 750, which is easy to read the wrong
   way round. The faction's Grand Army percentages are part of the army
   list and hold at every size. Battle March does not replace them: it
   adds a cap on how much may go into any ONE unit, and lowers the
   minimum from three non-character units to two. Old World Builder
   reads it the same way — at 500 it still shows Characters capped at
   250 and Core needing 125. */
let BM_SINGLE = { character: 0.25, core: 0.35, special: 0.3, rare: 0.25, mercenary: 0.25 };
/* Swarms and war beasts never count towards the number of units an
   army must field; war machines count in a Battle March and not in a
   larger game. */
const TROOP_NEVER_COUNTS = new Set(["Sw", "SC", "WB"]);
const TROOP_WAR_MACHINE = new Set(["WM"]);
let BM_MIN_UNITS = 2;
let STD_MIN_UNITS = 3;
let BATTLE_MARCH_MAX = 750;

/* The Grand Army percentages: Core a floor, the rest ceilings. Allies
   are not modelled — nobody here is fielding an allied contingent. */
let STD_CAT = {
  character: { max: 0.5 },
  core: { min: 0.25 },
  special: { max: 0.5 },
  rare: { max: 0.25 },
  mercenary: { max: 0.2 },
};

/* Which army book a general draws on. Both Chaos generals field
   Warriors of Chaos and pick a different Mark off the same list, so
   "Chaos (Khorne)" and "Chaos (Slaanesh)" share one catalogue rather
   than each starting from nothing. Anything with a parenthetical
   qualifier is reduced to the army it qualifies. */
const factionKey = (faction) => {
  const f = (faction || "").trim();
  if (!f) return "";
  if (/chaos|khorne|slaanesh|nurgle|tzeentch/i.test(f)) return "Chaos";
  return f.replace(/\s*\([^)]*\)\s*$/, "").trim();
};

const rosterOf = (c, gid) => {
  const r = ((c && c.rosters) || {})[gid] || {};
  return { units: Array.isArray(r.units) ? r.units : [], notes: r.notes || "", updatedAt: r.updatedAt || 0 };
};

/* Every unit anyone types is kept per faction and shared, so the next
   person to field it picks it off a list. The catalogue is the
   campaign's own, built by the people playing it. */
const catalogueOf = (c, faction) => {
  const all = (c && c.catalogue) || {};
  const e = all[factionKey(faction)];
  if (Array.isArray(e)) return e;            // the first catalogue format
  return e && Array.isArray(e.units) ? e.units : [];
};

/* The magic items, virtues and vows a faction may buy. Separate from
   the units because any character can reach the same list. */
const itemsOf = (c, faction) => {
  const e = ((c && c.catalogue) || {})[factionKey(faction)];
  return e && Array.isArray(e.items) ? e.items : [];
};

/* Points in the army lists are per model, so a row is a cost each and
   a number of models. Rows written before the count existed carry a
   flat `pts` and no `per`; they are read as one model at that cost. */
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};
const unitPer = (u) => (u && u.per !== undefined && u.per !== "" ? num(u.per) : num(u && u.pts));
const unitN = (u) => (u && u.per !== undefined && u.per !== "" ? Math.max(1, num(u.n) || 1) : 1);

/* What the upgrades on a row come to. An option priced per model is
   bought for the whole unit, so it multiplies by the number of models;
   one priced per unit is a flat cost however big the unit is. A budget
   — the magic item allowance — is not a cost at all until the player
   says how much of it they have spent, and it is capped at the
   allowance so a slip of the keyboard cannot invent points.

   `u.opts` maps an option's index in the catalogue entry to either
   true (taken) or, for a budget, the points spent. */
const optionCost = (u) => {
  const taken = (u && u.opts) || {};
  const list = (u && u.options) || [];
  let n = 0;
  for (const [k, v] of Object.entries(taken)) {
    const o = list[Number(k)];
    if (!o || !v) continue;
    if (o.kind === "budget") continue;       // budgets are priced from their picks
    if (o.locked) continue;                  // included in the unit's own cost
    n += o.per === "unit" ? num(o.pts) : num(o.pts) * unitN(u);
  }
  /* What has been chosen against each allowance. Overspending is not
     silently clipped: it is counted, and the muster check says so, or
     a slip would quietly vanish instead of being put right. */
  for (const picks of Object.values((u && u.picks) || {}))
    for (const it of Array.isArray(picks) ? picks : []) n += num(it && it.pts);
  return n;
};
const unitPts = (u) => unitPer(u) * unitN(u) + optionCost(u);

const spentOn = (u, i) => {
  const picks = ((u && u.picks) || {})[i];
  return (Array.isArray(picks) ? picks : []).reduce((n, it) => n + num(it && it.pts), 0);
};

/* Every allowance on a row that has been overspent. */
const overspends = (u) =>
  ((u && u.options) || [])
    .map((o, i) => ({ o, i, spent: spentOn(u, i) }))
    .filter((x) => x.o.kind === "budget" && x.spent > num(x.o.pts));

/* Totals, and every limit the muster puts on them. Nothing here
   blocks a list — a warning is a warning, and six friends at a table
   can decide for themselves. */
const musterCheck = (units, muster, catalogue = []) => {
  /* The roster row carries no troop type, so it is read back off the
     catalogue by name. That way a list written before any of this
     existed is judged by the same rule as one written today. */
  const troopOf = (u) => {
    const e = catalogue.find((x) => (x.name || "").toLowerCase() === (u.name || "").toLowerCase());
    return (e && e.troop) || u.troop || null;
  };
  const rows = (Array.isArray(units) ? units : []).filter((u) => u && u.name);
  const total = rows.reduce((n, u) => n + unitPts(u), 0);
  const byCat = {};
  for (const c of UNIT_CATS) byCat[c.key] = 0;
  for (const u of rows) {
    const k = byCat[u.cat] === undefined ? "core" : u.cat;
    byCat[k] += unitPts(u);
  }
  const bm = muster <= BATTLE_MARCH_MAX;
  /* Not simply everything that is not a character. Swarms and war
     beasts never count towards the minimum, and a war machine counts
     only in a Battle March. */
  const counts = rows.filter((u) => {
    if (u.cat === "character") return false;
    const t = troopOf(u);
    if (TROOP_NEVER_COUNTS.has(t)) return false;
    if (TROOP_WAR_MACHINE.has(t) && !bm) return false;
    return true;
  });
  const nonChar = counts.length;
  const uncounted = rows.filter((u) => u.cat !== "character" && !counts.includes(u));
  const notes = [];
  const pc = (f) => Math.round(f * 100);

  if (total > muster) notes.push({ bad: true, text: `${total - muster} points over the muster.` });

  if (rows.length && muster > 0) {
    /* An army needs somebody to lead it. */
    if (byCat.character === 0) notes.push({ bad: true, text: "No character to act as your General." });

    const minUnits = bm ? BM_MIN_UNITS : STD_MIN_UNITS;
    if (nonChar < minUnits)
      notes.push({
        bad: true,
        text: `${minUnits} non-character units needed; this list has ${nonChar}.`
          + (uncounted.length
            ? ` ${uncounted.map((u) => u.name).join(", ")} ${uncounted.length === 1 ? "does" : "do"} not count towards it.`
            : ""),
      });

    /* The Grand Army percentages, which hold at every muster. */
    for (const c of UNIT_CATS) {
      const lim = STD_CAT[c.key] || {};
      const p = byCat[c.key];
      if (lim.max !== undefined && p > lim.max * muster)
        notes.push({ bad: true, text: `${c.name} at ${p} points, over the ${pc(lim.max)}% ceiling (${Math.floor(lim.max * muster)}).` });
      if (lim.min !== undefined && p < lim.min * muster)
        notes.push({ bad: true, text: `${c.name} at ${p} points, under the ${pc(lim.min)}% floor (${Math.ceil(lim.min * muster)}).` });
    }

    /* A unit fielded below its minimum size, or above its maximum.
       The catalogue carries both, so there is nothing to look up. */
    for (const u of rows) {
      const n = unitN(u);
      if (num(u.min) > 1 && n < num(u.min))
        notes.push({ bad: true, text: `${u.name} is ${n} models, below the ${num(u.min)} the unit may not go under.` });
      if (num(u.max) > 0 && n > num(u.max))
        notes.push({ bad: true, text: `${u.name} is ${n} models, above the ${num(u.max)} the unit may not exceed.` });
    }

    /* An allowance spent past its limit. */
    for (const u of rows)
      for (const x of overspends(u))
        notes.push({ bad: true, text: `${u.name}: ${x.spent} points of ${x.o.label.replace(/\s*up to\s*$/i, "").toLowerCase()} against an allowance of ${num(x.o.pts)}.` });

    /* And below 750, Battle March's extra ceiling on any one unit. */
    if (bm) {
      for (const u of rows) {
        const cap = BM_SINGLE[u.cat] || BM_SINGLE.core;
        const p = unitPts(u);
        if (p > cap * muster)
          notes.push({
            bad: true,
            text: `${u.name} is ${p} points, over the ${pc(cap)}% a single ${CAT_ONE[u.cat] || "Core unit"} may take (${Math.floor(cap * muster)}).`,
          });
      }
    }
  }
  return { total, left: muster - total, byCat, nonChar, units: rows.length, battleMarch: bm, notes };
};

/* The six deployment maps. The book rolls a D6 for these; we let the
   ground choose, so a region keeps its character every time it is
   fought over. The notes are ours — the maps themselves are drawn in
   the Generals Companion, and the page is there to be looked up. */
let DEPLOYMENTS = {
  "pitched-battle": {
    name: "Pitched Battle",
    note: "A zone along each long edge, 12 inches deep. Nothing clever: a straight fight across open ground.",
    page: 26,
  },
  "close-encounter": {
    name: "Close Encounter",
    note: "Opposed quarters with a 24 inch circle of open ground at the centre. You begin almost on top of one another.",
    page: 26,
  },
  "opposed-flanks": {
    name: "Opposed Flanks",
    note: "Two long diagonal wedges, 29 inches at the deep end. One of your flanks starts in the enemy's lap and the other a long way from the fighting.",
    page: 26,
  },
  "meeting-engagement": {
    name: "Meeting Engagement",
    note: "Two offset blocks, each 18 inches in from one end and 12 inches off the centre line. Two columns running into each other at an angle.",
    page: 27,
  },
  "mountain-pass": {
    name: "Mountain Pass",
    note: "Upright zones 18 inches either side of the centre. A short frontage and no way round.",
    page: 27,
  },
  outflank: {
    name: "Outflank",
    note: "A 36 inch diagonal band across the table. Everything arrives at a slant and the corners decide it.",
    page: 27,
  },
  /* The six above are the Generals Companion's, and all six are drawn
     for two armies. The book has nothing for three: the Old World's
     multi-player rules are about armies sharing a side as allied
     contingents, and say nothing about laying out a table for rivals.
     Three generals marching into the same province are not allies, so
     the campaign draws its own. No page number, because there is no
     page. */
  "three-roads": {
    name: "Three Roads Meet",
    note: "A zone apiece, 24 inches by 16: two at one end of the table and one at the other, each about the same march from both the others. Nobody here has a friend.",
  },
  "four-quarters": {
    name: "The Four Quarters",
    note: "A corner each, 24 inches by 16. The middle of the table belongs to whoever is willing to walk into it first.",
  },
  melee: {
    name: "A General Melee",
    note: "A zone each along the two long edges, 20 inches by 13. With this many armies on one field the table is the least of your problems.",
  },
};

/* Every game is played on six by four, so the maps are held as
   fractions of the table rather than as inches. The Generals
   Companion draws them on its own smaller board; the proportions are
   the book's and the inches below are what those proportions come to
   here, which is why Pitched Battle lands on the familiar 12".

   The dimension labels are worked out from the drawing itself, so a
   figure on the diagram can never drift away from the shape it
   measures. Maps: Generals Companion pp26-27. */
let TBL = { w: 72, h: 48 };
/* Zones are written as rectangles far more often than not. */
const box = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const MELEE_RING = [
  box(0.02, 0, 0.3, 0.28), box(0.36, 0, 0.64, 0.28), box(0.7, 0, 0.98, 0.28),
  box(0.02, 0.72, 0.3, 1), box(0.36, 0.72, 0.64, 1), box(0.7, 0.72, 0.98, 1),
];
const DEPLOY_GEOM = {
  "pitched-battle": {
    zones: [[[0, 0], [1, 0], [1, 0.25], [0, 0.25]], [[0, 0.75], [1, 0.75], [1, 1], [0, 1]]],
    dims: [{ x1: 0.18, y1: 0, x2: 0.18, y2: 0.25 }, { x1: 0.82, y1: 0.75, x2: 0.82, y2: 1 }],
  },
  "close-encounter": {
    zones: [[[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1]]],
    circle: { cx: 0.5, cy: 0.5, r: 0.25 },
    dims: [],
  },
  "opposed-flanks": {
    zones: [[[0, 0], [1, 0], [1, 0.6]], [[0, 0.4], [1, 1], [0, 1]]],
    dims: [{ x1: 0.94, y1: 0, x2: 0.94, y2: 0.6 }, { x1: 0.06, y1: 0.4, x2: 0.06, y2: 1 }],
  },
  "meeting-engagement": {
    zones: [[[0, 0], [0.75, 0], [0.75, 0.25], [0, 0.25]], [[0.25, 0.75], [1, 0.75], [1, 1], [0.25, 1]]],
    dims: [
      { x1: 0.75, y1: 0.06, x2: 1, y2: 0.06 },
      { x1: 0, y1: 0.94, x2: 0.25, y2: 0.94 },
      { x1: 0.5, y1: 0.25, x2: 0.5, y2: 0.5 },
      { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.75 },
    ],
  },
  "mountain-pass": {
    zones: [[[0, 0], [0.25, 0], [0.25, 1], [0, 1]], [[0.75, 0], [1, 0], [1, 1], [0.75, 1]]],
    dims: [{ x1: 0.25, y1: 0.5, x2: 0.5, y2: 0.5 }, { x1: 0.5, y1: 0.5, x2: 0.75, y2: 0.5 }],
  },
  outflank: {
    zones: [[[0.5, 0], [1, 0], [1, 1]], [[0, 0], [0.5, 1], [0, 1]]],
    dims: [{ x1: 0, y1: 0.06, x2: 0.5, y2: 0.06 }, { x1: 0, y1: 0.94, x2: 0.5, y2: 0.94 }],
  },
  /* A third of the width and a third of the depth is 24 by 16 on a six
     by four. Three of them cannot sit evenly on a rectangle, but two at
     one end and one at the other comes close: 48 inches between the
     pair and 43 from either of them to the third. */
  "three-roads": {
    /* Pulled in from the side edges so the three sit on an even
       triangle. Only 32 inches of depth separates the ends of a six by
       four, so the pair at the top have to come within about 37 of each
       other to be no further apart than either is from the third. Flush
       to the edges they would start 48 apart and 40 from the odd one
       out, which hands the third general the middle of the table. */
    zones: [box(0.08, 0, 0.41, 1 / 3), box(0.59, 0, 0.92, 1 / 3), box(1 / 3, 2 / 3, 2 / 3, 1)],
    dims: [{ x1: 0.08, y1: 0.37, x2: 0.41, y2: 0.37 }, { x1: 0.3, y1: 0, x2: 0.3, y2: 1 / 3 }],
  },
  "four-quarters": {
    zones: [box(0, 0, 1 / 3, 1 / 3), box(2 / 3, 0, 1, 1 / 3),
            box(2 / 3, 2 / 3, 1, 1), box(0, 2 / 3, 1 / 3, 1)],
    dims: [{ x1: 0, y1: 0.37, x2: 1 / 3, y2: 0.37 }, { x1: 0.3, y1: 0, x2: 0.3, y2: 1 / 3 }],
  },
  /* Five or six armies in one province is a thing the campaign allows
     rather than a thing it expects, so this is a ring of six along the
     long edges with the unused ones left off. */
  melee: {
    zones: MELEE_RING.slice(0, 6),
    dims: [{ x1: 0.02, y1: 0.32, x2: 0.3, y2: 0.32 }],
  },
};

/* What the country puts on the table. Placed from the region's own
   name so a province always plays over the same ground, and kept out
   of the deployment zones so neither side starts inside a wood.

   A pass is the exception: the terrain is the whole point of it, so
   impassable ground is laid along both long edges to make the
   corridor the deployment map assumes is there. */
let TERRAIN_KIT = {
  forest: [["wood", 4], ["hill", 1]],
  marsh: [["marsh", 3], ["wood", 1]],
  mountain: [["rocks", 3], ["hill", 2]],
  pass: [["rocks", 2]],
  "arid-hills": [["hill", 3], ["rocks", 1]],
  tundra: [["rocks", 2], ["wood", 1]],
  "chaos-waste": [["rocks", 2], ["ruin", 1]],
  farmland: [["field", 2], ["wood", 1], ["hill", 1]],
};
/* What each kind of ground is called. It used to carry a fill as well,
   from when terrain was drawn as coloured blobs; the map draws symbols
   now and each one owns its own ink, so only the name is left. */
const TERRAIN_LOOK = {
  wood: { label: "Wood" },
  hill: { label: "Hill" },
  rocks: { label: "Rocky ground" },
  marsh: { label: "Marsh" },
  field: { label: "Field or farmstead" },
  ruin: { label: "Ruin" },
  ridge: { label: "Impassable" },
};
/* Candidate spots, in fractions. The centre is left for a landmark. */
const TERRAIN_SLOTS = [
  [0.2, 0.3], [0.2, 0.7], [0.5, 0.18], [0.5, 0.82], [0.8, 0.3], [0.8, 0.7],
  [0.35, 0.5], [0.65, 0.5], [0.1, 0.5], [0.9, 0.5], [0.35, 0.22], [0.65, 0.78],
];
const inPoly = (x, y, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const terrainFor = (regionId, biome, deployKey) => {
  const g = DEPLOY_GEOM[deployKey];
  const out = [];
  if (biome === "pass") {
    /* The walls of the pass: impassable along both long edges, leaving
       the corridor the Mountain Pass map is drawn for. */
    out.push({ type: "ridge", shape: "band", x: 0.5, y: 0.09, w: 0.5, h: 0.18 });
    out.push({ type: "ridge", shape: "band", x: 0.5, y: 0.91, w: 0.5, h: 0.18 });
  }
  const want = [];
  for (const [type, n] of TERRAIN_KIT[biome] || []) for (let i = 0; i < n; i++) want.push(type);
  const h = hashOf(regionId || "road");
  const free = TERRAIN_SLOTS.filter(([x, y]) =>
    !(g || { zones: [] }).zones.some((z) => inPoly(x, y, z)) &&
    !(biome === "pass" && (y < 0.2 || y > 0.8))
  );
  const pool = free.length ? free : TERRAIN_SLOTS;
  const used = new Set();
  want.forEach((type, i) => {
    let k = (h >> (i * 2)) % pool.length;
    for (let t = 0; t < pool.length && used.has(k); t++) k = (k + 1) % pool.length;
    used.add(k);
    const [x, y] = pool[k];
    const size = 0.09 + ((h >> (i * 3)) % 4) * 0.012;
    out.push({ type, shape: "blob", x, y, w: size * (type === "field" ? 1.5 : 1.15), h: size * 1.25 });
  });
  return out;
};

let DEPLOYMENT_OF_BIOME = {
  pass: "mountain-pass",
  forest: "close-encounter",
  marsh: "close-encounter",
  mountain: "opposed-flanks",
  "arid-hills": "opposed-flanks",
  "chaos-waste": "outflank",
  tundra: "outflank",
  farmland: "pitched-battle",
};

/* One of the Companion's three Random Happenings tables, chosen by
   the country rather than rolled. The effects are summarised in our
   own words so that a sheet taken to the table is usable without the
   book open beside it; the book is still the authority, and the page
   is given every time. */
let HAPPENINGS = {
  weather: {
    name: "Disruptive Weather",
    page: 39,
    /* The only one of the three rolled once, before anything else
       happens, and then fixed for the game — so the app can roll it
       and hand both players the answer. The other two are rolled at
       the table as play throws them up: the Chaos of War from the
       second turn onwards and only when the D6 beats the turn number,
       Wilderness Terrain whenever a unit ends its move in a feature.
       Neither can be settled in advance, so both keep their table. */
    once: true,
    when: "Rolled before deployment. Whatever comes up stays for the whole game.",
    rolls: [
      ["Heavy Downpour", "Every unit is −1 Movement, to a minimum of 1, and Swiftstride cannot be used. Fly does not get you out of it."],
      ["Fierce Gale", "Missile weapons of Strength 5 or less lose 6\" of range, to a minimum of 3\"."],
      ["Scorching Heat", "At the start of each of your turns roll a D6 for each of your units. On a 1, D3 of its models must pass a Toughness test or lose a Wound — on a 1 or 2 if they wear heavy armour, full plate or barding."],
      ["Lightning Strikes", "At the start of each of your turns roll a D6. On a 1 or 2 one of your units, chosen at random, takes D6 Strength 4 hits at AP −1."],
      ["Dust Devil", "A 3\" blast in the centre of the table scatters D6\" every Start of Turn. Anything it moves over or that moves through it is at −1 Weapon Skill and Ballistic Skill, minimum 1, until the next Start of Turn."],
      ["Freezing Winds", "At the start of each of your turns roll a D6 for each of your units. On a 1 it must pass a Leadership test or do nothing that turn but compulsory moves."],
    ],
  },
  wilderness: {
    name: "Wilderness Terrain",
    page: 40,
    when: "Roll a D6 when a unit ends its move in a natural terrain feature, or deploys in one, to find out what is in there.",
    rolls: [
      ["Briar Patch", "Difficult terrain — but dangerous terrain to anything that marches, charges, flees or pursues through it."],
      ["Defensive Position", "A unit in it counts as defending a linear obstacle, and anything that charges a unit in it becomes Disrupted."],
      ["Toxic Spores", "Every model ending its move wholly inside must pass a Toughness test or lose a Wound."],
      ["Lingering Magic", "Units within it have Magic Resistance (1)."],
      ["Healing Herbs", "One model in the feature — not in combat, not fleeing, not Stupid — regains a lost Wound, now and at each Start of Turn."],
      ["Troll's Lair", "An Enraged Troll is in there, and it has effectively charged the unit that disturbed it. Fight a round at once. If the unit wins the Troll is removed; if the Troll wins it stays and guards the place."],
    ],
  },
  chaos: {
    name: "The Chaos of War",
    page: 41,
    when: "From their second turn, whoever took the first turn rolls a D6 at the start of each of their turns. If it is equal to or under the turn number, their opponent rolls on the table — re-rolling anything that has come up already.",
    rolls: [
      ["Aetheric Instability", "Any natural double 1, 2 or 3 on a Casting roll is a miscast; any natural double 4, 5 or 6 is a perfect invocation."],
      ["Misplaced Resources", "A lost baggage cart arrives: scatter from the centre of the table to the edge. Roll off — the winner owns it and must get it away, the loser must destroy it."],
      ["Dwindling Ammunition", "Missile weapons can only be fired every other turn. Shoot on your first turn and that weapon is silent until your third."],
      ["Treasures of the Backcountry", "For the rest of the game treasure troves are worth 20 victory points and strategic landmarks 50."],
      ["Drawn-out Conflict", "A prolonged battle of attrition: the game runs six rounds rather than the usual five — unless one side concedes first, or you reach the time limit you agreed."],
      ["Wandering Mercenaries", "Ten Wandering Mercenaries offer their services. Roll off; the winner gains the unit, arriving from any table edge outside a deployment zone. On a tie both players get one. Worth 50 points for victory points."],
    ],
  },
};

let HAPPENING_OF_BIOME = {
  forest: "wilderness",
  marsh: "wilderness",
  mountain: "wilderness",
  pass: "wilderness",
  tundra: "weather",
  "chaos-waste": "weather",
  "arid-hills": "weather",
  farmland: "chaos",
};

/* Who moves first. The book rolls off for this; the Companion's own
   scenarios override it whenever the story says who was ready and who
   was caught, which is what we do here. The motive already knows. */
let FIRST_TURN = {
  "property-damage": { who: "attackers", why: "they chose the moment" },
  "conquer-new-lands": { who: "attackers", why: "the march was theirs to time" },
  "nowhere-to-run": { who: "cornered", why: "desperate men do not wait" },
  "border-dispute": { who: "claimant", why: "they were standing on it first" },
  "access-rights": { who: "roll", why: "neither of you expected the other" },
  "lost-riches": { who: "roll", why: "neither of you expected the other" },
};

/* "All games of Battle March last for five rounds, until one side
   concedes, or until the agreed time limit is reached" — Companion
   p27. But a Battle March is fought up to 750 points, and the campaign
   climbs past that: above it the armies are fighting an ordinary
   Warhammer battle, which runs for six rounds at a fixed length.
   Every game here is a fixed-length game — a campaign cannot have
   somebody rolling at the end of the fifth round to see whether the
   province changes hands. Drawn-out Conflict still adds one. */
let BATTLE_MARCH_ROUNDS = 5;
let STANDARD_ROUNDS = 6;
const roundsFor = (muster) =>
  (muster || 0) > BATTLE_MARCH_MAX ? STANDARD_ROUNDS : BATTLE_MARCH_ROUNDS;

/* What is actually being fought over. The book rolls a D6 for this
   before deployment; we take it from the region instead, so a place
   always has the same prize in it and Black Fire Pass is still Black
   Fire Pass the fourth time somebody marches into it. */
const hashOf = (s) => {
  let h = 2166136261;
  for (let i = 0; i < (s || "").length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
};

/* The opening draft. Everyone picks the ground they start on, one at a
   time, in an order drawn at random; the pick places the army and
   founds the capital. It is the only part of the campaign played in the
   open, because sealed picks would let two generals choose the same
   province and there is no way to settle that which is not arbitrary. */
const draftOrder = (generals, seed) => {
  const ids = (generals || []).map((g) => g.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = hashOf(`draft:${seed}:${i}`) % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
};
const draftTurn = (draft) =>
  !draft || !draft.order || draft.index >= draft.order.length
    ? null
    : draft.order[draft.index];
const draftLeft = (draft) =>
  !draft || !draft.order ? 0 : Math.max(0, draft.order.length - draft.index);
let LANDMARK_PROPS = [
  { name: "Magic in the Air", effect: "The landmark and everything within 6\" of it has Magic Resistance (−2)." },
  { name: "Righteous Zeal", effect: "Units wholly within 6\" of the landmark have Frenzy." },
  { name: "We're Not Leaving", effect: "Units wholly within 6\" of the landmark are Stubborn." },
];
const objectiveFor = (regionId) => {
  const h = hashOf(regionId || "road");
  const r = h % 6;                       // stands in for the D6
  if (r < 2) return { kind: "troves", n: 2, name: "Two treasure troves", note: "Worth 10 victory points each, to whoever holds them at the end of their turn." };
  if (r < 4) return { kind: "troves", n: 3, name: "Three treasure troves", note: "Worth 10 victory points each, to whoever holds them at the end of their turn." };
  const prop = LANDMARK_PROPS[Math.floor(h / 6) % 3];
  return { kind: "landmark", n: 1, name: "One strategic landmark", prop, note: "Worth 25 victory points at the end of each turn to whoever holds it." };
};

/* A table the book rolls once before the battle, rolled here instead.
   The seed is the battle itself, so every player's screen and every
   reload show the same weather — the alternative is two people
   reading different rules off the same briefing. */
const rolledOnce = (table, seed) => {
  if (!table || !table.once) return null;
  const n = (hashOf(`weather:${seed}`) % 6) + 1;
  const [name, effect] = table.rolls[n - 1];
  return { n, name, effect };
};

const scenarioFor = (b, muster, round = 1, c = null) => {
  if (!b || !b.motive || !MOTIVES[b.motive.key]) return null;
  const m = b.motive;
  const biome = b.region ? BIOME_OF[b.region] : null;
  /* The country decides the ground for a duel. Three or more armies
     decide it between them: no two-zone map can seat them, and which
     biome it is matters less than finding everyone a corner. */
  const sides = (b.generals || []).length;
  const dep =
    sides >= 5 ? "melee"
    : sides === 4 ? "four-quarters"
    : sides === 3 ? "three-roads"
    : m.road ? "meeting-engagement"
    : DEPLOYMENT_OF_BIOME[biome] || "pitched-battle";
  const hap = m.road ? "chaos" : HAPPENING_OF_BIOME[biome] || "chaos";
  const ft = FIRST_TURN[m.key] || FIRST_TURN["lost-riches"];
  /* Whoever the motive points at, if they are actually in this fight. */
  const pick =
    ft.who === "attackers" ? m.attackers || []
    : ft.who === "cornered" ? m.cornered || []
    : ft.who === "claimant" ? [m.claimant].filter(Boolean)
    : [];
  /* Only a distinction if it picks out some and not all of them: two
     armies that both marched in have no claim on the first turn over
     each other, so that falls back to a roll like any other surprise. */
  const first = pick.filter((id) => (m.generals || []).includes(id));
  const decisive = first.length > 0 && first.length < (m.generals || []).length;
  const musters = Object.fromEntries(
    (b.generals || []).map((gid) => [gid, c ? musterFor(c, gid) : muster])
  );
  /* The battle, not the ground. Seeded on the province alone, Praag
     fought in the first round and in the twelfth under exactly the same
     weather, for the whole campaign — the table says a roll stands for
     the game it was rolled in, not for ever. */
  const boonSeed = `${b.region || `road:${b.road}`}:${round}`;
  return {
    motive: MOTIVES[m.key],
    /* Property Damage reads differently when somebody brought a siege
       train, so the briefing has to know. */
    siege: !!m.siege && m.key === "property-damage",
    deployKey: dep,
    objective: objectiveFor(b.region),
    deployment: DEPLOYMENTS[dep],
    /* What each side actually brings. Everyone starts at the campaign
       muster; campaign points buy a general above it for one battle,
       so the two sides need not be level. */
    musters: musters,
    /* What the smaller armies are owed for giving away the points. */
    boons: Object.fromEntries(
      (b.generals || []).map((gid) => [gid, boonsFor(musters, gid, boonSeed)])
    ),
    season: seasonOf(round),
    seasonRule: seasonRule(round),
    seasonBattle: seasonBattle(round, b.region || null),
    climate: b.region ? climateOf(b.region) : "temperate",
    date: dateLabel(round),
    happening: HAPPENINGS[hap],
    rolled: rolledOnce(HAPPENINGS[hap], boonSeed),
    rounds: roundsFor(muster),
    points: muster,
    table: tableFor(muster),
    format: formatFor(muster),
    first: decisive ? first : null,  // null means roll for it
    firstWhy: decisive ? ft.why : ft.who === "roll" ? ft.why : "neither of you came on the other unawares",
  };
};

/* ---- the favour of Athel Loren --------------------------------------
   The Wood Elves' own track. Athel Loren tolerates its elves rather
   than belongs to them, and what it watches is not whether they win
   but what kind of country they are taking. Hold the wild places and
   the forest stirs and sends its own to fight beside you; go
   conquering across tilled fields and it withdraws, until there is
   nothing in your army but elves.

   Every other faction's track will reward a thing a player does in a
   battle. This one rewards where they choose to stand, which makes a
   Wood Elf the only general on the board with a wrong kind of ground. */
const isWoodElf = (g) => !!g && /wood\s*el[fv]/i.test(g.faction || "");

/* What the forest makes of a province. It loves the wild places —
   wood, mire and the dry hills nothing has ever ploughed — has no use
   for tilled fields or blighted ones, and no opinion at all about
   rock and ice. */
let FAVOUR_GROUND = {
  forest: 1,
  marsh: 1,
  "arid-hills": 1,
  farmland: -1,
  "chaos-waste": -1,
};

/* Two of the dry-hill provinces are too wide, too far south and too
   bare for Athel Loren to have a view on them. They are named here
   rather than given a ground of their own, which would change the
   terrain their battles are fought over. */
let FAVOUR_LAND = {
  "t-the-badlands": 0,
  "t-estalia": 0,
};

/* Seven moods, and the forest changes its mind by one step a round, so
   a Wood Elf can feel it turning and has time to answer. */
let FAVOUR_STEPS = [
  /* Nothing here asks a general to field a model he does not own.
     The forest is terrain, and terrain is what the favour moves: woods
     appear, shift, shelter or turn on him, and his bows and his feet
     feel it. Phil's muster is elves to the last man. */
  { n: 3, name: "The Forest Marches", table: "After terrain is placed and before anyone deploys, move every wood on the table up to 6 inches, so long as none finishes in a deployment zone or on top of another feature. For the rest of the battle every wood is open ground to your units and dangerous terrain to your enemy\u2019s." },
  { n: 2, name: "The Wild Hunt Stirs", table: "Your units wholly within a wood cannot be chosen as the target of shooting at all, not merely given cover. Your own bows ignore cover for the whole battle." },
  { n: 1, name: "Watched Kindly", table: "Once terrain is placed, add one more wood anywhere outside a deployment zone. One unit of yours may begin the battle inside any wood on the table, wherever it stands." },
  { n: 0, name: "The Forest Is Silent", table: "Athel Loren is neither with you nor against you. Nothing changes." },
  { n: -1, name: "Branches Turn", table: "You place no woods when terrain is set, and no unit of yours may claim cover from a wood for the whole battle. What grows here does not grow for you." },
  { n: -2, name: "The Wood Withdraws", table: "Every wood is difficult terrain to your units as much as to anyone else\u2019s, and for this battle your units lose Move Through Cover. The paths have closed." },
  { n: -3, name: "Forsaken", table: "Every wood is dangerous terrain to your units. Any unit of yours that begins your turn within 3 inches of a wood is \u22121 Leadership, and none of your units may claim cover from a wood at all." },
];
let FAVOUR_MIN = -3;
let FAVOUR_MAX = 3;
const favourStep = (n) => FAVOUR_STEPS.find((s) => s.n === n) || FAVOUR_STEPS[3];
const favourOf = (c, gid) => {
  const v = ((c && c.favour) || {})[gid];
  return Number.isFinite(v) ? Math.max(FAVOUR_MIN, Math.min(FAVOUR_MAX, v)) : 0;
};

/* Which way the forest leans this round, from the ground held. The
   sign is all that matters: the mood moves a step, not a number, so a
   sprawling empire of fields is no worse than a small one — it is the
   kind of ground that counts, not the acreage. */
/* What the forest counts a single province as, by name, so a player
   can look at any territory and know which way it pulls without
   working it out from the ground type. */
const favourValue = (tid) => {
  const named = FAVOUR_LAND[tid];
  return Number.isFinite(named) ? named : FAVOUR_GROUND[BIOME_OF[tid]] || 0;
};
const landClass = (tid) => {
  const v = favourValue(tid);
  if (v > 0) return "The Wild";
  if (v < 0) return BIOME_OF[tid] === "chaos-waste" ? "Blighted Land" : "Tilled Land";
  return null;
};

const favourLean = (ownership, gid) => {
  let n = 0;
  for (const [tid, owner] of Object.entries(ownership || {})) {
    if (owner !== gid) continue;
    n += favourValue(tid);
  }
  return n === 0 ? 0 : n > 0 ? 1 : -1;
};

/* ---- Full Tilt ------------------------------------------------------
   The Bretonnian track. When there are no wars to keep them occupied,
   the knights of Bretonnia hold tourneys, so an army standing still in
   its own country holds one instead of letting the camp rot — and what
   its knights win or lose at the tilt stays with them for good.

   The jousting rules are Games Workshop's Full Tilt, a free download.
   What is here is the machinery to play it: the wording of the virtues
   and ploys is ours, and the numbers are theirs. */
const isBretonnian = (g) => !!g && /bretonn/i.test(g.faction || "");

/* Dealt one per knight from a deck of eight, in secret. */
let VIRTUES = [
  { n: 1, name: "Devotion", note: "Begins with three of the Lady's favours rather than rolling for them." },
  { n: 2, name: "Discipline", note: "Hours in the tiltyard: never has to test to stay in the saddle." },
  { n: 3, name: "Impetuous Knight", note: "Spurs on regardless of the ploy, and always strikes first." },
  { n: 4, name: "Knightly Ardour", note: "Enters the lists with such vigour that the first pass wounds on a 3+." },
  { n: 5, name: "Noble Disdain", note: "Shrugs off the first wound entirely, with a great show of indifference." },
  { n: 6, name: "Purity", note: "May never swipe or dodge, but such faith re-rolls a failed save." },
  { n: 7, name: "Valour", note: "A favourite of the crowd, and begins with D3+1 of the Lady's favours." },
  { n: 8, name: "Jousting Virtue", note: "The lance never misses. Only one Noble Knight in a team may carry it." },
];

/* Chosen in secret each pass and revealed together. The number is also
   the order of striking: lower goes first. */
let PLOYS = [
  { n: 1, name: "Aim for Shield", act: "aims for the shield", note: "Everything behind the strike. Hits on 4+, wounds on 4+." },
  { n: 2, name: "Aim for Helm", act: "aims for the helm", note: "Hard to find, but it tells. Hits on 4+, wounds on 3+." },
  { n: 3, name: "Aim for Crest", act: "levels at the crest", note: "Dishonour them. Hits on 5+, and a 4+ takes the crest off for two lances. Once a joust." },
  { n: 4, name: "Swipe", act: "winds up a swipe", note: "Not considered honourable. Hits on 3+, but slow with it." },
  { n: 5, name: "Dodge", act: "sits back to dodge", note: "No honour at all. You do not strike, and they hit you only on a 6+." },
];

const d6 = () => 1 + Math.floor(Math.random() * 6);
const d3 = () => 1 + Math.floor(Math.random() * 3);

/* Shuffle a deck of eight and deal three, so no team carries the same
   virtue twice and only one knight can hold the Jousting Virtue. */
const dealVirtues = () => {
  const deck = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3);
};

const makeKnight = (name, virtue) => ({
  name,
  virtue,
  favours: virtue === 1 ? 3 : virtue === 7 ? d3() + 1 : d3(),
  wounds: 0,
  out: false,
});

/* One knight's strike in a pass. Returns what happened and what it
   cost, so the tilt yard can narrate it rather than just score it.

   Favours are the Lady's, and spent greedily: a failed roll that still
   matters is re-rolled while any remain, taking the second result
   whatever it is, as the rules require. The knight's own choice in all
   this is the ploy; the favours look after themselves. */
const strike = (me, them, ploy, firstPass, spend) => {
  const out = { lances: 0, wound: false, unhorsed: false, log: [] };
  if (ploy === 5) { out.log.push(`${me.name} dodges, and does not strike.`); return out; }

  const theirDodge = them.ploy === 5;
  const auto = me.virtue === 8;
  /* A knight entitled to an automatic hit must still find a dodging
     opponent, and that is the one thing the lance cannot be sure of. */
  const need = theirDodge ? (auto ? 3 : 6) : ploy === 3 ? 5 : ploy === 4 ? 3 : 4;

  let hit = auto && !theirDodge;
  if (!hit) {
    let r = d6();
    if (r < need && spend(me)) { out.log.push(`${me.name} calls upon the Lady.`); r = d6(); }
    hit = r >= need;
    out.log.push(`${me.name} ${hit ? "finds the mark" : "misses"} (${r}, needing ${need}+).`);
  } else {
    out.log.push(`${me.name}'s lance cannot miss.`);
  }
  if (!hit) return out;

  /* Striking the crest is its own thing: no wound, but two lances. */
  if (ploy === 3) {
    let r = d6();
    if (r < 4 && spend(me)) { out.log.push(`${me.name} calls upon the Lady.`); r = d6(); }
    if (r >= 4) {
      out.crest = true;
      out.lances = 2;
      out.log.push(`${me.name} takes the crest clean off — worth two lances.`);
    } else {
      out.log.push(`The crest holds (${r}, needing 4+).`);
    }
    return out;
  }

  const woundOn = ploy === 2 ? 3 : firstPass && me.virtue === 4 ? 3 : 4;
  let w = d6();
  if (w < woundOn && spend(me)) { out.log.push(`${me.name} calls upon the Lady.`); w = d6(); }
  if (w < woundOn) {
    out.log.push(`The lance glances away (${w}, needing ${woundOn}+).`);
    return out;
  }

  /* A lance counts as broken on a hit that would wound, saved or not. */
  out.lances = 1;
  out.log.push(`A lance shatters on ${them.name} (${w}, needing ${woundOn}+).`);

  let s = d6();
  if (s < 4 && them.virtue === 6) { out.log.push(`${them.name}'s faith turns the point aside.`); s = d6(); }
  if (s < 4 && spend(them)) { out.log.push(`${them.name} calls upon the Lady.`); s = d6(); }
  if (s >= 4) { out.log.push(`${them.name} turns it aside (${s}).`); return out; }

  if (them.virtue === 5 && them.wounds === 0 && !them.disdained) {
    them.disdained = true;
    out.log.push(`${them.name} shrugs the blow off as though it were nothing.`);
    return out;
  }

  out.wound = true;
  out.log.push(`${them.name} is wounded.`);

  /* The first wound puts a knight in danger of the ground, and the
     ground at a gallop is worse than the lance. */
  if (them.wounds === 0) {
    if (them.virtue === 2) {
      out.log.push(`${them.name} keeps the saddle without needing to try.`);
    } else {
      let u = d6();
      if (u < 4 && spend(them)) { out.log.push(`${them.name} calls upon the Lady.`); u = d6(); }
      if (u < 4) {
        out.unhorsed = true;
        out.log.push(`${them.name} goes down at full gallop and is carried from the field.`);
      } else {
        out.log.push(`${them.name} reels but holds on (${u}).`);
      }
    }
  }
  return out;
};

/* Which ploys a knight may choose. Purity forbids the two dishonest
   ones, and the crest can only be struck off once in a joust. */
const ploysFor = (k, crestGone) =>
  PLOYS.filter((p) => !(k.virtue === 6 && (p.n === 4 || p.n === 5)) && !(p.n === 3 && crestGone));

/* The rival dukedom picks honourably and without much cunning: mostly
   the shield and the helm, the crest when the chance is there, and
   rarely anything it would be ashamed of. */
const rivalPloy = (k, crestGone) => {
  const open = ploysFor(k, crestGone);
  const weight = (n) => (n === 1 ? 4 : n === 2 ? 4 : n === 3 ? 3 : n === 4 ? 2 : 1);
  const total = open.reduce((s, p) => s + weight(p.n), 0);
  let r = Math.random() * total;
  for (const p of open) { r -= weight(p.n); if (r <= 0) return p.n; }
  return open[0].n;
};

/* One pass of a joust: both lances are levelled, the ploys are turned
   over, and whoever the ploys say goes first goes first. */
const resolvePass = (t, myPloy) => {
  const j = t.jousts[t.j];
  const me = { ...t.mine[t.j] };
  const them = { ...t.theirs[t.j] };
  const theirPloy = rivalPloy(them, j.crestGone.theirs);
  me.ploy = myPloy;
  them.ploy = theirPloy;

  const spend = (k) => (k.favours > 0 ? (k.favours--, true) : false);
  const log = [
    `Pass ${t.pass + 1}. ${me.name} ${PLOYS[myPloy - 1].act}; ${them.name} ${PLOYS[theirPloy - 1].act}.`,
  ];

  /* Impetuous spurs on whatever the ploys say. If both are impetuous,
     or both chose alike, it comes down to a roll as it would. */
  const imp = (k) => k.virtue === 3;
  let mineFirst;
  if (imp(me) !== imp(them)) mineFirst = imp(me);
  else if (myPloy !== theirPloy) mineFirst = myPloy < theirPloy;
  else mineFirst = d6() >= 4;

  const order = mineFirst ? [[me, them, true], [them, me, false]] : [[them, me, false], [me, them, true]];
  const lances = { ...j.lances };

  for (const [a, b, isMine] of order) {
    if (a.out || b.out) continue;
    const r = strike(a, b, a.ploy, t.pass === 0, spend);
    log.push(...r.log);
    if (r.crest) (isMine ? (j.crestGone.mine = true) : (j.crestGone.theirs = true));
    if (r.lances) lances[isMine ? "mine" : "theirs"] += r.lances;
    if (r.wound) b.wounds += 1;
    if (r.unhorsed) { b.wounds = 2; b.out = true; }
    if (b.wounds >= 2) b.out = true;
  }

  const mine = [...t.mine]; mine[t.j] = me;
  const theirs = [...t.theirs]; theirs[t.j] = them;
  const jousts = [...t.jousts];

  /* An unhorsing takes the joust outright; otherwise three passes and
     the broken lances decide it. */
  let winner = null, done = false;
  if (me.out && them.out) { winner = "draw"; done = true; }
  else if (them.out) { winner = "mine"; done = true; }
  else if (me.out) { winner = "theirs"; done = true; }
  else if (t.pass >= 2) {
    done = true;
    winner = lances.mine > lances.theirs ? "mine" : lances.theirs > lances.mine ? "theirs" : "draw";
  }
  if (done) {
    const hi = Math.max(lances.mine, lances.theirs), lo = Math.min(lances.mine, lances.theirs);
    const score = (a, b) => `${a} lance${a === 1 ? "" : "s"} to ${b}`;
    log.push(
      winner === "draw"
        ? `The joust is drawn, ${score(lances.mine, lances.theirs)}.`
        : `${winner === "mine" ? me.name : them.name} takes the joust, ${score(hi, lo)}.`
    );
  }
  jousts[t.j] = { ...j, lances, winner, done };

  const lastJoust = t.j >= 2;
  const next = {
    ...t, mine, theirs, jousts,
    j: done && !lastJoust ? t.j + 1 : t.j,
    pass: done ? 0 : t.pass + 1,
    log: [...t.log, ...log],
    done: done && lastJoust,
  };
  if (next.done) {
    const won = jousts.filter((x) => x.winner === "mine").length;
    const lost = jousts.filter((x) => x.winner === "theirs").length;
    next.result = won > lost ? "win" : lost > won ? "loss" : "draw";
    next.outcome = tourneyOutcome(next);
  }
  return next;
};

/* What a knight carries away from the lists. Honour and disgrace are
   the same coin: a name, and one small permanent change to a character
   in the army. Nothing here is a re-roll — a thing you spend once and
   forget is not a reputation.

   They are rolled rather than chosen, so a tourney is a risk taken and
   not a shopping trip, and so that the same knight does not end the
   campaign with the same three honours every time. */
let HONOURS = [
  { n: 1, name: "Favoured of the Lady", effect: "+1 Leadership." },
  { n: 2, name: "Champion of the Lists", effect: "+1 Weapon Skill." },
  { n: 3, name: "Spurs of the Tourney Ground", effect: "+1 Initiative." },
  { n: 4, name: "The Gilded Harness", effect: "+1 to armour value. The duke's own armourers saw to it." },
  { n: 5, name: "Acclaim Across the Dukedoms", effect: "May carry 10 points of magic items beyond what the list allows." },
  { n: 6, name: "The Unbroken Lance", effect: "+1 Strength on any turn this character charges." },
];
let DISGRACES = [
  { n: 1, name: "Shamed in the Lists", effect: "−1 Leadership." },
  { n: 2, name: "Unhorsed Before the Court", effect: "−1 Weapon Skill." },
  { n: 3, name: "An Old Injury", effect: "−1 Initiative." },
  { n: 4, name: "A Cracked Harness", effect: "−1 to armour value, and no armourer will touch it." },
  { n: 5, name: "The Duke's Displeasure", effect: "May carry 10 points fewer of magic items than the list allows." },
  { n: 6, name: "Whispers at Court", effect: "May not be the army's General while any other character could be." },
];
let HONOUR_CAP = 3;

const RIVAL_HOUSES = [
  "Montfort", "Quenelles", "Bastonne", "Lyonesse", "Couronne", "Parravon",
  "Bordeleaux", "Artois", "Carcassonne", "Aquitaine", "Gisoreux", "Brionne",
];
const KNIGHT_FIRST = [
  "Agravain", "Bohemond", "Calard", "Денис", "Edouard", "Foucaud", "Gaubert",
  "Huebald", "Jourdain", "Lambert", "Maldred", "Odo", "Perrin", "Raimond",
  "Sauvage", "Tancred", "Valmir", "Yvain", "Armand", "Girard", "Thierry", "Reynard",
].filter((n) => /^[A-Za-z]/.test(n));
const KNIGHT_OF = [
  "the Blue Vale", "Ash Ford", "Thornmere", "the Grey Marches", "Rosaile",
  "Beauclair", "the Silver Lake", "Hartwood", "Vellaine", "the Long Weir",
  "Sablemont", "the Nine Oaks", "Castelmaine", "the Fallow Reach",
];
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
const knightName = (used) => {
  for (let i = 0; i < 40; i++) {
    const n = `${pick(KNIGHT_FIRST)} of ${pick(KNIGHT_OF)}`;
    if (!used.has(n)) { used.add(n); return n; }
  }
  return `${pick(KNIGHT_FIRST)} the Younger`;
};

/* Who may ride in the lists.

   There is no "knight" troop type to test against — a Bretonnian
   character is RI or HCa like anyone else. What actually makes one a
   knight is his Vow: the Knight's Vow, the Grail Vow, the Exile's Vow.
   A damsel, a prophetess and a sergeant-at-arms have no vow and do not
   ride, which is also how the setting reads it. */
const KNIGHTLY_VOW = /\bvow\b/i;
const isKnightly = (u) =>
  !!u && u.cat === "character" &&
  (u.rules || []).some((r) => KNIGHTLY_VOW.test((r && r.name) || ""));

/* At most three ride for you, and every one of them has to be a knight
   you actually put on the roster. Seats used to be padded out with
   invented household knights, which meant the court could raise a
   knight who was in no army at all. Field fewer and fewer ride. */
let RETINUE_MAX = 3;
const ensureRetinue = (list, eligibleIds) => {
  const kept = (list || []).filter((k) => k && k.unitId);
  const bound = eligibleIds
    ? kept.filter((k) => eligibleIds.includes(k.unitId))
    : kept;
  return bound.slice(0, RETINUE_MAX);
};

const newTourney = (generalId, region, retinue, eligibleIds) => {
  const used = new Set();
  const roster = ensureRetinue(retinue, eligibleIds);
  const n = roster.length;
  const mine = dealVirtues().slice(0, n).map((v, i) => ({
    ...makeKnight(roster[i].name, v),
    id: roster[i].id,
    honours: roster[i].honours || [],
    disgraces: roster[i].disgraces || [],
  }));
  /* The rival house sends as many as you do. A day of three jousts
     against an army that can field one knight would be a formality
     rather than a contest. */
  const team = () => dealVirtues().slice(0, n).map((v) => makeKnight(knightName(used), v));
  return {
    generalId,
    region,
    house: pick(RIVAL_HOUSES),
    roster,
    mine,
    theirs: team(),
    jousts: Array.from({ length: n }, () => ({ lances: { mine: 0, theirs: 0 }, crestGone: { mine: false, theirs: false }, winner: null, done: false })),
    j: 0,
    pass: 0,
    log: [],
    done: false,
    result: null,
    outcome: null,
  };
};

/* How well a knight rode: the joust first, then lances, and a knight
   carried from the field below one who stayed up. Used only to pick
   which of the three the honour or the disgrace lands on. */
const knightScore = (t, i) => {
  const j = t.jousts[i];
  const w = j.winner === "mine" ? 2 : j.winner === "draw" ? 1 : 0;
  return w * 100 + j.lances.mine - (t.mine[i].out ? 10 : 0);
};

/* What the day comes to. It happens to one knight: the one who rode
   best on a win, the one who rode worst on a loss. A draw is a draw.

   The best knight sheds a mark if he is carrying one and is raised if
   he is not, so a disgrace is something you ride back from — but only
   the knight who earned the day gets the benefit of it, which keeps
   honours and disgraces in rough balance over a campaign rather than
   letting one bad knight soak up every win the army manages.

   Both are capped. A knight can only be raised so far, and the court
   can only think so little of him. */
let DISGRACE_CAP = 3;
const tourneyOutcome = (t) => {
  const order = t.mine.map((_, i) => i).sort((a, b) => knightScore(t, b) - knightScore(t, a));

  if (t.result === "draw") return { kind: "none" };

  if (t.result === "win") {
    const best = order[0];
    const held = t.mine[best].disgraces || [];
    if (held.length) return { kind: "redeem", knight: best, mark: held[held.length - 1] };
    if ((t.mine[best].honours || []).length >= HONOUR_CAP) return { kind: "none", full: true };
    return { kind: "honour", knight: best, mark: 1 + Math.floor(Math.random() * HONOURS.length) };
  }

  /* The worst of the day wears it, unless the court has already said
     all it can about him, in which case it falls on the next worst. */
  const taker = [...order].reverse().find((i) => (t.mine[i].disgraces || []).length < DISGRACE_CAP);
  if (taker === undefined) return { kind: "none", sunk: true };
  return { kind: "disgrace", knight: taker, mark: 1 + Math.floor(Math.random() * DISGRACES.length) };
};

/* ---- Da Biggest an' Da Best -----------------------------------------
   The Greenskin track, and the exact opposite of Bretonnia's. An Orc
   gets bigger by fighting, so a Warboss grows with every battle his
   army has, won or lost — a good scrap is a good scrap.

   The jeopardy is not the enemy, it is the tribe. A boss who stops
   fighting has lads with nothing to do and time to think about who is
   really in charge, and the bigger he has got the better a prize his
   job looks. So the growth and the danger run off the same thing: keep
   fighting and you keep growing, stop and somebody comes for you. */
const isGreenskin = (g) => !!g && /(orc|goblin|greenskin)/i.test(g.faction || "");

/* Cumulative: a boss at the top has everything below him as well. */
let WAAAGH_TIERS = [
  { at: 0, name: "Just Anuvver Boss", gain: null },
  { at: 3, name: "Gettin' a Reputation", gain: "+1 Leadership. The lads have started listening." },
  { at: 6, name: "Big an' Mean", gain: "+1 Strength." },
  { at: 9, name: "Dead 'Ard", gain: "+1 Wound." },
  { at: 12, name: "Da Biggest an' Da Best", gain: "+1 Attack." },
];
let WAAAGH_MAX = 14;
const tierIndex = (size) => {
  let i = 0;
  WAAAGH_TIERS.forEach((t, k) => { if (size >= t.at) i = k; });
  return i;
};
const waaaghOf = (c, gid) => {
  const w = ((c && c.waaagh) || {})[gid] || {};
  return {
    size: Math.max(0, Math.min(WAAAGH_MAX, Number.isFinite(w.size) ? w.size : 0)),
    boss: w.boss || null,
    unitId: w.unitId || null,
    restless: Number.isFinite(w.restless) ? w.restless : 0,
  };
};

const ORC_NAMES = [
  "Gurzag", "Morglum", "Uzgob", "Grimgor", "Throgg", "Azhag", "Dregg", "Krusha",
  "Snagga", "Borgut", "Wazzok", "Ugrok", "Gnashrak", "Skabnoze", "Zarkrag", "Hakka",
];
const ORC_EPITHETS = [
  "da Basher", "Skullsplitta", "Iron-Gob", "da Mangler", "Bonebreaka", "Three-Teef",
  "da Stomper", "Red-Eye", "Choppaface", "da Loud", "Git-Grinda", "Bigfist",
];
const orcName = () => `${pick(ORC_NAMES)} ${pick(ORC_EPITHETS)}`;

/* A boss who stops fighting gets challenged. Two rounds without a
   scrap is long enough for the idea to occur to somebody, and a boss
   worth challenging has to be worth the trouble. */
let CHALLENGE_AFTER = 2;
let CHALLENGE_FROM_SIZE = 3;
/* Settling a challenge settles nothing: the lads are still bored, and
   the next one who fancies it is bolder than the last. Only an actual
   battle puts the counter back to nothing, which is the whole point —
   there is no way to hold the job except to keep finding fights. */
let RESTLESS_CAP = 6;
let DEPOSED_SIZE = 3;
let SEND_OFF_COST = 3;

/* The scrap. The boss brings what he has grown into; the challenger
   brings how long the lads have been standing about. Ties go to the
   boss, because he is already holding the stick. */
const settleChallenge = (size, restless, fight) => {
  if (!fight) {
    return {
      fought: false,
      kept: true,
      size: Math.max(0, size - SEND_OFF_COST),
      log: [`The boyz are sent off to find their own fights, and they take a good few of the lads with them.`],
    };
  }
  const bossRoll = d6(), bossBonus = tierIndex(size);
  const rivalRoll = d6(), rivalBonus = restless;
  const boss = bossRoll + bossBonus, rival = rivalRoll + rivalBonus;
  const kept = boss >= rival;
  return {
    fought: true,
    kept,
    size: kept ? Math.min(WAAAGH_MAX, size + 1) : DEPOSED_SIZE,
    log: [
      `The boss swings: ${bossRoll}${bossBonus ? ` and ${bossBonus} for being that big` : ""} — ${boss}.`,
      `The challenger swings: ${rivalRoll}${rivalBonus ? ` and ${rivalBonus} for how bored the lads are` : ""} — ${rival}.`,
      kept
        ? `The boss puts him down in front of everybody, and gets a bit bigger on the strength of it.`
        : `The boss goes down, and does not get up. There is a new boss.`,
    ],
  };
};

/* ---- the Roll of Honour ---------------------------------------------
   The High Elf track. Where a Chaos champion is given gifts at random
   and an Orc simply grows, a prince of Ulthuan says beforehand what he
   intends to do, in front of everybody, and is held to it. Nothing is
   rolled on the way in; the only question is whether he does it.

   Every deed is checked against the tally that gets filled in after
   the game anyway — units slain, units lost, the warlord felled,
   standards taken, who won — so nobody has to adjudicate anything and
   there is nothing new to write down.

   It mirrors the tourney deliberately. An achieved deed is inscribed
   and cannot be claimed twice; a broken word is a small permanent
   mark, rolled, capped, and struck off by a later deed if the prince
   declares it to that purpose instead of to his own glory. */
const isHighElf = (g) => !!g && /high elf|high elves/i.test(g.faction || "");

/* The tally's own num() lives inside the component; the deeds are
   checked out here, so they need their own. */
const tnum = (v) => (v === "" || v === null || v === undefined ? 0 : Number(v) || 0);

let DEEDS = [
  {
    n: 1,
    name: "Cut off the head!",
    says: "I will bring down the one who leads them.",
    needs: "Fell the General.",
    gain: "+1 Weapon Skill.",
    met: (l) => !!l.warlord,
  },
  {
    /* Was "Burn their banners! — take two standards in a single game",
       which asked for something most armies do not carry: of the five
       a prince can meet, three field no standard at all and one
       fields a single standard. It was unmeetable against four
       opponents in five, and a deed is spent for good once it is
       named. A margin of victory is on the sheet whoever he fights. */
    n: 2,
    name: "Let none doubt it!",
    says: "They will not merely lose. They will know that they were beaten.",
    needs: "Win with at least twice the victory points of every other army.",
    gain: "+1 Wound.",
    met: (l, ctx) => ctx.won && tnum(l.vp) > 0 && tnum(l.vp) >= 2 * tnum(ctx.foeVp),
  },
  {
    n: 3,
    name: "Show them our skill!",
    says: "I will win this, and I will bring them home.",
    needs: "Win a game having lost no more than two units.",
    gain: "+1 Leadership.",
    met: (l, ctx) => ctx.won && tnum(l.lost) <= 2,
  },
  {
    /* Five units was more than some armies bring at all. Half of what
       stands in front of him asks the same of a prince whoever he
       faces: two of Alex's three, four of Jonny's seven. */
    n: 4,
    name: "Drive them back!",
    says: "I will break half their army before the day is out.",
    needs: "Slay half the enemy\u2019s units, rounding up, in a single game.",
    gain: "+1 Attack.",
    met: (l, ctx) => {
      const foe = tnum(ctx.foeUnits);
      /* Nobody has typed a list in? Fall back to the old flat bar
         rather than giving the deed away for nothing. */
      return tnum(l.slain) >= (foe > 0 ? Math.ceil(foe / 2) : 3);
    },
  },
  {
    n: 5,
    name: "Bring honour to Ulthuan!",
    says: "This one has beaten me before. Not again.",
    needs: "Beat someone who has beaten you before.",
    gain: "+1 Initiative.",
    met: (l, ctx) => ctx.won && ctx.repaid,
  },
  {
    n: 6,
    name: "The Lion roars!",
    says: "Not one of mine will fall.",
    needs: "Win a game without losing any units.",
    gain: "+1 to armour value.",
    met: (l, ctx) => ctx.won && tnum(l.lost) === 0,
  },
];

let BROKEN_WORDS = [
  { n: 1, name: "A Promise Unkept", effect: "−1 Leadership." },
  { n: 2, name: "The Court's Doubt", effect: "−1 Weapon Skill." },
  { n: 3, name: "A Name Diminished", effect: "−1 Initiative." },
  { n: 4, name: "The Ithilmar Reclaimed", effect: "−1 to armour value. The finer harness has gone to someone thought worthier of it." },
  { n: 5, name: "Spears Withheld", effect: "May carry 10 points fewer of magic items than the list allows." },
  { n: 6, name: "Passed Over", effect: "May not be the army's General while any other character could be." },
];
let BROKEN_CAP = 3;

const ELF_NAMES = [
  "Aenarion", "Caradryel", "Eltharion", "Finubar", "Imrik", "Korhandir", "Lathain",
  "Mentheus", "Nyandir", "Seraphon", "Thyriol", "Yrtle", "Aislinn", "Belannaer",
];
const ELF_HOUSES = [
  "of Lothern", "of Chrace", "of Saphery", "of Eataine", "of Yvresse", "of Avelorn",
  "of Caledor", "of Tiranoc", "of Ellyrion", "of Cothique",
];
const elfName = () => `${pick(ELF_NAMES)} ${pick(ELF_HOUSES)}`;

/* ------------------------------------------------------------------
   Who the four faction tracks are about.

   A Warboss, a champion of Chaos, a prince of Ulthuan and three
   Bretonnian knights each used to be a name and nothing else, made up
   on the spot and carried along beside the army. They are characters
   in somebody's roster, so now they are the characters in somebody's
   roster: the track holds the unit's id, the unit holds the name, and
   renaming one renames the other. A track with nobody bound to it
   still works on its own name, as it always did. */
/* The tests are wrapped rather than named directly: three of the four
   are declared further down, and a const object reads them the moment
   this file loads. */
let TRACK_ROLE = {
  warboss:  { name: "Warboss",  of: (g) => isGreenskin(g),  one: true },
  champion: { name: "champion", of: (g) => isChaos(g),      one: true },
  prince:   { name: "prince",   of: (g) => isHighElf(g),    one: true },
  knight:   { name: "Noble Knight", of: (g) => isBretonnian(g), one: false },
};
const roleFor = (g) => {
  for (const [key, r] of Object.entries(TRACK_ROLE)) if (r.of(g)) return { key, ...r };
  return null;
};
const charactersOf = (c, gid) =>
  (rosterOf(c, gid).units || []).filter((u) => u && u.cat === "character" && u.name);
/* The characters who may ride in the lists: those who have taken a vow. */
const knightsOf = (c, gid) => charactersOf(c, gid).filter(isKnightly);
const titleOf = (u) => (u && String(u.title || "").trim()) || "";
const callOf = (u) => titleOf(u) || (u && u.name) || "";
/* The name a track shows: the bound character's, if there is one. */
const boundName = (c, gid, unitId, fallback) => {
  const u = unitId && charactersOf(c, gid).find((x) => x.id === unitId);
  return u ? callOf(u) : fallback;
};

const rollOf = (c, gid) => {
  const r = ((c && c.roll) || {})[gid] || {};
  return {
    name: r.name || null,
    unitId: r.unitId || null,
    inscribed: r.inscribed || [],
    broken: r.broken || [],
    declared: r.declared || null, // { deed, purpose: "inscribe" | "redeem" }
  };
};

/* What a prince may still promise: anything not already written down
   as done. A broken word does not take a deed off the list — that is
   the difference between this and burning it. */
const deedsOpen = (r) => DEEDS.filter((d) => !r.inscribed.includes(d.n));

/* Whether the promise was kept, read off the tally. */
const deedMet = (deedId, line, ctx) => {
  const d = DEEDS.find((x) => x.n === deedId);
  return !!d && !!d.met(line || {}, ctx);
};

/* ---- the Path to Glory ----------------------------------------------
   The Chaos track. The rulebook already has the table — Gaze of the
   Gods, rolled at the table whenever a champion kills his opponent in
   a challenge — so nothing of it is reproduced here. What the campaign
   adds is that the boon does not end with the game. The champion keeps
   it, and keeps collecting.

   The jeopardy is in the collecting, and the March of Chaos says it
   plainly: a champion who becomes drunk on the gifts he has been given
   can swiftly find them taken away, leaving a once-mighty warrior as
   little more than an empty husk or a thoughtless mass of flesh. So
   every gift offered may be refused, and every gift taken is a roll
   against everything already won.

   Both Chaos generals play by the same rules. Only the words change,
   because Khorne and Slaanesh do not ask for the same things or give
   in the same way. */
/* The campaign's own gifts, so a Chaos general can read his whole
   track before he decides to collect one, the way a prince reads the
   Roll of Honour and a knight reads the honours. The rulebook's own
   table is the rulebook's, and is not reprinted anywhere here; this
   is written for this campaign and replaces it at these tables.

   Roughly half move a column, because the card reads them: the stat
   clause is written on its own so statDelta can find it. The other
   half are rules to read, and are phrased so that it cannot — a
   number that is only sometimes true is worse on a card than no
   number at all. Armour has no column, so an armour gift is text. */
let GIFTS = [
  { n: 1, rule: "+1 Leadership.",
    name: "A Crown of Iron Thorns", says: "What grows from his skull is not a helm, and it does not come off.",
    khorne:   { name: "A Crown of Brass", says: "It was not given. It was beaten on, and he has not asked for it to come off." },
    slaanesh: { name: "The Diadem of Admirers", says: "He is looked at now wherever he stands, and he has learned to stand accordingly." },
    nurgle:   { name: "Something Flowered on His Brow", says: "It opened in the night. The lads find it strangely reassuring." },
    tzeentch: { name: "A Crown of Turning Spires", says: "Nine points of bone, and there were not nine of them yesterday." } },
  { n: 2, rule: "+1 to armour value.",
    name: "Hide Like Cooling Slag", says: "Nothing grazes him twice in the same place.",
    khorne:   { name: "Hide Like Cooling Slag", says: "Beaten on an anvil and quenched in something that screamed." },
    slaanesh: { name: "A Skin of Lacquer", says: "Flawless, cold to the touch, and well worth the looking at." },
    nurgle:   { name: "Rind", says: "Thick and pale, and warm underneath. Very little gets through it." },
    tzeentch: { name: "Plates That Were Not There", says: "They arrange themselves differently each morning, and always in time." } },
  { n: 3, rule: "+1 Attack.",
    name: "The Third Arm", says: "It came out of his back, and it holds a weapon well enough.",
    khorne:   { name: "The Third Arm", says: "It came out of his back and it holds an axe well enough." },
    slaanesh: { name: "One Hand More", says: "For the things that two hands could never quite manage at once." },
    nurgle:   { name: "A Helpful Limb", says: "The Grandfather gives, and what he gives is useful." },
    tzeentch: { name: "The Unplanned Limb", says: "It was not in the design. The design has been revised around it." } },
  { n: 4, rule: "+1 Toughness.",
    name: "Rimed Veins", says: "His blood stopped moving some time ago and he has not missed it.",
    khorne:   { name: "Veins of Slag", says: "What runs in him now will not run out of him quickly." },
    slaanesh: { name: "A Higher Threshold", says: "He feels every bit of it. He simply finds that he does not mind." },
    nurgle:   { name: "Rimed Veins", says: "His blood stopped moving some time ago and he has not missed it." },
    tzeentch: { name: "A Body Twice Rewritten", says: "Whatever killed him last time has been edited out of him." } },
  { n: 5, rule: "+1 Weapon Skill.",
    name: "Fingers of Glass", says: "They ring when he closes his fist.",
    khorne:   { name: "Hands That Know the Weight", says: "He has stopped looking at where the blade is going." },
    slaanesh: { name: "Fingers of Glass", says: "They ring when he closes his fist, and he closes it beautifully." },
    nurgle:   { name: "A Patient Grip", says: "He has all the time there is, and he knows where to put a blade." },
    tzeentch: { name: "Nine Joints Where There Were Three", says: "The hand folds in directions the eye cannot follow." } },
  { n: 6, rule: "+1 Initiative.",
    name: "The Long Tongue", says: "It tastes the air before he decides where to be.",
    khorne:   { name: "First to the Blood", says: "He is moving before the horns are." },
    slaanesh: { name: "The Long Tongue", says: "It tastes the air before he decides where to be." },
    nurgle:   { name: "The Twitch", says: "Something under the skin flinches first and takes him with it." },
    tzeentch: { name: "He Has Already Seen This", says: "He moves the way a man does who remembers the next moment." } },
  { n: 7, rule: "+1 Wound.",
    name: "Many Mouths", says: "They argue among themselves, but they all close.",
    khorne:   { name: "More to Cut Through", says: "There is simply more of him than there was." },
    slaanesh: { name: "Many Mouths", says: "They argue among themselves, but they all close, and they all sing." },
    nurgle:   { name: "The Grandfather's Larder", says: "Generously filled, and it closes over whatever you put into it." },
    tzeentch: { name: "Organs in Duplicate", says: "Ask him which heart is the real one and he will ask you which day." } },
  { n: 8, rule: "+1 Strength.",
    name: "The Hungering Blade", says: "The weapon he carries has begun to feed itself.",
    khorne:   { name: "The Hungering Blade", says: "The weapon he carries has begun to feed itself." },
    slaanesh: { name: "The Perfect Stroke", says: "Nothing wasted anywhere in the arm." },
    nurgle:   { name: "Swollen Arms", says: "Thick as a gatepost, and about as easy to argue with." },
    tzeentch: { name: "Strength Borrowed Forward", says: "From a version of himself that will not now be needed." } },
  { n: 9, rule: "+1 Movement.",
    name: "Hooves", says: "He has not walked quietly since.",
    khorne:   { name: "Hooves", says: "He has not walked quietly since, and he has not wanted to." },
    slaanesh: { name: "A Dancer's Legs", says: "He arrives early and contrives to make it look like courtesy." },
    nurgle:   { name: "The Long Stride", says: "Unhurried, and somehow always closer than he was." },
    tzeentch: { name: "Legs of a Different Beast", says: "They belonged to a bird last week. Nobody has asked about it." } },
  { n: 10, rule: "Enemies shooting at this character are −1 to hit.",
    name: "Smoke For Blood", says: "What leaks out of him hangs about and will not clear.",
    khorne:   { name: "Smoke For Blood", says: "What leaks out of him hangs about and will not clear." },
    slaanesh: { name: "A Haze of Perfume", says: "Sweet, heavy, and it ruins the aim of anyone downwind." },
    nurgle:   { name: "A Cloud of Flies", says: "They are very loyal and they will not be shooed." },
    tzeentch: { name: "He Is Somewhat Elsewhere", says: "Aim at where he is and you find you have aimed at where he was." } },
  { n: 11, rule: "Enemy models in base contact are −1 to hit this character.",
    name: "Gilded Rot", says: "The smell alone is an argument.",
    khorne:   { name: "A Face Worth Flinching From", says: "Men look at him and their arms go wrong." },
    slaanesh: { name: "Distracting Beauty", says: "It is very hard to hit a thing you have stopped wanting to." },
    nurgle:   { name: "Gilded Rot", says: "The smell alone is an argument." },
    tzeentch: { name: "A Shape That Will Not Settle", says: "The eye keeps correcting itself, and the hand follows it." } },
  { n: 12, rule: "Friendly units within 6 inches may use this character's Leadership, whether or not he is the General.",
    name: "A Voice of Brass", says: "It carries, and it does not ask twice.",
    khorne:   { name: "A Voice of Brass", says: "It carries, and it does not ask twice." },
    slaanesh: { name: "A Voice Like Warm Wine", says: "They would follow it into worse places than this one." },
    nurgle:   { name: "The Kindly Word", says: "He calls them by name, all of them, and they stay." },
    tzeentch: { name: "He Says What They Were About To", says: "Being told is indistinguishable from having decided." } },
  { n: 13, rule: "The first wound this character suffers in each battle is discarded on a 4+.",
    name: "Scales Beneath the Skin", says: "The first blow of the day tends to find brass.",
    khorne:   { name: "Scales Beneath the Skin", says: "The first blow of the day tends to find brass." },
    slaanesh: { name: "The First Cut Is Welcome", says: "He opens his arms to it, and it does him no harm at all." },
    nurgle:   { name: "It Closes Over", says: "Before the blood has decided to leave, the wound has decided against it." },
    tzeentch: { name: "That Wound Was Reconsidered", says: "It happened. Then it was agreed that it had not." } },
  { n: 14, rule: "+1 Strength on any turn this character charges.",
    name: "Antlers of the Deep Wood", says: "He lowers his head a long way before he hits.",
    khorne:   { name: "The Lowered Horns", says: "He does not slow down for anything, least of all a shield wall." },
    slaanesh: { name: "The Breathless Approach", says: "He arrives the way a thing arrives that has been looked forward to." },
    nurgle:   { name: "The Weight of Him", says: "Slow to start, and nothing stops it once it has." },
    tzeentch: { name: "Antlers of the Deep Wood", says: "He lowers his head a long way before he hits, and it is longer each time." } },
  { n: 15, rule: "Enemy units within 8 inches that are called upon to take a Panic test do so at −1 Leadership.",
    name: "He Is Spoken Of", says: "Nobody can say who told them, and everyone was told.",
    khorne:   { name: "They Know the Banner", says: "Word of what he leaves behind him arrives before he does." },
    slaanesh: { name: "They Have Heard What He Does", says: "And some of them, quietly, were curious. That is the worse half." },
    nurgle:   { name: "They Have Smelled Him", says: "The line knows what is coming, and knows that it is patient." },
    tzeentch: { name: "He Is Spoken Of", says: "Nobody can say who told them, and everyone was told." } },
  { n: 16, rule: "This character is set out after both armies have deployed, anywhere more than 12 inches from an enemy model.",
    name: "The Patient Shadow", says: "He was deployed. The question of where was left open.",
    khorne:   { name: "He Finds the Fighting", says: "Nobody saw where he came in. Everyone saw where he got to." },
    slaanesh: { name: "The Late Arrival", says: "He comes in last, and the room rearranges itself around him." },
    nurgle:   { name: "He Was Always in the Ditch", says: "Since before you got here, if you want the truth of it." },
    tzeentch: { name: "The Patient Shadow", says: "He was deployed. The question of where was left open." } },
  { n: 17, rule: "Once per battle, in place of his attacks, every enemy model in base contact suffers a Strength 4 hit with no armour save allowed.",
    name: "Lungs of the Pyre", says: "What he breathes out was not air when it went in.",
    khorne:   { name: "The Blood Boils Over", says: "Once a battle, whatever is holding him gets let go of." },
    slaanesh: { name: "A Note Held Too Long", says: "Something gives in the throat, and everything near it comes apart." },
    nurgle:   { name: "A Generous Cough", says: "He shares. He has always shared." },
    tzeentch: { name: "Lungs of the Pyre", says: "What he breathes out was not air when it went in." } },
  { n: 18, rule: "+1 Attack. −1 Initiative.",
    name: "The Burden of Favour", says: "The gods give with both hands and take back with one.",
    khorne:   { name: "More Arm Than Thought", says: "He swings more and waits less, and both of those are true." },
    slaanesh: { name: "Gorged on Favour", says: "Heavy with gifts, and slower for the carrying of them." },
    nurgle:   { name: "The Grandfather's Generosity", says: "He gives with both hands, and a man can only carry so much." },
    tzeentch: { name: "The Burden of Favour", says: "The gods give with both hands and take back with one." } },
  { n: 19, rule: "The first time this character is slain, roll a D6 at the end of the phase. On a 5+ he stands up where he fell with one wound remaining.",
    name: "A Second Face", says: "He wears one that is not the one he had.",
    khorne:   { name: "He Has Not Finished", says: "Dying is a thing that happens to men who have run out of enemies." },
    slaanesh: { name: "One More Encore", says: "He could not bear for it to end there, and neither could his patron." },
    nurgle:   { name: "Nothing Is Wasted", says: "What falls over gets up again. That is the whole of the Garden." },
    tzeentch: { name: "A Second Face", says: "He stands up wearing one that is not the one he had." } },
  { n: 20, rule: "Take any gift on this table the champion does not already carry, in place of rolling.",
    name: "The Gods Look Long", says: "They were patient about it, which should have been the warning.",
    khorne:   { name: "He Has Earned the Choosing", says: "Skulls enough have gone to the throne. He may name what he is owed." },
    slaanesh: { name: "He Knows What He Wants", says: "He has always known. He was only waiting to be asked." },
    nurgle:   { name: "The Grandfather Asks What He Needs", says: "And means it, which is the unsettling part." },
    tzeentch: { name: "The Gods Look Long", says: "This was the gift all along. The others were only the road to it." } },
];

/* Which god a general answers to, as a key rather than the patron
   itself, because the gifts are filed under the same words. */
const patronKeyOf = (g) => {
  const f = (g && g.faction) || "";
  for (const k of ["khorne", "slaanesh", "nurgle", "tzeentch"])
    if (new RegExp(k, "i").test(f)) return k;
  return null;                      // the Ruinous Powers, undivided
};

/* One gift in its patron's own words. The rule is written once and
   never per god, so the five wordings cannot drift apart mechanically
   however often they are edited: only the name and the line under it
   belong to the god. A general with no particular patron gets the
   plain wording. */
const giftAs = (g, key) => {
  const v = (key && g[key]) || g;
  return { n: g.n, rule: g.rule, name: v.name, effect: `${g.rule} ${v.says}` };
};

/* What the gods hand over. A champion collects his gifts one at a
   time and no two of his are alike, so a roll that lands on something
   he already bears is rolled again rather than nudged along the
   table. With every gift taken the pool shrinks, which is the least
   of a champion's problems by then. */
const giftFor = (held, key) => {
  const have = new Set((held || []).map((x) => x && x.gift).filter(Boolean));
  const open = GIFTS.filter((x) => !have.has(x.n));
  if (!open.length) return null;
  return giftAs(open[Math.floor(Math.random() * open.length)], key);
};

const isChaos = (g) => !!g && /chaos|khorne|slaanesh|nurgle|tzeentch|undivided/i.test(g.faction || "");

let PATRONS = {
  khorne: {
    name: "Khorne",
    path: "The Skull Road",
    gift: "a blessing of the Blood God",
    gifts: "blessings",
    offered: "Blood has been spilled where the Blood God could see it.",
    take: "Take the blessing",
    refuse: "Spill blood and ask for nothing",
    refused: "He asks for nothing. The killing was its own reason, which is the only answer Khorne respects.",
    doom: "The Blood God has no use for a champion who stops to admire himself. He is unmade where he stands, and Khorne cares not from whence the blood flows.",
  },
  slaanesh: {
    name: "Slaanesh",
    path: "The Path of Excess",
    gift: "an indulgence of the Dark Prince",
    gifts: "indulgences",
    offered: "Something exquisite was done in the Dark Prince's sight.",
    take: "Take the indulgence",
    refuse: "Refuse, this once",
    refused: "He turns it down, and savours the refusing. Slaanesh can wait.",
    doom: "There is a pleasure past bearing and he has found it. What rises from where he knelt is a shape that remembers being a man.",
  },
  nurgle: {
    name: "Nurgle",
    path: "The Garden Path",
    gift: "a blessing of the Grandfather",
    gifts: "blessings",
    offered: "The Grandfather has noticed, and the Grandfather is generous.",
    take: "Take the blessing",
    refuse: "Decline, politely",
    refused: "He declines. The Grandfather is not offended; there is always next time, and the time after.",
    doom: "The gifts go on being given long after there is anywhere left to put them.",
  },
  tzeentch: {
    name: "Tzeentch",
    path: "The Winding Way",
    gift: "a boon of the Changer of Ways",
    gifts: "boons",
    offered: "A thread has been pulled, and the Changer felt it move.",
    take: "Take the boon",
    refuse: "Leave the thread alone",
    refused: "He leaves it. Somewhere a plan adjusts itself around the refusal.",
    doom: "Change does not stop merely because a man has had enough of it.",
  },
  undivided: {
    name: "the Ruinous Powers",
    path: "The Path to Glory",
    gift: "a gift of the gods",
    gifts: "gifts",
    offered: "The gods were watching, and they do not watch for nothing.",
    take: "Take the gift",
    refuse: "Turn your face away",
    refused: "He turns his face away. The gods are patient, and they do not forget being refused.",
    doom: "He is drunk on what he has been given, and the gods take back what they lent. What is left is a thoughtless mass of flesh.",
  },
};
const patronOf = (g) => {
  const f = (g && g.faction) || "";
  for (const k of ["khorne", "slaanesh", "nurgle", "tzeentch"]) if (new RegExp(k, "i").test(f)) return PATRONS[k];
  return PATRONS.undivided;
};

const CHAOS_NAMES = [
  "Vaskar", "Hrothgar", "Sigvald", "Egil", "Thorgrim", "Valnir", "Bjorn", "Skarr",
  "Haldor", "Grimwald", "Ulfr", "Kolgrim", "Styrkaar", "Arbaal", "Feyd", "Draukar",
];
const CHAOS_EPITHETS = [
  "the Unbowed", "Twice-Marked", "the Pale", "Iron-Crowned", "the Thrice-Blessed",
  "Hollow-Eye", "the Unquiet", "Bloodmarked", "the Riven", "Wolf-Sworn", "the Gilded",
];
const chaosName = () => `${pick(CHAOS_NAMES)} ${pick(CHAOS_EPITHETS)}`;

/* ---- the battle as it is being played ------------------------------
   Victory points are recorded while the game is going on rather than
   totted up at the end, so the record is what actually happened turn
   by turn and nobody has to remember. It is kept as a list of events
   rather than as running totals: two people on two phones can both be
   adding to it, an event can be taken back without arithmetic, and
   the totals are always a sum of things that were really entered.

   One side destroying a unit is the other side losing one, so losses
   are not entered at all — they are read off the other side's kills. */
const liveOf = (c, key) => {
  const l = ((c && c.live) || {})[key] || {};
  return { round: Math.max(1, l.round || 1), events: l.events || [] };
};
const liveTotals = (lv, gids) => {
  const t = {};
  for (const gid of gids) t[gid] = { vp: 0, slain: 0, lost: 0, banners: 0, warlord: false, challenges: 0 };
  for (const e of lv.events) {
    const mine = t[e.gid];
    if (!mine) continue;
    mine.vp += e.vp || 0;
    mine.slain += e.slain || 0;
    mine.banners += e.banners || 0;
    mine.challenges += e.challenges || 0;
    if (e.warlord) mine.warlord = true;
    /* Whose unit it was. Between two armies this is simply the other
       one, which is why it went unrecorded for so long; in a three-way
       it is not, and charging the loss to everybody but the killer had
       Jonny mourning regiments he never owned. Events filed before the
       owner was recorded fall back to the old reading, which is still
       right for the two-army battles that produced them. */
    if (e.foe) { if (t[e.foe]) t[e.foe].lost += e.slain || 0; }
    else for (const other of gids) if (other !== e.gid) t[other].lost += e.slain || 0;
  }
  return t;
};

const gloryOf = (c, gid) => {
  const g = ((c && c.glory) || {})[gid] || {};
  return {
    champion: g.champion || null,
    unitId: g.unitId || null,
    gifts: g.gifts || [],     // [{ note }]
    husks: g.husks || [],     // names of those the gods took
    pending: Math.max(0, g.pending || 0),
  };
};

/* The nine columns, under every name the campaign's own tables and
   the players use for them. The tables say "Wound" and "Attack"
   where the books say "Wounds" and "Attacks", so both are here. */
const STAT_WORDS = {
  m: "M", movement: "M",
  ws: "WS", "weapon skill": "WS",
  bs: "BS", "ballistic skill": "BS",
  s: "S", strength: "S",
  t: "T", toughness: "T",
  w: "W", wound: "W", wounds: "W",
  i: "I", initiative: "I",
  a: "A", attack: "A", attacks: "A",
  ld: "Ld", leadership: "Ld",
};

/* A modifier moves the profile only where a clause says that and
   nothing else. "+1 Strength" moves the column; "+1 Strength on any
   turn this character charges" does not, because a number that is
   only sometimes true is worse on a card than no number at all; and
   "enemies in base contact take −1 Leadership" must not, because it
   is not about this model. Both are left as wording to read.

   Clauses are cut on the punctuation people actually write with, so
   a gift noted as "Serpentine limbs — +1 Attack" still lands, and
   "+1 to armour value" does not, there being no such column. */
/* A sign here is either a hyphen or a real minus. The rules text uses
   the minus, because that is what reads correctly on a printed sheet;
   anything typed in by hand is likely to be a hyphen. Both have to
   parse, or a disgrace silently stops moving the profile it is
   supposed to move. */
const STAT_CLAUSE = /^([+\u2212-]\s*\d+)\s+(?:to\s+)?([a-z ]+)$/i;
const statDelta = (text) => {
  const out = {};
  for (const clause of String(text || "").split(/[.;,()–—·]|\s-\s/)) {
    const m = clause.trim().replace(/\s+/g, " ").match(STAT_CLAUSE);
    if (!m) continue;
    const key = STAT_WORDS[m[2].trim().toLowerCase()];
    if (!key) continue;
    out[key] = (out[key] || 0) + Number(m[1].replace(/\s+/g, "").replace("\u2212", "-"));
  }
  return out;
};

/* A stat the books print as something other than a plain number —
   "-", "*", "4+", "2D6" — has no arithmetic to do to it, and is
   left exactly as the book has it. */
const shiftStat = (v, d) => {
  const s = String(v == null ? "" : v).trim();
  if (!/^\d+$/.test(s)) return null;
  return String(Math.max(0, Number(s) + d));
};

/* What a model carries that its army list knows nothing about: the
   marks of the lists, the gifts of the gods, what the Waaagh has made
   of a boss, the deeds on a prince's name. Every one of these changes
   a profile and every one is bound to a particular unit, so they
   belong on that unit's card rather than only on the briefing — the
   card is what is open on the table while the model is fighting.

   Returned keyed by unit id and worked out from the campaign here,
   so the card component goes on knowing nothing about tracks. */
/* Where a track's marks are written when nobody has said which model
   carries them. A gift that moves no column is still a gift, and a
   champion with no unit chosen would otherwise carry his whole
   history invisibly: the card is the only place most of these are
   ever read. Falls back to the first character on the roster, which
   in practice is the general. */
const bearerOf = (c, gid, unitId) =>
  unitId || ((charactersOf(c, gid) || [])[0] || {}).id || null;

/* What a mark says when the flavour is hidden. The tables are written
   rule first and colour after, so a trailing sentence that carries no
   modifier, permission or test is the colour. If nothing in the line
   looks like a rule the whole thing stays: better a sentence of
   flavour than a blank where an effect should be. */
const RULEISH = /[+\u2212-]\s*\d|\bmay\b|\bre-?roll|\btest\b|\bcannot\b|\bmust\b|\bignores?\b|\bcounts?\b|\badds?\b|\bgains?\b|\bbegins?\b|\bsave\b|\binch|\bD6\b|\bStubborn\b|\bmarch\b/i;
const ruleOnly = (text) => {
  const parts = String(text || "").split(/(?<=[.!?])\s+/).filter(Boolean);
  const kept = parts.filter((x) => RULEISH.test(x));
  return kept.length ? kept.join(" ") : String(text || "");
};

/* The name a mark is written under. Someone who has named the model in
   the list builder has already said what to call him, so that wins;
   the track's own name stands in when the field is empty. */
const bearerName = (c, gid, unitId, fallback) => {
  const u = unitId && (charactersOf(c, gid) || []).find((x) => x.id === unitId);
  return (u && titleOf(u)) || fallback || (u && u.name) || null;
};

const borneBy = (c, gid) => {
  const out = {};
  const g = ((c && c.generals) || []).find((x) => x.id === gid);
  if (!g) return out;
  /* The label is the track's own phrasing, the same words the battle
     briefing uses, so the two read as one record rather than two. */
  const add = (unitId, who, label, lines) => {
    if (!unitId || !lines.length) return;
    const slot = out[unitId] || (out[unitId] = { who: who || null, label: label || null, lines: [] });
    if (!slot.who) slot.who = who || null;
    if (!slot.label) slot.label = label || null;
    slot.lines.push(...lines);
  };

  /* The lists. A knight is bound to the character who rode as him,
     and more than one may ride, so this runs over the retinue. */
  if (isBretonnian(g)) {
    for (const k of ((c.retinue || {})[gid] || [])) {
      add(bearerOf(c, gid, k.unitId), bearerName(c, gid, bearerOf(c, gid, k.unitId), k.name), "in the lists", [
        ...(k.honours || []).map((n) => HONOURS[n - 1]).filter(Boolean)
          .map((h) => ({ name: h.name, effect: h.effect, kind: "gain" })),
        ...(k.disgraces || []).map((n) => DISGRACES[n - 1]).filter(Boolean)
          .map((d) => ({ name: d.name, effect: d.effect, kind: "loss" })),
      ]);
    }
  }

  /* The gifts. Each arrives worded for its patron and can be edited
     afterwards, so what is shown is whatever note the gift carries. */
  if (isChaos(g)) {
    const gl = gloryOf(c, gid);
    const p = patronOf(g);
    add(bearerOf(c, gid, gl.unitId), bearerName(c, gid, bearerOf(c, gid, gl.unitId), gl.champion), `${gl.gifts.length} ${p.gifts}`, gl.gifts.map((gf) => ({
      name: null,
      effect: (gf.note || "").trim() || `${p.gift}, not yet written down`,
      kind: "gain",
    })));
  }

  /* Every tier the boss has grown through, not just the one he is
     standing on: they stack, and the card is where you add them up. */
  if (isGreenskin(g)) {
    const w = waaaghOf(c, gid);
    add(bearerOf(c, gid, w.unitId), bearerName(c, gid, bearerOf(c, gid, w.unitId), w.boss), WAAAGH_TIERS[tierIndex(w.size)].name,
      WAAAGH_TIERS.slice(1, tierIndex(w.size) + 1)
        .map((t) => ({ name: t.name, effect: t.gain, kind: "gain" })));
  }

  /* The Roll of Honour: what he has made good on, what he has not,
     and what he has promised for the game about to be played. */
  if (isHighElf(g)) {
    const r = rollOf(c, gid);
    const d = r.declared && DEEDS.find((x) => x.n === r.declared.deed);
    add(bearerOf(c, gid, r.unitId), bearerName(c, gid, bearerOf(c, gid, r.unitId), r.name), "the Roll of Honour", [
      ...r.inscribed.map((n) => DEEDS.find((x) => x.n === n)).filter(Boolean)
        .map((x) => ({ name: x.name, effect: x.gain, kind: "gain" })),
      ...r.broken.map((n) => BROKEN_WORDS[n - 1]).filter(Boolean)
        .map((x) => ({ name: x.name, effect: x.effect, kind: "loss" })),
      ...(d ? [{ name: d.name, effect: `Declared — ${d.needs}`, kind: "vow" }] : []),
    ]);
  }

  /* What all of it comes to on the profile. A vow is skipped whatever
     it reads like: it is a thing promised, not a thing carried. */
  for (const slot of Object.values(out)) {
    const delta = {};
    for (const l of slot.lines) {
      if (l.kind === "vow") continue;
      const d = statDelta(l.effect);
      l.moves = Object.keys(d).length > 0;
      for (const [k, v] of Object.entries(d)) delta[k] = (delta[k] || 0) + v;
    }
    /* A deed kept and the same word broken leave the column where it
       started, and a column that has not moved is not struck through
       and reprinted at the number it already was. */
    for (const k of Object.keys(delta)) if (!delta[k]) delete delta[k];
    slot.delta = Object.keys(delta).length ? delta : null;
  }

  return out;
};

/* Taking a gift is a roll against everything already won: a D6 that
   comes up at or under the number already carried and the gods take
   the champion instead. At nothing held it cannot fail; at three the
   odds are even, which is where the arithmetic says to stop and where
   the flavour says to keep going. */
const takeGift = (held) => {
  const r = d6();
  return { roll: r, doomed: r <= held };
};


export { MOTIVES, motiveKeyFor, motiveWhy };