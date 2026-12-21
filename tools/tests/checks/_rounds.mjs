const MONTHS = [
  { name: "Jahrdrung",  gloss: "Year-Turn",      season: "Spring" },
  { name: "Pflugzeit",  gloss: "Plough-Tide",    season: "Spring" },
  { name: "Sigmarzeit", gloss: "Sigmar-Tide",    season: "Spring" },
  { name: "Sommerzeit", gloss: "Summer-Tide",    season: "Summer" },
  { name: "Vorgeheim",  gloss: "Fore-Mystery",   season: "Summer" },
  { name: "Nachgeheim", gloss: "After-Mystery",  season: "Summer" },
  { name: "Erntezeit",  gloss: "Harvest-Tide",   season: "Autumn" },
  { name: "Brauzeit",   gloss: "Brew-Month",     season: "Autumn" },
  { name: "Kaldezeit",  gloss: "Chill-Month",    season: "Autumn" },
  { name: "Ulriczeit",  gloss: "Ulric-Tide",     season: "Winter" },
  { name: "Vorhexen",   gloss: "Fore-Witching",  season: "Winter" },
  { name: "Nachexen",   gloss: "After-Witching", season: "Winter" },
];
const FIRST_YEAR = 2276;
const dateOf = (round) => {
  const i = Math.max(0, (Number(round) || 1) - 1);
  const m = MONTHS[i % MONTHS.length];
  const year = FIRST_YEAR + Math.floor(i / MONTHS.length) + (i % MONTHS.length === 11 ? 1 : 0);
  return { ...m, year, month: m.name };
};
const dateLabel = (round) => {
  const d = dateOf(round);
  return `${d.name} ${d.year} IC`;
};

let ROAD_MODIFIER = { land: 0, mountain: -10, sea: -5 };

let SUPPLY_CAP = 10;
let STRANDED_PENALTY = -10;
const supplyBonus = (line, cap = SUPPLY_CAP) =>
  line && line.connected ? Math.min(cap, line.length) : STRANDED_PENALTY;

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


const bandOf = (n) => (n <= 40 ? 'ill' : n <= 60 ? 'even' : 'fair');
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

/* ---- the seasons ----------------------------------------------------
   A round is a month and three rounds make a season, so the year turns
   four times in twelve rounds. Every season leans on the road and on
   the table at once, and both stack with whatever the Random Happenings
   throw up: the season is the ground the campaign is fought on, the
   happening is the day you fought on it. */

/* The high country. A pass between two of these is a pass between
   people who live up there; a pass to anywhere else climbs out of the
   mountains, and winter takes it away. */
const HIGHLAND = new Set(["mountain", "pass"]);
const isHighland = (territoryId) => HIGHLAND.has(BIOME_OF[territoryId]);

let SEASON_RULES = {
  Spring: {
    blurb: "The thaw. The roads are mud to the axle and every ford is running.",
    going: { land: -5 },
    road: "Road marches are −5 while the ground drains. Passes and crossings are no worse than usual.",
    battle: [
      "Mud underfoot: infantry are −1 to charge distance.",
      "War machines may not move and fire in the same turn.",
    ],
  },
  Summer: {
    blurb: "The campaigning season. Hard roads, long days and no excuse left not to march.",
    going: {},
    road: "Nothing. This is the season armies were made for.",
    battle: [
      "Heat and dust: in farmland, badlands or arid hills, a unit that marches must pass a Leadership test or, in your following turn, any charge it makes counts as a disordered charge.",
    ],
  },
  Autumn: {
    blurb: "The rains and the first gales. The harvest is in and the sea turns against sailors.",
    going: { sea: -10 },
    road: "Sea crossings are −15 once the autumn gales are up.",
    battle: [
      "Low cloud and rain: an extra −1 to hit at long range.",
      "Black powder weapons misfire on a 1 or a 2.",
    ],
  },
  Winter: {
    blurb: "Winter quarters. The passes fill, the sea closes, and an army that keeps marching pays for every mile of it.",
    going: { mountain: -15, sea: -15 },
    closes: true,
    halveSupply: true,
    quarters: true,
    road: "Mountain passes are −25 and sea crossings −20 \u2014 and a pass that climbs out of the high country is shut altogether until the thaw.",
    battle: [
      "The supply bonus is halved, rounding down: a long line home counts for little and a short one for nothing.",
      "An army holding in a region its own general owns takes no camp rot \u2014 wintering is what armies are supposed to do.",
    ],
  },
};

