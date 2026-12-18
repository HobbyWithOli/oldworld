const tnum = (v) => (v === "" || v === null || v === undefined ? 0 : Number(v) || 0);const num = tnum;
const BATTLE_MARCH_MAX = 750;const unitPer = (u) => (u && u.per !== undefined && u.per !== "" ? num(u.per) : num(u && u.pts));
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
const rosterOf = (c, gid) => {
  const r = ((c && c.rosters) || {})[gid] || {};
  return { units: Array.isArray(r.units) ? r.units : [], notes: r.notes || "", updatedAt: r.updatedAt || 0 };
};

/* Every unit anyone types is kept per faction and shared, so the next
   person to field it picks it off a list. The catalogue is the
   campaign's own, built by the people playing it. */const charactersOf = (c, gid) =>
  (rosterOf(c, gid).units || []).filter((u) => u && u.cat === "character" && u.name);
/* What a unit is worth to whoever kills it, beyond its points.

   The roster row carries its own copy of the options it was built
   with, so both of these can simply be read: a regiment that paid for
   a standard bearer is carrying colours, and a character upgraded to
   Battle Standard Bearer is carrying the army's. Neither needs to be
   claimed separately at the table — killing the thing is the claim. */
const optionTaken = (u, re) => {
  const taken = (u && u.opts) || {};
  const list = (u && u.options) || [];
  return Object.entries(taken).some(([k, v]) => v && re.test(((list[Number(k)] || {}).label) || ""));
};
const carriesBattleStandard = (u) => optionTaken(u, /^Battle Standard Bearer/i);
const carriesStandard = (u) => optionTaken(u, /^Standard bearer/i);

/* Which character leads the army. Nothing used to say, so the first
   character stands in for one that was never nominated — that is the
   row the muster list opens with, and in practice the one everybody
   writes at the top. */
const generalIn = (units) => {
  const chars = (units || []).filter((u) => u && u.cat === "character" && u.name);
  return chars.find((u) => u.general) || chars[0] || null;
};
const generalOf = (c, gid) => generalIn(rosterOf(c, gid).units);
const isTheGeneral = (c, gid, u) => {
  const g = generalOf(c, gid);
  return !!(g && u && g.id === u.id);
};

/* What killing the right thing pays, beyond its points.

   These are not one set of numbers. The rules say so themselves —
   "there are some subtle differences in VP scoring between games of
   Battle Companies and games of Warhammer: the Old World played using
   larger armies" — and a Battle March is fought up to 750 points,
   which this campaign climbs past. Below that line the Generals
   Companion pays 50 for the enemy General and 25 for a standard
   claimed; above it the rulebook pays 100 and 50 (p200). The Battle
   Standard is a bonus on top of the standard he carries, the same size
   as the standard either way. */
const VP_AT = {
  march: { general: 50, banner: 25 },
  field: { general: 100, banner: 50 },
};
const vpScale = (muster) => ((muster || 0) > BATTLE_MARCH_MAX ? VP_AT.field : VP_AT.march);
const vpPerTurnHeld = (objective) => ((objective || {}).kind === "landmark" ? 25 : 10);

/* What each scenario pays out at the end, over and above the fighting.
   Lost Riches is not here because it does not add a prize — it makes
   the troves and the landmark worth more, which the buttons for those
   already know. Property Damage and Nowhere to Run pay nothing extra:
   the ground itself is the whole of it. */
/* How many times a scenario's end-of-game prize can be claimed.

   "Unit in their half" is paid per regiment of yours standing in the
   far half when the battle ends, so you cannot claim more of them
   than you have regiments left: what you brought, less what is dead
   by the end of it. Characters count — a lord who walks into their
   half is a unit in their half.

   Null means no cap is known for that prize, and the button stays
   open. Held the passage and Quarter held have no rule written for
   them yet, and a cap invented here would be a rule nobody agreed. */
const prizeCapFor = (c, gid, lost, motiveKey) => {
  if (motiveKey !== "border-dispute") return null;
  const brought = ((rosterOf(c, gid) || {}).units || []).length;
  if (!brought) return null;
  return Math.max(0, brought - (lost || 0));
};

const PRIZE = {
  "access-rights": { vp: 50, label: "Held the passage" },
  "conquer-new-lands": { vp: 25, label: "Quarter held" },
  "border-dispute": { vp: 10, label: "Unit in their half" },
};

/* Everything killing one unit is worth: what it cost, plus the General
   if he was in it, plus its colours if it carried any — at whatever
   the figures are for a game this size. */
