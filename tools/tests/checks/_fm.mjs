const ROAD_MODIFIER = { land: 0, mountain: -10, sea: -5 };

/* A forced march covers two regions in a round. Nothing on this table
   is good: the roll decides only how dearly the speed was bought. It
   is rolled on top of the ordinary march, not instead of it, and the
   ordinary march already carries both legs' going — two passes in a
   round is twenty off before supply is counted.

   Higher is milder, as everywhere else in the campaign. A 1 is an army
   that arrives barely able to fight. */
const FORCED_MARCH = [
  [1, "Marched to Ruin", "The army is −1 to hit and −1 Leadership for the whole battle."],
  [2, "Blown Horses", "All cavalry are −1 Movement for the battle and may not charge in the first turn."],
  [3, "The Column Came Apart", "Two units of your opponent's choice arrive at the start of your second turn."],
  [4, "Spent Before the First Blow", "The army is −1 Leadership for the first two battle rounds."],
  [5, "Stragglers All Down the Road", "One Core unit of your opponent's choice fights two models short."],
  [6, "The Baggage Never Caught Up", "The colours are still on the road. No unit in your army may claim a combat result bonus for a standard, and your Battle Standard grants none either."],
  [7, "Foundered", "One cavalry unit of your opponent's choice fights the battle two models short."],
  [8, "No Time to Scout", "You may make no scouting, vanguard or other pre-battle moves, and you deploy first."],
  [9, "Arrived Piecemeal", "Two units of your choice must be deployed after all other units on the table."],
  [10, "Weapons Still Strapped", "−1 to hit in the first round of combat, army-wide."],
  [11, "Powder Jolted Loose", "Black powder weapons misfire on a 1 or a 2 for the first two turns."],
  [12, "Axles Cracked on the Road", "War machines may not fire in your first turn."],
  [13, "Footsore", "Infantry are −1 to charge distance for the battle."],
  [14, "The General Rode Too Hard", "Your General is −1 Leadership for the battle."],
  [15, "Pickets Scattered", "Your opponent chooses which table edge you deploy from."],
  [16, "Breath and Nothing Else", "Your army may not march in its first turn."],
  [17, "Muttering in the Dark", "Your first break test is taken at −1 Leadership."],
  [18, "Lame Beasts", "Monsters and chariots may not charge in your first turn."],
  [19, "One Cart Lost", "One unit of your choice begins the battle without its standard."],
  [20, "Hard Going, No Worse", "One unit of your choice is −1 Leadership for the first battle round."],
].map(([n, title, effect]) => ({ n, title, effect }));

const rollForced = () => {
  const n = 1 + Math.floor(Math.random() * FORCED_MARCH.length);
  const e = FORCED_MARCH[n - 1];
  return { n, title: e.title, effect: e.effect };
};


export { FORCED_MARCH, rollForced, ROAD_MODIFIER };