/* ---- climate --------------------------------------------------------
   The same season is not the same weather everywhere. Winter bites
   harder the further north you go, and the southern summer is the one
   that kills men in armour. Three bands, assigned by hand rather than
   worked out from the map, because the Old World does not lay its
   climates out in neat latitudes: the Border Princes bake while the
   Goromadny is arctic a few regions from Imperial farmland.

   The Crooked Moon is southern and high at once. It takes no heat,
   because the heat only reaches farmland, badlands and arid hills and
   it is none of those — the altitude does the work by itself. */
const CLIMATE = {
  // the far north: Norsca, the Troll Country and the Kislevite marches
  "t-the-sarl-coast": "north",
  "t-baersonling-moors": "north",
  "t-the-skaeling-fjords": "north",
  "t-bjornling-reach": "north",
  "t-the-graeling-spur": "north",
  "t-troll-country": "north",
  "t-praag": "north",
  "t-the-goromadny": "north",
  // temperate: the Empire, Bretonnia and the forest
  "t-westerland": "temperate",
  "t-couronne-gisoreux": "temperate",
  "t-lyonesse": "temperate",
  "t-bretonnia-south": "temperate",
  "t-middenland-talabecland": "temperate",
  "t-averland-stirland": "temperate",
  "t-athel-loren": "temperate",
  "t-world-s-edge-mountains-north": "temperate",
  "t-peak-pass": "temperate",
  // the south: the Tilean and Estalian coasts, the Badlands and the passes
  "t-estalia": "south",
  "t-bilbali-novareno": "south",
  "t-tilea": "south",
  "t-miragliano": "south",
  "t-the-badlands": "south",
  "t-dragonback-mountains": "south",
  "t-mad-dog-pass": "south",
  "t-black-fire-pass": "south",
  "t-the-border-princes": "south",
  "t-crooked-moon-territory": "south",
};
const climateOf = (territoryId) => CLIMATE[territoryId] || "temperate";
const CLIMATE_NAME = { north: "the far north", temperate: "temperate country", south: "the south" };

/* ---- how the season looks ------------------------------------------
   A frame around the map and a little weather drifting over it. The
   map itself is never tinted hard enough to change how the ground
   reads: the colours below sit at a few percent, and the frame does
   the work. Everything here is decoration and nothing in it can be
   clicked.

   The motion is CSS keyframes on a dozen or so spans rather than
   anything per-frame in JavaScript, because six people will have
   this open on phones for an evening. It is turned off entirely for
   anyone who has asked their system for less movement. */
const SEASON_LOOK = {
  Spring: {
    edge: "#5f8c49", glow: "rgba(95,140,73,0.34)", wash: "rgba(140,180,110,0.06)",
  },
  Summer: {
    edge: "#b8891a", glow: "rgba(184,137,26,0.30)", wash: "rgba(206,170,70,0.055)",
  },
  Autumn: {
    edge: "#9c4f14", glow: "rgba(156,79,20,0.34)", wash: "rgba(176,110,50,0.06)",
  },
  Winter: {
    edge: "#6f9ec4", glow: "rgba(111,158,196,0.38)", wash: "rgba(150,185,215,0.07)",
  },
};
const seasonLook = (round) => SEASON_LOOK[seasonOf(round)] || SEASON_LOOK.Summer;

/* ---- the furniture an old chart carries ----------------------------
   Engravings in the sea, where a chart engraver would have put them.
   They live in the map's own coordinates, so they pan and zoom with
   the country rather than floating over the window, and they sit in
   the roomiest water on the board — found by measuring how far each
   patch of sea is from the nearest coast rather than by eye.

   The compass rose is always there, because a chart has one. The
   rest keep the sailing season: the fleet puts to sea in spring, the
   sun stands over summer, the serpent comes with the autumn gales
   that cost a crossing fifteen, and a ship lies beset in the ice of
   the far north in winter. All public domain; see art/CREDITS.md.

   They are white ink on transparency, used as masks with the
   season's colour painted through, so one file serves every season.
   The plates that came with a hatched background have their edges
   feathered, so what sits in the water is a patch of weather rather
   than a rectangle nailed to the chart. */
