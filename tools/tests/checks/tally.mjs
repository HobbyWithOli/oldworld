/* What a kill is worth.

   Victory points used to be worked out on paper and typed into a form
   after the game. Then they were tapped into that form. Now they are
   claimed as the battle is played, and the only thing anybody taps is
   the enemy unit they have just destroyed: what it cost, the colours
   it was carrying, and their General if he was standing in it, are all
   read off the roster that unit came from. Generals Companion p27. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");


const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const grabAll = (from, to) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error(`cannot find ${a < 0 ? from : to}`);
  return src.slice(a, b);
};
fs.writeFileSync("./_tally.mjs",
  grabAll("const tnum = (v) =>", "\n") + "const num = tnum;\n" +
  grabAll("const BATTLE_MARCH_MAX = ", "\n") +
  grabAll("const unitPer = ", "\nconst spentOn") +
  grabAll("const rosterOf = ", "\nconst catalogueOf") +
  grabAll("const charactersOf = ", "/* The characters who may ride") +
  grabAll("/* What a unit is worth to whoever kills it", "/* What killing the right thing pays") +
  grabAll("/* What killing the right thing pays", "/* Everything killing one unit is worth") +
  grabAll("/* Everything killing one unit is worth", "\nfunction DeployMap") +
  grabAll("/* Where a beaten army falls back to", "\n  const resolveBattle") +
  "\nexport { bountyOn, bountyParts, carriesStandard, carriesBattleStandard," +
  " generalOf, isTheGeneral, vpPerTurnHeld, unitPts, VP_AT, vpScale, drawRetreat, bountyMark, PRIZE };\n");
const M = await import("./_tally.mjs");
const { bountyOn, bountyParts, carriesStandard, carriesBattleStandard,
        generalOf, isTheGeneral, vpPerTurnHeld, vpScale, VP_AT } = M;
/* Two sizes of game, two sets of figures. */
const MARCH = 500, FIELD = 1000;

