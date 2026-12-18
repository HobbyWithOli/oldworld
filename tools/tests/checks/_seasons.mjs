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

const ROAD_MODIFIER = { land: 0, mountain: -10, sea: -5 };

const SUPPLY_CAP = 10;
const STRANDED_PENALTY = -10;
const supplyBonus = (line, cap = SUPPLY_CAP) =>
  line && line.connected ? Math.min(cap, line.length) : STRANDED_PENALTY;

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

const SEASON_RULES = {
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


const ROUTES = [{"id":"r-000","a":"t-the-goromadny","b":"t-troll-country","kind":"land"},{"id":"r-001","a":"t-the-goromadny","b":"t-world-s-edge-mountains-north","kind":"mountain"},{"id":"r-002","a":"t-westerland","b":"t-couronne-gisoreux","kind":"land"},{"id":"r-003","a":"t-westerland","b":"t-middenland-talabecland","kind":"land"},{"id":"r-004","a":"t-troll-country","b":"t-praag","kind":"land"},{"id":"r-005","a":"t-troll-country","b":"t-world-s-edge-mountains-north","kind":"mountain"},{"id":"r-006","a":"t-troll-country","b":"t-middenland-talabecland","kind":"land"},{"id":"r-007","a":"t-praag","b":"t-world-s-edge-mountains-north","kind":"mountain"},{"id":"r-008","a":"t-praag","b":"t-middenland-talabecland","kind":"land"},{"id":"r-009","a":"t-praag","b":"t-peak-pass","kind":"mountain"},{"id":"r-010","a":"t-world-s-edge-mountains-north","b":"t-peak-pass","kind":"mountain"},{"id":"r-011","a":"t-world-s-edge-mountains-north","b":"t-crooked-moon-territory","kind":"mountain"},{"id":"r-012","a":"t-lyonesse","b":"t-couronne-gisoreux","kind":"land"},{"id":"r-013","a":"t-lyonesse","b":"t-bilbali-novareno","kind":"sea"},{"id":"r-014","a":"t-couronne-gisoreux","b":"t-middenland-talabecland","kind":"land"},{"id":"r-015","a":"t-couronne-gisoreux","b":"t-bretonnia-south","kind":"land"},{"id":"r-016","a":"t-couronne-gisoreux","b":"t-athel-loren","kind":"land"},{"id":"r-017","a":"t-couronne-gisoreux","b":"t-averland-stirland","kind":"land"},{"id":"r-018","a":"t-middenland-talabecland","b":"t-peak-pass","kind":"mountain"},{"id":"r-019","a":"t-middenland-talabecland","b":"t-averland-stirland","kind":"land"},{"id":"r-020","a":"t-peak-pass","b":"t-crooked-moon-territory","kind":"mountain"},{"id":"r-021","a":"t-peak-pass","b":"t-averland-stirland","kind":"mountain"},{"id":"r-022","a":"t-crooked-moon-territory","b":"t-averland-stirland","kind":"mountain"},{"id":"r-023","a":"t-crooked-moon-territory","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-024","a":"t-crooked-moon-territory","b":"t-mad-dog-pass","kind":"mountain"},{"id":"r-025","a":"t-bilbali-novareno","b":"t-bretonnia-south","kind":"land"},{"id":"r-026","a":"t-bilbali-novareno","b":"t-estalia","kind":"sea"},{"id":"r-027","a":"t-bretonnia-south","b":"t-athel-loren","kind":"land"},{"id":"r-028","a":"t-bretonnia-south","b":"t-estalia","kind":"land"},{"id":"r-029","a":"t-bretonnia-south","b":"t-miragliano","kind":"land"},{"id":"r-030","a":"t-bretonnia-south","b":"t-tilea","kind":"land"},{"id":"r-031","a":"t-athel-loren","b":"t-averland-stirland","kind":"land"},{"id":"r-032","a":"t-athel-loren","b":"t-the-border-princes","kind":"land"},{"id":"r-033","a":"t-athel-loren","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-034","a":"t-athel-loren","b":"t-miragliano","kind":"land"},{"id":"r-035","a":"t-athel-loren","b":"t-tilea","kind":"land"},{"id":"r-036","a":"t-averland-stirland","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-037","a":"t-the-border-princes","b":"t-black-fire-pass","kind":"mountain"},{"id":"r-038","a":"t-the-border-princes","b":"t-mad-dog-pass","kind":"mountain"},{"id":"r-039","a":"t-the-border-princes","b":"t-tilea","kind":"land"},{"id":"r-040","a":"t-the-border-princes","b":"t-dragonback-mountains","kind":"mountain"},{"id":"r-041","a":"t-the-border-princes","b":"t-the-badlands","kind":"land"},{"id":"r-042","a":"t-black-fire-pass","b":"t-mad-dog-pass","kind":"mountain"},{"id":"r-043","a":"t-mad-dog-pass","b":"t-the-badlands","kind":"mountain"},{"id":"r-044","a":"t-estalia","b":"t-miragliano","kind":"land"},{"id":"r-045","a":"t-estalia","b":"t-tilea","kind":"sea"},{"id":"r-046","a":"t-miragliano","b":"t-tilea","kind":"land"},{"id":"r-047","a":"t-tilea","b":"t-dragonback-mountains","kind":"mountain"},{"id":"r-048","a":"t-tilea","b":"t-the-badlands","kind":"sea"},{"id":"r-049","a":"t-dragonback-mountains","b":"t-the-badlands","kind":"mountain"},{"a":"t-the-sarl-coast","b":"t-lyonesse","kind":"sea","id":"r-050"},{"a":"t-the-sarl-coast","b":"t-couronne-gisoreux","kind":"sea","id":"r-051"},{"a":"t-the-sarl-coast","b":"t-westerland","kind":"sea","id":"r-052"},{"a":"t-baersonling-moors","b":"t-westerland","kind":"sea","id":"r-053"},{"a":"t-the-graeling-spur","b":"t-the-goromadny","kind":"mountain","id":"r-054"},{"a":"t-the-sarl-coast","b":"t-baersonling-moors","kind":"land","id":"r-055"},{"a":"t-baersonling-moors","b":"t-the-skaeling-fjords","kind":"land","id":"r-056"},{"a":"t-baersonling-moors","b":"t-bjornling-reach","kind":"land","id":"r-057"},{"a":"t-baersonling-moors","b":"t-troll-country","kind":"land","id":"r-058"},{"a":"t-the-skaeling-fjords","b":"t-bjornling-reach","kind":"land","id":"r-059"},{"a":"t-bjornling-reach","b":"t-the-graeling-spur","kind":"land","id":"r-060"},{"a":"t-bjornling-reach","b":"t-troll-country","kind":"land","id":"r-061"},{"a":"t-the-graeling-spur","b":"t-troll-country","kind":"land","id":"r-062"}];
export { SEASON_RULES, seasonOf, seasonRule, goingFor, routeShut, supplyNow, isHighland, BIOME_OF, dateOf, ROAD_MODIFIER, supplyBonus, shutRouteIds, ROUTES, CLIMATE, climateOf, seasonBattle, HEAT_GROUND };