const CHART_ART = {
  compass:  { file: "art/compass.png",  w: 518, h: 518 },
  ships:    { file: "art/ships.png",    w: 858, h: 708 },
  sun:      { file: "art/sun.png",      w: 460, h: 449 },
  serpent:  { file: "art/serpent.png",  w: 671, h: 480 },
  icebound: { file: "art/icebound.png", w: 654, h: 613 },
  cartouche:{ file: "art/cartouche.png",w: 912, h: 412 },
};
/* x, y and width in board units; the board is 677 by 765. */
const CHART_PLACES = {
  /* Measured, not judged by eye: the three roomiest pieces of water
     that are clear of land and of the panel, with the centre kept 88
     units in from the paper's edge. The border is NOT an obstacle —
     it is drawn over these, and an ornament running half under a
     frame is what a real chart looks like. Pulling them inward to
     dodge the border was the mistake: it put the serpent across
     Tilea and ran the fleet aground. */
  compass:  { x: 588, y: 665, w: 100 },   // the south-eastern ocean, room 96
  ships:    { x:  94, y: 676, w: 142 },   // the southern water, room 95
  sun:      { x:  76, y:  78, w: 104 },   // unused: the sun is in the frame now
  serpent:  { x:  94, y: 676, w: 150 },   // the same southern water
  icebound: { x:  88, y:  88, w:  94 },   // the frozen north-west, room 65
};
const SEASON_CHART = {
  Spring: ["compass", "ships"],
  Summer: ["compass"],            // the sun has gone to the corner
  Autumn: ["compass", "serpent"],
  Winter: ["compass", "icebound"],
};

/* The border the chart carries, one per season, in the plants of the
   month. The Imperial calendar is a farming calendar — Pflugzeit is
   plough-time and Erntezeit is harvest — so the frame keeps the same
   year the rounds do: roses budding in spring, the sun at its height
   in summer, wheat cut in autumn, bare stems in winter.

   Each is composed as a finished plate at the board's own proportions,
   because the nine-slicing, tiling and mirroring that make a border
   out of a printer’s ornament are not things SVG will do at runtime.
   White ink, painted through with the season’s colour, exactly as the
   compass and the sea creatures are. */
const FRAME_ART = {
  Spring: { file: "art/frame-spring.png", note: "rose corners" },
  Summer: { file: "art/frame-summer.png", note: "the sun, and a rule" },
  Autumn: { file: "art/frame-autumn.png", note: "wheat and roses" },
  Winter: { file: "art/frame-winter.png", note: "a bare trellis" },
};
const frameFor = (round) => FRAME_ART[seasonOf(round)] || FRAME_ART.Summer;
const chartFor = (round) => SEASON_CHART[seasonOf(round)] || SEASON_CHART.Summer;

/* What to call the size of a battle in one phrase. Two armies that
   have both bought up are still level with each other, so this asks
   whether they differ rather than whether anybody has raised. */
const musterPhrase = (sc) => {
  const ms = Object.values((sc && sc.musters) || {});
  if (!ms.length) return `${(sc && sc.points) || 0} pts`;
  return ms.every((m) => m === ms[0]) ? `${ms[0]} pts` : "uneven muster";
};

const seasonOf = (round) => dateOf(round).season;
const seasonRule = (round) => SEASON_RULES[seasonOf(round)] || SEASON_RULES.Summer;

/* What one leg of a march costs: the terrain, the season, and the
   climate of the ground it crosses. A pass in winter is −25, and −35
   if either end of it stands in the far north. The autumn gales never
   reach a crossing with both feet in the south. */
const goingFor = (kind, round, a = null, b = null) => {
  const base = (ROAD_MODIFIER[kind] ?? 0) + (seasonRule(round).going[kind] ?? 0);
  const ends = [a, b].filter(Boolean).map(climateOf);
  if (!ends.length) return base;
  const season = seasonOf(round);
  if (season === "Winter" && kind === "mountain" && ends.includes("north")) return base - 10;
  if (season === "Autumn" && kind === "sea" && ends.every((c) => c === "south"))
    return ROAD_MODIFIER[kind] ?? 0;
  return base;
};

/* Winter shuts the passes — but only the ones that climb out of the
   mountains. Two highland regions either side of a pass are both
   already up there, and the people who live in them have crossed it in
   the snow all their lives. A pass down to the lowlands is simply gone
   until spring. */
const routeShut = (route, round) =>
  !!route && route.kind === "mountain" && !!seasonRule(round).closes &&
  !(isHighland(route.a) && isHighland(route.b));

/* Which roads are shut for a round, worked out over the whole board at
   once, because of the one thing the rule above cannot see on its own:
   no region may be left entirely cut off. The Dragonback Mountains
   reach the rest of the world by three passes and every one of them
   comes down into the lowlands, so the plain rule would bench whoever
   was standing there for the whole of winter. Where winter would take
   every road out of a region, its easiest way out is kept open — a
   track the locals keep clear, no better than it has to be. */