let bad = 0;
const eq = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${ok ? "" : `  → ${JSON.stringify(got)} wanted ${JSON.stringify(want)}`}`);
};

// ---- the book's figures, which are not one set -------------------------
eq("in a Battle March the enemy General is 50", VP_AT.march.general, 50);
eq("...and a standard claimed is 25", VP_AT.march.banner, 25);
eq("with larger armies the General is 100", VP_AT.field.general, 100);
eq("...and a standard claimed is 50", VP_AT.field.banner, 50);
eq("500 points is a Battle March", vpScale(500), VP_AT.march);
eq("750 is the largest one there is", vpScale(750), VP_AT.march);
eq("751 is a battle of larger armies", vpScale(751), VP_AT.field);
eq("and so is 1000", vpScale(1000), VP_AT.field);
eq("a treasure trove is 10 a turn", vpPerTurnHeld({ kind: "troves" }), 10);
eq("a strategic landmark is 25 a turn", vpPerTurnHeld({ kind: "landmark" }), 25);

/* Roster rows as the app writes them: the options they were built with,
   and opts marking which were taken, by index. */
const OPTS = [{ label: "Hand weapons" }, { label: "Standard bearer", pts: 5, per: "unit" },
              { label: "Musician", pts: 5, per: "unit" }];
const CHAR_OPTS = [{ label: "Lance", pts: 0 }, { label: "Battle Standard Bearer", pts: 25, per: "unit" }];
const plain = { id: "p", name: "Men-at-Arms", cat: "core", per: 4, n: 10, options: OPTS, opts: { 0: true } };
const withFlag = { ...plain, id: "f", opts: { 0: true, 1: true } };
const lord = { id: "l", name: "Paladin", cat: "character", per: 60, n: 1, options: CHAR_OPTS, opts: {} };
const bsb = { ...lord, id: "bsb", opts: { 1: true } };
const second = { id: "s2", name: "Damsel", cat: "character", per: 76, n: 1, options: CHAR_OPTS, opts: {} };

// ---- reading the colours off the row -----------------------------------
eq("a regiment that bought no standard carries none", carriesStandard(plain), false);
eq("one that did is carrying colours", carriesStandard(withFlag), true);
eq("...and that is not the army's Battle Standard", carriesBattleStandard(withFlag), false);
eq("a character upgraded to Battle Standard Bearer carries it", carriesBattleStandard(bsb), true);
eq("a character who was not does not", carriesBattleStandard(lord), false);

// ---- who leads the army ------------------------------------------------
const army = (units) => ({ rosters: { g: { units } } });
eq("with nobody nominated the first character leads",
   (generalOf(army([plain, lord, second]), "g") || {}).id, "l");
eq("nominating somebody moves it",
   (generalOf(army([plain, lord, { ...second, general: true }]), "g") || {}).id, "s2");
eq("a regiment never leads the army",
   (generalOf(army([plain]), "g") || null), null);
eq("and the General is recognised by the row, not the name",
   isTheGeneral(army([plain, lord]), "g", lord), true);
eq("...while another character is not",
   isTheGeneral(army([plain, lord, second]), "g", second), false);

// ---- what one kill is worth --------------------------------------------
const c = army([plain, withFlag, lord, bsb, second]);
eq("a plain regiment is worth what it cost", bountyOn(c, "g", plain, MARCH), 40);
eq("one carrying colours is worth 25 more", bountyOn(c, "g", withFlag, MARCH), 40 + 5 + 25);
eq("...and 50 more when the armies are larger", bountyOn(c, "g", withFlag, FIELD), 40 + 5 + 50);
eq("the General is worth 50 on top of his own points", bountyOn(c, "g", lord, MARCH), 60 + 50);
eq("...and 100 when the armies are larger", bountyOn(c, "g", lord, FIELD), 60 + 100);
eq("their Battle Standard is the standard and a bonus", bountyOn(c, "g", bsb, MARCH), 60 + 25 + 25 + 25);
eq("an ordinary character is worth only his points", bountyOn(c, "g", second, MARCH), 76);
/* A character who is both the General and the Battle Standard Bearer is
   worth both, and the standard is counted once, not twice. */
const both = { ...bsb, id: "both" };
/* 60 for the Paladin, 25 for the upgrade that makes him the Battle
   Standard Bearer, 50 for being the General and 50 for the colours. */
eq("the General carrying the Battle Standard is worth both",
   bountyOn(army([both, second]), "g", both, MARCH), 60 + 25 + 50 + 50);

// ---- and the sheet says which parts it added ---------------------------
eq("a plain regiment needs no explaining", bountyParts(c, "g", plain, MARCH), []);
eq("colours are called out", bountyParts(c, "g", withFlag, MARCH), ["standard +25"]);
eq("so is the General", bountyParts(c, "g", lord, MARCH), ["general +50"]);
eq("and the Battle Standard, not an ordinary one",
   bountyParts(army([bsb]), "g", bsb, MARCH), ["general +50", "battle standard +50"]);

/* Nothing anywhere asks a general to type a victory point total, and
   the form that used to is gone. */
eq("the tally form is gone", /tallyStep/.test(src), false);
eq("so is the field it held", /setLine\(gid, "vp"/.test(src), false);
/* A regiment you struck off is yours to put back — tapping it again
   is the correction, because that is where your thumb already is. A
   regiment struck off by somebody else is their entry, and tapping it
   must not quietly hand them their points back. */
eq("your own claim is the one that can be taken back",
   /if \(myClaim\) liveUndo\(briefAt, myClaim\.id\)/.test(src), true);
eq("and a claim is yours only if you made it",
   /e\.unitId === u\.id && e\.gid === g\.id/.test(src), true);
eq("somebody else's claim is the one that cannot be tapped",
   /disabled=\{theirClaim\}/.test(src), true);
eq("either way it stays struck through",
   /textDecoration: dead \? "line-through"/.test(src), true);

/* The ground is scored round by round, not as a running tally: one
   entry per piece of ground, and holding it again next round pays
   again. */
eq("each piece of ground is claimed for a round at a time",
   /e\.round === lv\.round && e\.objIdx === i/.test(src), true);
eq("and there is one of them per trove on the table",
   /length: sc\.objective\.n \|\| 1/.test(src), true);

/* A game is five rounds, or six above a Battle March, and Drawn-out
   Conflict adds one. So the counter has a top, where it used to climb
   for ever. */
eq("the round counter stops somewhere",
   /const roundCap = sc\.rounds \+ 1;/.test(src), true);
eq("and the button stops with it",
   /disabled=\{lv\.round >= roundCap\}/.test(src), true);

/* Dead or Fled: a regiment still on the table at the end is worth half
   its points if it is running, or if it has been cut to a quarter of
   what it started as. Half the POINTS, not half the bounty — nobody's
   General died and no colours were taken — and rounded UP. */
eq("the half-claim is half the points, rounded up",
   /Math\.ceil\(unitPts\(u\) \/ 2\)/.test(src), true);
eq("it does not pay the General or the colours on top",
   /half: 1,\s*\n\s*vp: half,/.test(src), true);
eq("a regiment already destroyed is not offered at half as well",
   /theirs\.filter\(\(u\) => !killedIds\.has\(u\.id\)\)/.test(src), true);
eq("and one counted at half cannot then be counted whole",
   /const theirClaim = \(dead && !myClaim\) \|\| halfTaken;/.test(src), true);
eq("destroyed and fleeing are kept apart in the record",
   /e\.unitId && e\.slain/.test(src) && /e\.unitId && e\.half/.test(src), true);

/* The rounding, worked out on paper from the rule's own example: a
   351-point unit is worth 176. */
eq("the book's own example comes out right", Math.ceil(351 / 2), 176);
eq("an even cost halves cleanly", Math.ceil(172 / 2), 86);
eq("an odd one rounds up", Math.ceil(173 / 2), 87);
eq("and a cheap unit still pays something", Math.ceil(35 / 2), 18);

/* The end-of-game prize is paid per regiment standing in the far
   half, so it cannot be claimed more often than you have regiments
   left to stand there: what you brought, less what is dead. */
eq("the prize is capped by what is left standing",
   /const cap = prizeCapFor\(campaign, g\.id, t\.lost, b\.motive\.key\);/.test(src), true);
eq("and the button stops at the cap", /disabled=\{full\}/.test(src), true);
eq("a claim can be taken back one at a time",
   /\.find\(\(e\) => e\.gid === g\.id && e\.prize\)/.test(src), true);
eq("prize claims are marked, so they can be counted",
   /vp: prize\.vp, prize: 1, label: prize\.label/.test(src), true);

/* ---- where the beaten go ---------------------------------------------
   Equal options, so it is a draw and not a choice. The battle is
   settled from the table now, and nothing there picks one, so this has
   to do the drawing itself rather than leaning on a pick made
   elsewhere — otherwise every retreat in the campaign goes the same
   way. */
{
  const { drawRetreat } = M;
  eq("nowhere to go is nowhere to go", drawRetreat({ options: [] }, null), null);
  eq("one way out is the way out", drawRetreat({ options: ["a"] }, null), "a");
  eq("a pick that is on the list is honoured", drawRetreat({ options: ["a", "b"] }, "b"), "b");
  eq("a pick that is not is ignored", ["a", "b"].includes(drawRetreat({ options: ["a", "b"] }, "z")), true);
  const seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(drawRetreat({ options: ["a", "b", "c"] }, null));
  eq("and with no pick it is drawn, not taken in order",
     [...seen].sort().join(""), "abc");
}

/* ---- one mark, one meaning -----------------------------------------
   A star stood for "worth more than its points", so a regiment that
   had bought a standard bearer wore the same mark as the enemy
   General and read as one. A star is the General; a flag is colours. */
{
  const { bountyMark } = M;
  const STAR = "\u2605", FLAG = "\u2691";
  eq("a plain regiment wears nothing", bountyMark(c, "g", plain), "");
  eq("colours fly a flag, not a star", bountyMark(c, "g", withFlag), FLAG);
  eq("the General wears a star, and no flag", bountyMark(c, "g", lord), STAR);
  eq("their Battle Standard flies a flag", bountyMark(army([bsb, second]), "g", bsb), STAR + FLAG);
  eq("an ordinary character wears nothing", bountyMark(c, "g", second), "");
  /* The thing that prompted this: knights with a standard bearer. */
  const knights = { id: "k", name: "Mounted Knights of the Realm", cat: "core",
                    per: 24, n: 6, options: OPTS, opts: { 0: true, 1: true } };
  eq("knights carrying colours are not mistaken for the General",
     bountyMark(army([lord, knights]), "g", knights), FLAG);
  eq("...and are still worth the 25", bountyOn(army([lord, knights]), "g", knights, MARCH) - M.unitPts(knights), 25);
eq("...or 50 with larger armies", bountyOn(army([lord, knights]), "g", knights, FIELD) - M.unitPts(knights), 50);
}

/* ---- every scenario, and what it pays --------------------------------
   Six motives, each with its own prize at the end of the game, and the
   free-form box that used to be the only way to claim any of them is
   gone. So every one of them needs either a button or a good reason
   not to have one. The numbers are read back out of each motive's own
   prose, which is what the players are reading too — if the table and
   the button ever disagree, this is where it shows. */
{
  const { PRIZE } = M;
  /* MOTIVES only: the regex below is happy to keep walking into the
     deployments and the happenings if it is not fenced in. */
  const from = src.indexOf("const MOTIVES = {");
  const seg = src.slice(from, src.indexOf("\nconst ", from + 10));
  const motives = {};
  for (const m of seg.matchAll(/\n  "?([a-z-]+)"?: \{([\s\S]*?)\n  \},/g)) {
    const body = m[2].replace(/\s+/g, " ");
    const sentence = (body.match(/([^.]*\d+ victory points[^.]*\.)/) || [])[1] || "";
    motives[m[1]] = { says: Number((sentence.match(/(\d+) victory points/) || [])[1]) || null, sentence };
  }
  eq("all six motives are accounted for", Object.keys(motives).length, 6);

  for (const [key, m] of Object.entries(motives)) {
    const prize = PRIZE[key];
    if (key === "lost-riches") {
      /* Not a prize of its own: it makes the troves and the landmark
         worth more, and those buttons already know their own value. */
      eq(`${key} needs no button of its own`, !!prize, false);
      eq(`${key} doubles the trove instead`, m.says, 20);
      continue;
    }
    if (m.says === null) {
      eq(`${key} pays nothing but the ground, and offers nothing`, !!prize, false);
      continue;
    }
    eq(`${key} has a button`, !!prize, true);
    eq(`${key} pays what its own table says`, prize && prize.vp, m.says);
    eq(`${key} says what it is for`, !!(prize && prize.label && prize.label.length > 3), true);
  }
  /* And the per-turn objectives, which Lost Riches is the one thing
     that changes. */
  eq("a trove is 10 a turn", vpPerTurnHeld({ kind: "troves" }), 10);
  eq("a landmark is 25", vpPerTurnHeld({ kind: "landmark" }), 25);
}

console.log(bad ? `\n${bad} FAILED` : "\nwhat a kill is worth: all good");
process.exit(bad ? 1 : 0);
