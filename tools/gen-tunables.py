#!/usr/bin/env python3
"""Turn the campaign's balance constants into a tuning layer.

The app's numbers and tables live as module constants, which is the
right place for them: they are the book. Balancing a campaign that is
already being played means changing them without a release, so each
one becomes a `let` that a tuning map in the campaign document can
override, with the book's value kept beside it as the floor.

Run from the repo root. Idempotent: running it twice changes nothing.
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
APP = HERE.parent / "src" / "app.jsx"

# key -> (group, label). The order here is the order on the dashboard.
TUNABLES = [
    # --- the battle ------------------------------------------------
    ("VP_AT",              "Victory points", "What a General and colours are worth, by size of game"),
    ("PRIZE",              "Victory points", "What each scenario pays at the end"),
    ("BATTLE_MARCH_ROUNDS","Victory points", "Rounds in a Battle March"),
    ("STANDARD_ROUNDS",    "Victory points", "Rounds in a standard battle"),
    ("BATTLE_MARCH_MAX",   "Victory points", "The muster a Battle March stops at"),

    # --- what an army may bring ------------------------------------
    ("MUSTER_LADDER",      "Muster", "The musters a campaign can be set to"),
    ("DEFAULT_MUSTER",     "Muster", "What a new campaign starts at"),
    ("MUSTER_UP",          "Muster", "How much one step up the ladder is worth"),
    ("MUSTER_UP_BASE",     "Muster", "What that step costs in campaign points"),
    ("BM_MIN_UNITS",       "Muster", "Non-character units a Battle March needs"),
    ("STD_MIN_UNITS",      "Muster", "Non-character units a standard army needs"),
    ("STD_CAT",            "Muster", "The Grand Army percentages"),
    ("BM_SINGLE",          "Muster", "What one unit may take up, in a Battle March"),

    # --- the war chest ---------------------------------------------
    ("UPGRADES",           "War chest", "What campaign points can be spent on"),
    ("CP_GROUND_FULL",     "War chest", "Regions paid at the full rate"),
    ("CP_FOUGHT",          "War chest", "Earned for fighting a battle"),
    ("CP_WON",             "War chest", "Earned on top for winning it"),
    ("CP_SUPPLY_SHORT",    "War chest", "A supply line this long pays"),
    ("CP_SUPPLY_LONG",     "War chest", "And this long pays double"),
    ("DEPOT_CAP",          "War chest", "How far a depot reaches"),
    ("SUPPLY_CAP",         "War chest", "How far a supply line reaches"),
    ("STRANDED_PENALTY",   "War chest", "What being cut off costs"),

    # --- marching ---------------------------------------------------
    ("ROAD_MODIFIER",      "The march", "What each kind of going does to the roll"),
    ("FORCED_MARCH",       "The march", "The forced march table"),
    ("STAGNATION",         "The march", "What an army that sits still suffers"),
    ("D100",               "The march", "The hundred things that happen on a road"),
    ("PERILS",             "The march", "The perils of each kind of country"),

    # --- the scenario ------------------------------------------------
    ("MOTIVES",            "Scenarios", "Why the battle is being fought"),
    ("DEPLOYMENTS",        "Scenarios", "The deployment maps"),
    ("HAPPENINGS",         "Scenarios", "The Random Happenings tables"),
    ("FIRST_TURN",         "Scenarios", "Who goes first, and why"),
    ("LANDMARK_PROPS",     "Scenarios", "What a strategic landmark does"),
    ("DEPLOYMENT_OF_BIOME","Scenarios", "Which map each kind of country draws"),
    ("HAPPENING_OF_BIOME", "Scenarios", "Which happenings table it draws"),
    ("TERRAIN_KIT",        "Scenarios", "What terrain stands on each kind of table"),
    ("TBL",                "Scenarios", "The size of the table, in inches"),

    # --- the year ----------------------------------------------------
    ("BOONS",              "The year", "What a smaller army is owed"),
    ("SEASON_RULES",       "The year", "What each season does"),

    # --- Bretonnia ---------------------------------------------------
    ("VIRTUES",            "Bretonnia", "The virtues a knight may take"),
    ("HONOURS",            "Bretonnia", "Honours won in the field"),
    ("DISGRACES",          "Bretonnia", "Disgraces earned in it"),
    ("HONOUR_CAP",         "Bretonnia", "Honours a knight may hold"),
    ("DISGRACE_CAP",       "Bretonnia", "Disgraces before it tells"),
    ("RETINUE_MAX",        "Bretonnia", "Knights in a retinue"),

    # --- Wood Elves ---------------------------------------------------
    ("FAVOUR_GROUND",      "Wood Elves", "What ground does to Athel Loren's favour"),
    ("FAVOUR_LAND",        "Wood Elves", "What holding land does to it"),
    ("FAVOUR_STEPS",       "Wood Elves", "The steps of favour, and what each grants"),
    ("FAVOUR_MIN",         "Wood Elves", "How far it can fall"),
    ("FAVOUR_MAX",         "Wood Elves", "How far it can rise"),
    ("DEEDS",              "Wood Elves", "Deeds the forest remembers"),
    ("BROKEN_WORDS",       "Wood Elves", "Words broken before it"),
    ("BROKEN_CAP",         "Wood Elves", "How many before the forest turns"),

    # --- Orcs & Goblins ------------------------------------------------
    ("WAAAGH_TIERS",       "Orcs & Goblins", "The tiers of the Waaagh"),
    ("WAAAGH_MAX",         "Orcs & Goblins", "Where it tops out"),
    ("CHALLENGE_AFTER",    "Orcs & Goblins", "Losses before a challenge comes"),
    ("CHALLENGE_FROM_SIZE","Orcs & Goblins", "The size a challenger needs"),
    ("RESTLESS_CAP",       "Orcs & Goblins", "How restless the lads get"),
    ("DEPOSED_SIZE",       "Orcs & Goblins", "What it takes to depose a boss"),
    ("SEND_OFF_COST",      "Orcs & Goblins", "What seeing one off costs"),

    # --- Chaos ----------------------------------------------------------
    ("GIFTS",              "Chaos", "The gifts of the gods"),
    ("PATRONS",            "Chaos", "The patrons, and what they ask"),
    ("PLOYS",              "Chaos", "The ploys available to them"),
    ("TRACK_ROLE",         "Chaos", "What each faction's track is called"),
]

MARK = "/* ---- the tuning layer"


def main():
    src = APP.read_text(encoding="utf-8")
    if MARK in src:
        print("already generated — nothing to do")
        return 0

    missing = [k for k, _, _ in TUNABLES
               if not re.search(rf"^const {k} = ", src, re.M)]
    if missing:
        print("not declared as plain module constants:", ", ".join(missing))
        return 1

    # 1. each one becomes reassignable, so an override can land on it
    last = 0
    for key, _, _ in TUNABLES:
        src, n = re.subn(rf"^const {key} = ", f"let {key} = ", src, count=1, flags=re.M)
        assert n == 1, key
        last = max(last, src.index(f"let {key} = "))

    # 2. the registry goes at the very end of the file. Not merely after
    #    the last constant: the harnesses slice this source between
    #    marker strings, and a block sitting in the middle lands inside
    #    whatever span happens to straddle it.
    end = len(src)

    lines = [
        "",
        "/* ---- the tuning layer ------------------------------------------------",
        "   Every number and table above is the book. A campaign being played is",
        "   allowed to disagree with the book — that is what balancing is — so",
        "   each one can be overridden from the campaign document, and the book's",
        "   own value is kept here beside it to fall back to.",
        "",
        "   Generated by tools/gen-tunables.py. Add a constant to the list there",
        "   rather than by hand, so the defaults and the setters cannot drift",
        "   apart from each other. */",
        "const TUNABLES = [",
    ]
    for key, group, label in TUNABLES:
        lines.append(
            f'  {{ key: "{key}", group: "{group}", label: "{label}",'
            f' read: () => {key}, write: (v) => {{ {key} = v; }} }},'
        )
    lines += [
        "];",
        "",
        "const TUNE_INDEX = Object.fromEntries(TUNABLES.map((t) => [t.key, t]));",
        "/* Taken once, at load, before anything has had a chance to override.",
        "   These are the book, and nothing may write through them: an override",
        "   replaces a value, it never edits one in place. */",
        "const TUNE_BOOK = Object.fromEntries(TUNABLES.map((t) => [t.key, t.read()]));",
        "",
        "/* Some values are worked out from others, so an override upstream has to",
        "   be followed downstream or the two disagree. */",
        "const TUNE_DERIVED = () => {",
        "  MUSTER_CEILING = MUSTER_LADDER[MUSTER_LADDER.length - 1];",
        "};",
        "",
        "/* Called during render from the campaign's own state, so every read in",
        "   that render sees the same values. Idempotent, and cheap: it assigns",
        "   references, it does not walk the tables. */",
        "let TUNE_AT = null;",
        "const applyTuning = (tuning) => {",
        "  const t = tuning && typeof tuning === \"object\" ? tuning : {};",
        "  if (TUNE_AT === t) return;",
        "  TUNE_AT = t;",
        "  for (const spec of TUNABLES) {",
        "    const over = t[spec.key];",
        "    spec.write(over === undefined || over === null ? TUNE_BOOK[spec.key] : over);",
        "  }",
        "  TUNE_DERIVED();",
        "};",
        "",
        "/* What a value is now, and what the book says, for the dashboard. */",
        "const tunedNow = (key) => (TUNE_INDEX[key] ? TUNE_INDEX[key].read() : undefined);",
        "const tuneBook = (key) => TUNE_BOOK[key];",
        "const tuneChanged = (tuning, key) =>",
        "  !!tuning && tuning[key] !== undefined && tuning[key] !== null;",
        "",
    ]
    src = src[:end] + "\n".join(lines) + "\n" + src[end:]
    APP.write_text(src, encoding="utf-8")
    print(f"tuning layer built over {len(TUNABLES)} constants")
    return 0


if __name__ == "__main__":
    sys.exit(main())
