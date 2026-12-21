const bandOf = (n) => (n <= 40 ? 'ill' : n <= 60 ? 'even' : 'fair');
const hashOf = (s) => {
  let h = 2166136261;
  for (let i = 0; i < (s || "").length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
};
let STAGNATION = [
  [1, "Rations Short", "One Core unit of your choice fights the battle one model short."],
  [2, "Idle Hands", "Your army may not march in its first turn."],
  [3, "Rust in the Scabbards", "−1 to hit in the first round of combat, army-wide."],
  [4, "Boredom and Drink", "−1 Leadership on your first break test, and your opponent adds +1 to the roll for first turn."],
  [5, "Horses Gone Soft", "All cavalry are −1 Movement for the battle."],
  [6, "The Quartermaster Fled", "Your Wizards suffer −1 to all Casting rolls for the first two battle rounds."],
  [7, "Sickness in the Lines", "Choose one Core unit; it fights the battle two models short."],
  [8, "Rumour Among the Followers", "Your army's first two panic tests are taken at −1 Leadership."],
  [9, "The Wells Ran Foul", "−1 Leadership army-wide for the first two battle rounds."],
  [10, "Nothing Left to Burn", "Your opponent chooses which table edge you deploy on, and you must place the first unit."],
  [11, "Desertion by Night", "Your opponent picks one Core unit; it does not fight this battle."],
  [12, "The Flux Takes Hold", "One unit of your opponent's choice fights at half strength, rounding down."],
  [13, "Pay Long Overdue", "No unit may be given a re-roll from any source in the first two battle rounds."],
  [14, "Beastmen in the Treeline", "One Core unit of your opponent's choice is caught on the road. It is not deployed, and instead arrives as reinforcements at the start of your second turn."],
  [15, "Warpstone in the Water", "Your General fights at −1 Leadership and −1 Attack for the battle."],
  [16, "The Camp Burns", "Your Battle Standard claims no combat result bonus this battle, and the army is −1 Leadership throughout."],
  [17, "Mutiny in the Ranks", "Your General may not use Inspiring Presence this battle, and one Core unit of your opponent's choice will not move in your first turn."],
  [18, "Plague Pits", "Two Core units each fight the battle two models short."],
  [19, "The Land Rises", "The territory your army sits in throws off your banner. It is lost, and you fight your next battle at −1 Leadership army-wide."],
  [20, "A Chaos Incursion", "Something came down out of the north while you sat. The territory is lost, and your next battle is fought at −1 to hit and −1 Leadership, army-wide."],
].map(([n, title, effect]) => ({ n, title, effect, revolt: n >= 19 }));

/* ---- boons ----------------------------------------------------------
   A general may buy his army permanently larger, so two armies that
   meet need not be the same size. The smaller one rolls here.

   One roll for every 250 points it is behind the largest army in the
   battle, so the man who has bought up twice is facing two of these
   rather than a better one. Higher is better.

   Nothing here asks for a model that was not already in the box. A
   boon makes your army better, makes theirs worse, or bends the
   terms of the battle — it never adds units, because the man who is
   giving away 250 points is exactly the man who has not got them.

   These are rolled from the battle's own seed rather than committed,
   so every device shows the same boons without anybody having to
   press anything, and they do not change if the card is reopened. */
let BOONS = [
  [1,  "Dry Powder", "Your black powder weapons do not misfire for the whole battle."],
  [2,  "Corn for the Horses", "All your cavalry are +1 Movement for the battle."],
  [3,  "They Know the Ground", "Your army treats all difficult terrain as open ground for movement."],
  [4,  "Word From the Villages", "You may re-roll the roll for first turn, and your first failed charge of the battle."],
  [5,  "The High Ground", "You choose which table edge you deploy from, and your opponent must deploy first."],
  [6,  "A Hot Meal", "Your army is +1 Leadership for the first three battle rounds."],
  [7,  "Scouts Already Out", "Up to two of your units are deployed after all others, and may not be charged in the first battle round."],
  [8,  "The Lie of the Land", "After both armies are deployed, and before the roll for first turn, you may redeploy any three of your units."],
  [9,  "Powder and Shot Aplenty", "Your missile troops and war machines re-roll failed to-hit rolls for the first two of your turns."],
  [10, "A Hedge Wizard\u2019s Help", "Once in each of your turns you may re-roll a failed Casting roll, and once in each of your opponent\u2019s turns a failed dispel attempt."],
  [11, "Stragglers in Their Column", "One enemy Core unit of your choice fights the battle two models short."],
  [12, "A Sympathetic Priest", "Your army is +1 Leadership for the whole battle."],
  [13, "Righteous Fury", "Your army is Stubborn for the first three battle rounds."],
  [14, "The Ground Is Ours", "Place two further pieces of terrain anywhere outside your opponent\u2019s deployment zone, and one enemy unit of your choice is Disrupted until the end of the first battle round."],
  [15, "Hatred of the Oppressor", "Your whole army has Hatred for the first two rounds of combat."],
  [16, "Their Powder Is Damp", "Your opponent\u2019s war machines and black powder weapons may not fire in their first two turns, and their Wizards are \u22121 to all Casting rolls for the whole battle."],
  [17, "The Enemy Overextends", "Your opponent deploys their entire army before you place a single unit, and you take the first turn."],
  [18, "A Traitor in Their Camp", "One enemy Core unit of your choice is not deployed; it arrives at the start of their second turn. Their General is \u22121 Leadership for the battle."],
  [19, "The Ground Shakes", "Every cavalry, monstrous cavalry and chariot unit in your army may re-roll its charge distance, and in the first round of combat after charging is +1 Strength and re-rolls failed to-hit rolls."],
  [20, "The Whole Land Rises", "One enemy unit of your choice fights the battle at half strength, rounding down, your army re-rolls all failed break tests, and you take the first turn."],
].map(([n, title, effect]) => ({ n, title, effect }));

/* Who is owed what. The largest army in the battle sets the mark;
   everyone below it rolls once per full 250 points of the gap.

   No two the same. The in-play table already re-rolls anything that
   has come up, and the reason holds harder here: half of these do
   not stack in any sensible way — a second "+1 Leadership for the
   whole battle" is not +2, it is a roll the man never got. Clashes
   are re-rolled with a fresh salt rather than nudged up the table,
   which would quietly bias the whole thing towards the better end. */
const boonsFor = (musters, gid, seed) => {
  const all = Object.values(musters || {});
  if (!all.length) return [];
  const top = Math.max(...all);
  const mine = musters[gid] || 0;
  const rolls = Math.min(Math.floor((top - mine) / MUSTER_UP), BOONS.length);
  const seen = new Set();
  for (let i = 0; i < rolls; i++) {
    let n = 0;
    for (let k = 0; k < 64 && (!n || seen.has(n)); k++) {
      n = (hashOf(`boon:${seed}:${gid}:${i}:${k}`) % BOONS.length) + 1;
    }
    /* Only if the hash somehow never found a free one. */
    while (seen.has(n)) n = (n % BOONS.length) + 1;
    seen.add(n);
  }
  return [...seen].sort((x, y) => x - y).map((n) => BOONS[n - 1]);
};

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


export { GIFTS, giftFor, giftAs, patronKeyOf, statDelta, roadsOf, harboursOf, fortsBuiltBy,
  cpEarned, UPGRADES, upgradeById, hasUpgrade, upgradesOf, cpOf, CP_GROUND_FULL, CP_FOUGHT, CP_WON, CP_SUPPLY_SHORT, CP_SUPPLY_LONG, MUSTER_UP, MUSTER_UP_BASE, MUSTER_CEILING, musterStepsOf, musterUpCost, musterFor, musterOf, canRaiseMuster, BOONS, boonsFor, builtRoad, kindFor, rotAfter, rollStagnation, STAGNATION, isBuiltRoad, pave, bandOf, PAVED_NOTE };