const bountyOn = (c, gid, u, muster) => {
  const vp = vpScale(muster);
  return unitPts(u)
    + (isTheGeneral(c, gid, u) ? vp.general : 0)
    + (carriesBattleStandard(u) ? vp.banner * 2 : carriesStandard(u) ? vp.banner : 0);
};
const bountyParts = (c, gid, u, muster) => {
  const vp = vpScale(muster);
  const bits = [];
  if (isTheGeneral(c, gid, u)) bits.push(`general +${vp.general}`);
  if (carriesBattleStandard(u)) bits.push(`battle standard +${vp.banner * 2}`);
  else if (carriesStandard(u)) bits.push(`standard +${vp.banner}`);
  return bits;
};
/* One mark meant two things and people read it as the louder of the
   two: a regiment that had bought a standard bearer wore the same star
   as the enemy General, so Josh's Chaos Knights looked like Chaos
   itself had turned up. A star is the General and a flag is colours. */
/* Whose scoring sheet is on this phone.

   Everyone plays on their own, and no phone gets passed around, so
   the answer is almost always "yours and nobody else's" — a player
   cannot enter a kill against another man's name, by accident or
   otherwise. The host is the exception, because somebody has to be
   able to put right what a player got wrong or enter for a player
   whose phone is flat; he switches to them and the sheet says so.

   One at a time either way. Stacking six sheets on a phone would be
   unreadable, and it was never the point: the host wants to be
   Jonny for a moment, not to see all six at once.

   A rule with a name, rather than a filter written where it is used,
   because it answers "may I enter this?" and that deserves one place
   to ask. It is also the only way the bench can try the real rule
   instead of a copy that agrees with itself. */
const scoresFor = (gens, me, isHost, actingAs) => {
  const list = (gens || []).filter(Boolean);
  if (!isHost) return list.filter((g) => g.id === me);
  const wanted = actingAs || me;
  const pick = list.find((g) => g.id === wanted) || list.find((g) => g.id === me) || list[0];
  return pick ? [pick] : [];
};

const bountyMark = (c, gid, u) =>
  (isTheGeneral(c, gid, u) ? "\u2605" : "") +
  (carriesBattleStandard(u) || carriesStandard(u) ? "\u2691" : "");

/* The table, drawn the way a scenario plan is drawn.

   This used to be coloured blobs: a green ellipse meant a wood and a
   tan one meant a hill, and you had to read the key to tell them
   apart. Terrain on a plan is drawn with symbols — trees, contours,
   tufts, furrows — and at the size this is read, a symbol you
   recognise beats a colour you have to look up.

   Everything is scattered from the region's own hash, so a province
   draws the same table every time it is opened. */
/* A crown drawn as lobes rather than a circle. A circle on a stick is
   a lollipop; the scalloped outline is what makes a broadleaf read as
   foliage, and it survives being 20 pixels across on a phone. */
const lobedCrown = (cx, cy, r, lobes, turn) => {
  let d = "";
  for (let i = 0; i <= lobes; i++) {
    const a = turn + (i / lobes) * Math.PI * 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.92;
    d += i === 0 ? `M${x.toFixed(2)},${y.toFixed(2)}`
                 : ` A${(r * 0.56).toFixed(2)},${(r * 0.56).toFixed(2)} 0 0 1 ${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return `${d} Z`;
};

/* A fir drawn as stepped boughs rather than one triangle, which is
   the difference between a tree and a road sign. Down the right side
   from the apex, across the bottom, back up the left. */
const firOutline = (cx, cy, r) => {
  const w = [r * 0.52, r * 0.78, r * 1.02];
  const y = [cy - r * 0.22, cy + r * 0.32, cy + r * 0.92];
  const right = w.map((wi, i) => ` L${(cx + wi).toFixed(2)},${y[i].toFixed(2)}`
    + ` L${(cx + wi * 0.52).toFixed(2)},${y[i].toFixed(2)}`).join("");
  const left = [...w].reverse().map((wi, i) => {
    const yi = [...y].reverse()[i];
    return ` L${(cx - wi * 0.52).toFixed(2)},${yi.toFixed(2)} L${(cx - wi).toFixed(2)},${yi.toFixed(2)}`;
  }).join("");
  return `M${cx.toFixed(2)},${(cy - r).toFixed(2)}${right}${left} Z`;
};

const sprinkle = (seed, n) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const h = hashOf(`${seed}:${i}`);
    out.push([((h % 1000) / 500) - 1, (((h >> 10) % 1000) / 500) - 1, (h >> 20) % 100]);
  }
  return out;
};
/* Where a beaten army falls back to. The options are equal, so it is
   drawn rather than chosen, and drawn here rather than relying on a
   pick made somewhere else — the battle is settled from the table now,
   and nothing there sets one. Written twice before this, identically,
   which is one place too many for a rule about chance. */
const drawRetreat = (opt, picked) => {
  const options = (opt && opt.options) || [];
  if (!options.length) return null;
  if (picked && options.includes(picked)) return picked;
  return options[Math.floor(Math.random() * options.length)];
};

export { bountyOn, bountyParts, carriesStandard, carriesBattleStandard, generalOf, isTheGeneral, vpPerTurnHeld, unitPts, VP_AT, vpScale, drawRetreat, bountyMark, PRIZE };
