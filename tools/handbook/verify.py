# -*- coding: utf-8 -*-
"""Check the finished PDF against the campaign's own source.

Not a proofread — a comparison. Every table is counted and sampled
against rules.json, every faction table is checked to be under the
faction that actually owns it in app.jsx, and the retired wording is
searched for by hand so it cannot creep back.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
import json, re, sys
from pypdf import PdfReader

PDF = os.path.join(HERE, "The Campaign for the Old World - Handbook.pdf")
D = json.load(open(os.path.join(HERE, "rules.json"), encoding="utf-8"))
pages = [(p.extract_text() or "") for p in PdfReader(PDF).pages]
flat = [re.sub(r"\s+", " ", p) for p in pages]
whole = " ".join(flat)

bad = []
def ok(what, cond, extra=""):
    print(f"{'ok  ' if cond else 'FAIL'}  {what}" + (f"  \u2192 {extra}" if extra else ""))
    if not cond:
        bad.append(what)

def norm(t):
    """Straight and curly quotes are the same word to a reader."""
    return re.sub(r"\s+", " ", t).replace("\u2019", "'").replace("\u201c", '"') \
             .replace("\u201d", '"').lower()

flatn = [norm(t) for t in flat]
wholen = norm(whole)

def page_of(needle, after=4):
    """1-based page a phrase appears on, skipping cover and contents."""
    n = norm(needle)
    for i, t in enumerate(flatn, 1):
        if i >= after and n in t:
            return i
    return None

print("=== every table is present and complete ===")
for label, rows, field in [
    ("the d100 march", D["D100"], "title"),
    ("the forced march", D["FORCED_MARCH"], "title"),
    ("the Rot", D["STAGNATION"], "title"),
    ("the boons", D["BOONS"], "title"),
    ("the upgrades", D["UPGRADES"], "name"),
    ("the virtues", D["VIRTUES"], "name"),
    ("the ploys", D["PLOYS"], "name"),
    ("the honours", D["HONOURS"], "name"),
    ("the disgraces", D["DISGRACES"], "name"),
    ("the deeds", D["DEEDS"], "name"),
    ("the marks of shame", D["BROKEN_WORDS"], "name"),
    ("the waaagh tiers", D["WAAAGH_TIERS"], "name"),
    ("the favour steps", D["FAVOUR_STEPS"], "name"),
]:
    miss = [r[field] for r in rows if norm(r[field]) not in wholen]
    ok(f"all {len(rows)} of {label}", not miss, "missing: " + "; ".join(miss[:3]) if miss else "")

for label, items, field in [
    ("the motives", D["MOTIVES"], "name"),
    ("the deployments", D["DEPLOYMENTS"], "name"),
    ("the happenings", D["HAPPENINGS"], "name"),
    ("the biomes", D["BIOMES"], "name"),
    ("the patrons", D["PATRONS"], "name"),
]:
    miss = [v[field] for v in items.values() if norm(v[field]) not in wholen]
    ok(f"all {len(items)} of {label}", not miss, "missing: " + "; ".join(miss[:3]) if miss else "")

print("\n=== the right table under the right faction ===")
# Sections can share a page, so this works in character offsets through
# the body text rather than in page numbers.
BODY = "\n".join(flatn[3:])
def at(phrase):
    i = BODY.find(norm(phrase))
    return i if i >= 0 else None

FACTIONS = [("Bretonnia", "Bretonnia \u00b7 the Tourney"),
            ("the High Elves", "High Elves \u00b7 the Roll of Honour"),
            ("the Greenskins", "Greenskins \u00b7 Da Biggest an' Da Best"),
            ("the Wood Elves", "Wood Elves \u00b7 the Favour of Athel Loren"),
            ("Chaos", "Chaos \u00b7 the Path to Glory")]
starts = {name: at(h) for name, h in FACTIONS}
ok("all five faction sections are present", all(v is not None for v in starts.values()),
   ", ".join(f"{k}:{v}" for k, v in starts.items()))
order = sorted((v, k) for k, v in starts.items() if v is not None)

def owner_of(phrase):
    """Which faction section a phrase falls inside."""
    i = at(phrase)
    if i is None:
        return None
    who = None
    for pos, name in order:
        if pos <= i:
            who = name
    return who

for phrase, should in [
    ("Favoured of the Lady", "Bretonnia"),        # an honour
    ("The Unbroken Lance", "Bretonnia"),          # an honour
    ("Shamed in the Lists", "Bretonnia"),         # a disgrace
    ("Whispers at Court", "Bretonnia"),           # a disgrace
    ("Devotion", "Bretonnia"),                    # a virtue
    ("Aim for Helm", "Bretonnia"),                # a ploy
    ("Cut off the head!", "the High Elves"),      # a deed
    ("Bring honour to Ulthuan!", "the High Elves"),
    ("A Promise Unkept", "the High Elves"),       # a mark of shame
    ("Passed Over", "the High Elves"),
    ("Dead \u2019Ard", "the Greenskins"),             # a WAAAGH tier
    ("The Forest Marches", "the Wood Elves"),         # a favour step
    ("The Skull Road", "Chaos"),                  # a patron's path
]:
    got = owner_of(phrase)
    ok(f"{phrase!r} is under {should}", got == should, f"found under {got}")

# and nothing of one faction's strays into another's pages
for tbl, should in [(D["DEEDS"], "the High Elves"), (D["BROKEN_WORDS"], "the High Elves"),
                    (D["HONOURS"], "Bretonnia"), (D["DISGRACES"], "Bretonnia"),
                    (D["VIRTUES"], "Bretonnia"), (D["WAAAGH_TIERS"], "the Greenskins")]:
    stray = [r["name"] for r in tbl if r.get("name") and owner_of(r["name"]) != should]
    ok(f"every one of those {len(tbl)} entries is under {should}", not stray,
       "stray: " + "; ".join(f'{n} ({owner_of(n)})' for n in stray[:3]) if stray else "")

print("\n=== retired wording is gone ===")
for phrase in ["ten points of army", "at most fifteen", "take it back out",
               "Twelve of them", "Fourteen of them", "four groups",
               "A hundred campaign points", "Everyone musters to the same points",
               "Every game is played on a 6", "150 points \u2014 so a hoard"]:
    ok(f"no trace of {phrase!r}", norm(phrase) not in wholen)

# Tables the pack sends a reader to must actually be in it. These two
# were not: Pioneers rolled on a "Stagnation table" and a built road
# protected you from a "road table", and the pack has neither.
for phantom in ["Stagnation table", "road table", "Road table"]:
    ok(f"no reader is sent to a {phantom!r}", phantom not in whole,
       [l.strip() for l in whole.split("\n") if phantom in l][:2])
# Every rule the pack states has to be a rule that exists in The Old
# World. Two whole editions' worth of vocabulary used to be in here:
# units "began the battle disordered" (a disordered charge is a
# property of one charge, not a state a unit sits in — the state that
# costs a unit its Rank Bonus is Disrupted), and a boon handed out
# Power and Dispel dice, which the Old World does not use at all —
# casting and dispelling are 2D6 plus the Wizard's level.
for stray in re.finditer(r"disordered(?! charge)", whole, re.I):
    line = whole[max(0, stray.start() - 90):stray.start() + 90].replace("\n", " ")
    ok("'disordered' is only ever said of a charge", False, line)
for phantom in ["Power die", "Power dice", "Dispel die", "Dispel dice",
                "Winds of Magic", "magic phase", "Magic phase"]:
    ok(f"no {phantom!r} \u2014 the Old World has none", phantom not in whole,
       [l.strip() for l in whole.split("\n") if phantom in l][:2])

# Said once, and in one voice.
ok("the number of orders matches the number listed",
   "There are four" in whole and "one of three different actions" not in whole)
ok("the season turns four times, not the year",
   "the season turns four times" in whole and "the campaign year turns four times" not in whole)
ok("the ploys are not labelled with a die they are never rolled on",
   "Ploys · d5" not in whole and "Chosen, not rolled" in whole)
ok("winter rest is the same rule in the summary as in the prose",
   "An army that holds still takes no Rot" not in whole
   and "in a region its own general owns takes no Rot" in whole)
ok("campaign points do not claim to buy logistics only",
   "buy logistics and nothing else" not in whole)
ok("there is one table of gifts, not one per god",
   "The Gifts of Khorne" not in whole and whole.count("What is said of it") >= 1)

ok("no sub-heading marker printed literally", "##" not in whole,
   [l for l in whole.split("\n") if "##" in l][:3])

# No two of the campaign's tables may call different things by the
# same name: a general reading "Rested Horses" should not have to ask
# which table it came off.
seen = {}
clash = []
for key in ("D100", "FORCED_MARCH", "STAGNATION", "BOONS", "GIFTS"):
    for row in D[key]:
        t = row.get("title") or row.get("name")
        if t and t in seen and seen[t] != key:
            clash.append(f"{t} ({seen[t]} and {key})")
        seen[t] = key
ok("no two tables share a result's name", not clash, clash)

print("\n=== the live rules are stated ===")
for phrase in ["50 campaign points raises the muster",
               "five groups", "Boons table",
               "Each Boon may only be taken once per battle",
               "The same Boon cannot be applied more than once",
               "A Siege Train", "it is not held against you from the first turn",
               "The Ground Shakes", "The table and the format follow the campaign muster"]:
    ok(f"says {phrase!r}", norm(phrase) in wholen)

print("\n=== numbers match the code ===")
# The cost is stated twice: as a column in the table ("14 Foragers")
# and in the prose ("Foragers (14)"). Either way round counts, but it
# must be the right number and it must be beside the name.
for u in D["UPGRADES"]:
    nm, c = norm(u["name"]), u["cost"]
    forms = [f"{c} {nm}", f"{nm} ({c})"]
    found = any(f in wholen for f in forms)
    ok(f'{u["name"]} is priced at {c}', found,
       "" if found else f"neither {forms[0]!r} nor {forms[1]!r} found")
    # and no other number is ever given for it
    wrong = [str(x) for x in {12, 14, 16, 18, 20, 24} - {c}
             if f"{x} {nm}" in wholen or f"{nm} ({x})" in wholen]
    ok(f'  …and never at another price', not wrong, "also seen at " + ", ".join(wrong) if wrong else "")

print("\n=== the contents are honest ===")
toc = "\n".join(pages[1:3])
pairs = re.findall(r"\.\s+(\d+)\s*\n([^\n]+)", toc)
wrong = []
for n, name in pairs:
    key = re.sub(r"\s+", " ", name).strip()
    if key.startswith("The Campaign for the Old World"):
        continue
    body = flatn[int(n) - 1] if 0 < int(n) <= len(flat) else ""
    if norm(key) not in body:
        wrong.append((key, n))
ok(f"all {len(pairs)} contents entries land on their page", not wrong,
   "; ".join(f"{k} \u2192 p{n}" for k, n in wrong[:4]))
names = [re.sub(r"\s+", " ", n).strip() for _, n in pairs]
dupes = {n for n in names if names.count(n) > 1}
ok("no section is listed twice", not dupes, ", ".join(sorted(dupes)))

print("\n" + ("ALL GREEN" if not bad else f"{len(bad)} FAILED"))
sys.exit(1 if bad else 0)