const shutRouteIds = (routes, round) => {
  const out = new Set();
  if (!seasonRule(round).closes) return out;
  for (const r of routes) if (routeShut(r, round)) out.add(r.id);
  const ends = [...new Set((routes || []).flatMap((r) => [r.a, r.b]))].sort();
  for (const t of ends) {
    const roads = routes.filter((r) => r.a === t || r.b === t);
    if (!roads.length || !roads.every((r) => out.has(r.id))) continue;
    const keep = roads
      .slice()
      .sort((a, b) => (ROAD_MODIFIER[b.kind] ?? 0) - (ROAD_MODIFIER[a.kind] ?? 0) ||
                      String(a.id).localeCompare(String(b.id)))[0];
    out.delete(keep.id);
  }
  return out;
};

/* Winter halves what the line home is worth, and quarters it for an
   army wintering in the far north, where the wagons mostly do not
   arrive at all. The penalty for having no line is never softened:
   being cut off in the snow is not a mercy. */
const supplyNow = (line, round, where = null, cap = SUPPLY_CAP) => {
  const b = supplyBonus(line, cap);
  if (b <= 0 || !seasonRule(round).halveSupply) return b;
  return Math.floor(b / (climateOf(where) === "north" ? 4 : 2));
};

/* What the season puts on the table here. The climate rewrites some of
   it: the southern summer is the one that kills men in armour, and the
   autumn gales never reach the south at all. The Crooked Moon is
   southern and high at once and takes no heat either way, because the
   heat only reaches farmland, badlands and arid hills. */
const HEAT_GROUND = new Set(["farmland", "badlands", "arid-hills"]);
const seasonBattle = (round, regionId = null) => {
  const lines = [...(seasonRule(round).battle || [])];
  if (!regionId) return lines;
  const season = seasonOf(round);
  const climate = climateOf(regionId);
  if (season === "Summer" && climate === "south" && HEAT_GROUND.has(BIOME_OF[regionId]))
    return ["Heat and dust, and the southern sun behind it: a unit that marches must pass a Leadership test at −1 or, in your following turn, any charge it makes counts as a disordered charge."];
  if (season === "Autumn" && climate === "south")
    return ["The autumn gales never reach this far south. The season puts nothing extra on the table here."];
  if (season === "Winter" && climate === "north")
    return [...lines, "This far north the cold is worse again: the supply bonus is quartered rather than halved, and the passes out are −35."];
  return lines;
};


