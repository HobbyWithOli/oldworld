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
const BM_SINGLE = { character: 0.25, core: 0.35, special: 0.3, rare: 0.25, mercenary: 0.25 };
/* Swarms and war beasts never count towards the number of units an
   army must field; war machines count in a Battle March and not in a
   larger game. */
const TROOP_NEVER_COUNTS = new Set(["Sw", "SC", "WB"]);
const TROOP_WAR_MACHINE = new Set(["WM"]);
const BM_MIN_UNITS = 2;
const STD_MIN_UNITS = 3;
const BATTLE_MARCH_MAX = 750;

/* The Grand Army percentages: Core a floor, the rest ceilings. Allies
   are not modelled — nobody here is fielding an allied contingent. */
const STD_CAT = {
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
const TROOP_TYPES = {
  RI: "Regular Infantry", HI: "Heavy Infantry", LI: "Light Infantry", MI: "Monstrous Infantry",
  RC: "Regular Cavalry", HC: "Heavy Cavalry", LC: "Light Cavalry", MC: "Monstrous Cavalry",
  RCa: "Regular Cavalry", HCa: "Heavy Cavalry", LCa: "Light Cavalry", MCa: "Monstrous Cavalry",
  MB: "Monstrous Beast", MCr: "Monstrous Creature", BE: "Behemoth", SC: "Swarm",
  WM: "War Machine", Ch: "Chariot", HCh: "Heavy Chariot", LCh: "Light Chariot",
  /* The catalogue spells four of these differently from the two-letter
     forms above, and every unit carrying one was printing its raw code
     where its troop type should be: every Treeman in Phil's army said
     "Be". NChar is not a troop type at all — it is how the source marks
     a named character — so it is shown as nothing rather than as a
     word the rulebook does not use. */
  Be: "Behemoth", Sw: "Swarm", WB: "War Beast", NChar: "",
};

export { musterCheck, UNIT_CATS, STD_CAT, BM_SINGLE, BM_MIN_UNITS, STD_MIN_UNITS, BATTLE_MARCH_MAX, TROOP_NEVER_COUNTS, TROOP_WAR_MACHINE, unitPts, TROOP_TYPES };
