const BIOME_OF = {
  "t-athel-loren": "forest",
  "t-averland-stirland": "farmland",
  "t-bilbali-novareno": "arid-hills",
  "t-black-fire-pass": "pass",
  "t-bretonnia-south": "farmland",
  "t-couronne-gisoreux": "farmland",
  "t-crooked-moon-territory": "mountain",
  "t-dragonback-mountains": "mountain",
  "t-estalia": "arid-hills",
  "t-lyonesse": "farmland",
  "t-mad-dog-pass": "pass",
  "t-middenland-talabecland": "forest",
  "t-miragliano": "marsh",
  "t-peak-pass": "pass",
  "t-praag": "tundra",
  "t-the-badlands": "arid-hills",
  "t-the-border-princes": "farmland",
  "t-the-goromadny": "mountain",
  "t-tilea": "arid-hills",
  "t-troll-country": "marsh",
  "t-westerland": "forest",
  "t-world-s-edge-mountains-north": "mountain",
  "t-the-sarl-coast": "tundra",
  "t-baersonling-moors": "marsh",
  "t-the-skaeling-fjords": "tundra",
  "t-bjornling-reach": "tundra",
  "t-the-graeling-spur": "mountain",
};

const isWoodElf = (g) => !!g && /wood\s*el[fv]/i.test(g.faction || "");

/* What the forest makes of a province. It loves the wild places —
   wood, mire and the dry hills nothing has ever ploughed — has no use
   for tilled fields or blighted ones, and no opinion at all about
   rock and ice. */
const FAVOUR_GROUND = {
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
const FAVOUR_LAND = {
  "t-the-badlands": 0,
  "t-estalia": 0,
};

/* Seven moods, and the forest changes its mind by one step a round, so
   a Wood Elf can feel it turning and has time to answer. */
const FAVOUR_STEPS = [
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
const FAVOUR_MIN = -3;
const FAVOUR_MAX = 3;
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
const VIRTUES = [
  { n: 1, name: "Devotion", note: "Begins with three of the Lady's favours rather than rolling for them." },
  { n: 2, name: "Discipline", note: "Hours in the tiltyard: never has to test to stay in the saddle." },
  { n: 3, name: "Impetuous Knight", note: "Spurs on regardless of the ploy, and always strikes first." },
  { n: 4, name: "Knightly Ardour", note: "Enters the lists with such vigour that the first pass wounds on a 3+." },
  { n: 5, name: "Noble Disdain", note: "Shrugs off the first wound entirely, with a great show of indifference." },
  { n: 6, name: "Purity", note: "May never swipe or dodge, but such faith re-rolls a failed save." },
  { n: 7, name: "Valour", note: "A favourite of the crowd, and begins with D3+1 of the Lady's favours." },
  { n: 8, name: "Jousting Virtue", note: "The lance never misses. Only one knight in a team may carry it." },
];

/* Chosen in secret each pass and revealed together. The number is also
   the order of striking: lower goes first. */
const PLOYS = [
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
const HONOURS = [
  { n: 1, name: "Favoured of the Lady", effect: "+1 Leadership." },
  { n: 2, name: "Champion of the Lists", effect: "+1 Weapon Skill." },
  { n: 3, name: "Spurs of the Tourney Ground", effect: "+1 Initiative." },
  { n: 4, name: "The Gilded Harness", effect: "+1 to armour value. The duke's own armourers saw to it." },
  { n: 5, name: "Acclaim Across the Dukedoms", effect: "May carry 10 points of magic items beyond what the list allows." },
  { n: 6, name: "The Unbroken Lance", effect: "+1 Strength on any turn this character charges." },
];
const DISGRACES = [
  { n: 1, name: "Shamed in the Lists", effect: "−1 Leadership." },
  { n: 2, name: "Unhorsed Before the Court", effect: "−1 Weapon Skill." },
  { n: 3, name: "An Old Injury", effect: "−1 Initiative." },
  { n: 4, name: "A Cracked Harness", effect: "−1 to armour value, and no armourer will touch it." },
  { n: 5, name: "The Duke's Displeasure", effect: "May carry 10 points fewer of magic items than the list allows." },
  { n: 6, name: "Whispers at Court", effect: "May not be the army's General while any other character could be." },
];
const HONOUR_CAP = 3;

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
const RETINUE_MAX = 3;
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
const DISGRACE_CAP = 3;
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
const WAAAGH_TIERS = [
  { at: 0, name: "Just Anuvver Boss", gain: null },
  { at: 3, name: "Gettin' a Reputation", gain: "+1 Leadership. The lads have started listening." },
  { at: 6, name: "Big an' Mean", gain: "+1 Strength." },
  { at: 9, name: "Dead 'Ard", gain: "+1 Wound." },
  { at: 12, name: "Da Biggest an' Da Best", gain: "+1 Attack." },
];
const WAAAGH_MAX = 14;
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
const CHALLENGE_AFTER = 2;
const CHALLENGE_FROM_SIZE = 3;
/* Settling a challenge settles nothing: the lads are still bored, and
   the next one who fancies it is bolder than the last. Only an actual
   battle puts the counter back to nothing, which is the whole point —
   there is no way to hold the job except to keep finding fights. */
const RESTLESS_CAP = 6;
const DEPOSED_SIZE = 3;
const SEND_OFF_COST = 3;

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

const DEEDS = [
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

const BROKEN_WORDS = [
  { n: 1, name: "A Promise Unkept", effect: "−1 Leadership." },
  { n: 2, name: "The Court's Doubt", effect: "−1 Weapon Skill." },
  { n: 3, name: "A Name Diminished", effect: "−1 Initiative." },
  { n: 4, name: "The Ithilmar Reclaimed", effect: "−1 to armour value. The finer harness has gone to someone thought worthier of it." },
  { n: 5, name: "Spears Withheld", effect: "May carry 10 points fewer of magic items than the list allows." },
  { n: 6, name: "Passed Over", effect: "May not be the army's General while any other character could be." },
];
const BROKEN_CAP = 3;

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
const TRACK_ROLE = {
  warboss:  { name: "Warboss",  of: (g) => isGreenskin(g),  one: true },
  champion: { name: "champion", of: (g) => isChaos(g),      one: true },
  prince:   { name: "prince",   of: (g) => isHighElf(g),    one: true },
  knight:   { name: "knight",   of: (g) => isBretonnian(g), one: false },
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
const GIFTS = [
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


BIOME_OF["t-stand-in-waste"] = "chaos-waste"; BIOME_OF["t-stand-in-waste-2"] = "chaos-waste";
export { isWoodElf, favourLean, favourStep, favourOf, FAVOUR_MIN, FAVOUR_MAX, BIOME_OF, FAVOUR_STEPS };