const ROUTES = [{"id":"r-000","a":"t-the-goromadny","b":"t-troll-country","kind":"land"},{"id":"r-001","a":"t-the-goromadny","b":"t-world-s-edge-mountains-north","kind":"mountain"},{"id":"r-002","a":"t-westerland","b":"t-couronne-gisoreux","kind":"land"},{"id":"r-003","a":"t-westerland","b":"t-middenland-talabecland","kind":"land"},{"id":"r-004","a":"t-troll-country","b":"t-praag","kind":"land"},{"id":"r-005","a":"t-troll-country","b":"t-world-s-edge-mountains-north","kind":"mountain"},{"id":"r-006","a":"t-troll-country","b":"t-middenland-talabecland","kind":"land"},{"id":"r-007","a":"t-praag","b":"t-world-s-edge-mountains-north","kind":"mountain"},{"id":"r-008","a":"t-praag","b":"t-middenland-talabecland","kind":"land"},{"id":"r-009","a":"t-praag","b":"t-peak-pass","kind":"mountain"},{"id":"r-010","a":"t-world-s-edge-mountains-north","b":"t-peak-pass","kind":"mountain"},{"id":"r-011","a":"t-world-s-edge-mountains-north","b":"t-crooked-moon-territory","kind":"mountain"},{"id":"r-012","a":"t-lyonesse","b":"t-couronne-gisoreux","kind":"land"},{"id":"r-013","a":"t-lyonesse","b":"t-bilbali-novareno","kind":"sea"},{"id":"r-014","a":"t-couronne-gisoreux","b":"t-middenland-talabecland","kind":"land"},{"id":"r-015","a":"t-couronne-gisoreux","b":"t-bretonnia-south","kind":"land"},{"id":"r-016","a":"t-couronne-gisoreux","b":"t-athel-loren","kind":"land"},{"id":"r-017","a":"t-couronne-gisoreux","b":"t-averland-stirland","kind":"land"},{"id":"r-018","a":"t-middenland-talabecland","b":"t-peak-pass","kind":"mountain"},{"id":"r-019","a":"t-middenland-talabecland","b":"t-averland-stirland","kind":"land"},{"id":"r-020","a":"t-peak-pass","b":"t-crooked-moon-territory","kind":"mountain"},{"id":"r-021","a":"t-peak-pass","b":"t-averland-stirland","kind":"mountain"},{"id":"r-022","a":"t-crooked-moon-territory","b":"t-averland-stirland","kind":"mountain"},{"id":"r-023","a":"t-crooked-moon-territory","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-024","a":"t-crooked-moon-territory","b":"t-mad-dog-pass","kind":"mountain"},{"id":"r-025","a":"t-bilbali-novareno","b":"t-bretonnia-south","kind":"land"},{"id":"r-026","a":"t-bilbali-novareno","b":"t-estalia","kind":"sea"},{"id":"r-027","a":"t-bretonnia-south","b":"t-athel-loren","kind":"land"},{"id":"r-028","a":"t-bretonnia-south","b":"t-estalia","kind":"land"},{"id":"r-029","a":"t-bretonnia-south","b":"t-miragliano","kind":"land"},{"id":"r-030","a":"t-bretonnia-south","b":"t-tilea","kind":"land"},{"id":"r-031","a":"t-athel-loren","b":"t-averland-stirland","kind":"land"},{"id":"r-032","a":"t-athel-loren","b":"t-the-border-princes","kind":"land"},{"id":"r-033","a":"t-athel-loren","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-034","a":"t-athel-loren","b":"t-miragliano","kind":"land"},{"id":"r-035","a":"t-athel-loren","b":"t-tilea","kind":"land"},{"id":"r-036","a":"t-averland-stirland","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-037","a":"t-the-border-princes","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-038","a":"t-the-border-princes","b":"t-mad-dog-pass","kind":"mountain"},{"id":"r-039","a":"t-the-border-princes","b":"t-tilea","kind":"land"},{"id":"r-040","a":"t-the-border-princes","b":"t-dragonback-mountains","kind":"mountain"},{"id":"r-041","a":"t-the-border-princes","b":"t-the-badlands","kind":"land"},{"id":"r-042","a":"t-black-fire-pass","b":"t-mad-dog-pass","kind":"mountain"},{"id":"r-043","a":"t-mad-dog-pass","b":"t-the-badlands","kind":"mountain"},{"id":"r-044","a":"t-estalia","b":"t-miragliano","kind":"land"},{"id":"r-045","a":"t-estalia","b":"t-tilea","kind":"sea"},{"id":"r-046","a":"t-miragliano","b":"t-tilea","kind":"land"},{"id":"r-047","a":"t-tilea","b":"t-dragonback-mountains","kind":"mountain"},{"id":"r-048","a":"t-tilea","b":"t-the-badlands","kind":"sea"},{"id":"r-049","a":"t-dragonback-mountains","b":"t-the-badlands","kind":"mountain"},{"a":"t-the-sarl-coast","b":"t-lyonesse","kind":"sea","id":"r-050"},{"a":"t-the-sarl-coast","b":"t-couronne-gisoreux","kind":"sea","id":"r-051"},{"a":"t-the-sarl-coast","b":"t-westerland","kind":"sea","id":"r-052"},{"a":"t-baersonling-moors","b":"t-westerland","kind":"sea","id":"r-053"},{"a":"t-the-graeling-spur","b":"t-the-goromadny","kind":"mountain","id":"r-054"},{"a":"t-the-sarl-coast","b":"t-baersonling-moors","kind":"land","id":"r-055"},{"a":"t-baersonling-moors","b":"t-the-skaeling-fjords","kind":"land","id":"r-056"},{"a":"t-baersonling-moors","b":"t-bjornling-reach","kind":"land","id":"r-057"},{"a":"t-baersonling-moors","b":"t-troll-country","kind":"land","id":"r-058"},{"a":"t-the-skaeling-fjords","b":"t-bjornling-reach","kind":"land","id":"r-059"},{"a":"t-bjornling-reach","b":"t-the-graeling-spur","kind":"land","id":"r-060"},{"a":"t-bjornling-reach","b":"t-troll-country","kind":"land","id":"r-061"},{"a":"t-the-graeling-spur","b":"t-troll-country","kind":"land","id":"r-062"}];let MUSTER_LADDER = [500, 750, 1000, 1250, 1500, 1750, 2000];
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


export { dateOf, dateLabel, seasonOf, seasonRule, shutRouteIds, ROUTES, cpEarned, UPGRADES, goingFor, supplyNow, rollStagnation, rotAfter, ROAD_MODIFIER };