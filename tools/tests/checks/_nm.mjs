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

export { statDelta };