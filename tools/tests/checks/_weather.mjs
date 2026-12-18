const hashOf = (s) => {
  let h = 2166136261;
  for (let i = 0; i < (s || "").length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
};
const HAPPENINGS = {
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


export { HAPPENINGS, rolledOnce, hashOf };
