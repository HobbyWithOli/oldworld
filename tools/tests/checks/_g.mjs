const d6=()=>1+Math.floor(Math.random()*6);const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
const isChaos = (g) => !!g && /chaos|khorne|slaanesh|nurgle|tzeentch|undivided/i.test(g.faction || "");

const PATRONS = {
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


export { isChaos, PATRONS, patronOf, takeGift, gloryOf, chaosName };