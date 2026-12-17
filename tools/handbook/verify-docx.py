"""Read the finished Word file back and hold it against rules.json.

Walks the body in true document order: a flattened string puts every
table after every paragraph, which is how 'the deeds are under the
orcs' passed a check once already.
"""
import json, re, sys, docx
from docx.table import Table
from docx.text.paragraph import Paragraph

D = json.load(open("rules.json"))
d = docx.Document("/mnt/user-data/outputs/The Campaign for the Old World - Handbook.docx")

def flow(doc):
    for child in doc.element.body.iterchildren():
        if child.tag.endswith('}p'):
            p = Paragraph(child, doc); yield ("h" if p.style.name.startswith("Heading") else "p", p.text)
        elif child.tag.endswith('}tbl'):
            for r in Table(child, doc).rows: yield ("c", " | ".join(c.text for c in r.cells))

SEQ = [t for _, t in flow(d)]
KIND = [k for k, _ in flow(d)]
ALL = "\n".join(SEQ)
def at(s):
    return next((i for i, l in enumerate(SEQ) if s in l), -1)

fails = []
def ck(name, cond, extra=""):
    print(("ok   " if cond else "FAIL ") + name + (("  → " + str(extra)) if extra and not cond else ""))
    if not cond: fails.append(name)
def nm(r): return r.get("name") or r.get("title")

print("=== everything is here ===")
ck("every one of the 100 march results", all(r["title"] in ALL for r in D["D100"]),
   [r["title"] for r in D["D100"] if r["title"] not in ALL][:3])
for k, l in [("FORCED_MARCH","the forced march"), ("STAGNATION","the Rot"), ("BOONS","the boons"),
             ("UPGRADES","the upgrades"), ("VIRTUES","the virtues"), ("PLOYS","the ploys"),
             ("HONOURS","the honours"), ("DISGRACES","the disgraces"),
             ("BROKEN_WORDS","the marks of shame"), ("DEEDS","the deeds"),
             ("WAAAGH_TIERS","the Waaagh tiers"), ("FAVOUR_STEPS","the steps of favour")]:
    miss = [nm(r) for r in D[k] if nm(r) and nm(r) not in ALL]
    ck(f"every entry of {l} ({len(D[k])})", not miss, miss[:3])
for k, l in [("MOTIVES","the motives"), ("DEPLOYMENTS","the deployments"),
             ("BIOMES","the grounds"), ("PATRONS","the patrons"), ("HAPPENINGS","the happenings")]:
    miss = [v["name"] for v in D[k].values() if v["name"] not in ALL]
    ck(f"every entry of {l} ({len(D[k])})", not miss, miss[:3])
seats = {next((p["name"] for p in v if p.get("seat")), "") for v in D["SETTLEMENTS"].values()}
found = sum(1 for i, t in enumerate(SEQ) if KIND[i] == "c" and t.split(" | ")[0].strip() in seats)
ck("all 27 provinces", found == 27, found)

print("\n=== the prices are right ===")
up = {}
for i, t in enumerate(SEQ):
    if KIND[i] != "c": continue
    c = [x.strip() for x in t.split(" | ")]
    if len(c) == 3 and c[0].isdigit(): up.setdefault(c[1], set()).add(int(c[0]))
for u in D["UPGRADES"]:
    ck(f"{u['name']} costs {u['cost']}", up.get(u["name"]) == {u["cost"]}, up.get(u["name"]))

print("\n=== nothing has wandered into the wrong faction ===")
bounds = [("Bretonnia · the Tourney", ["Favoured of the Lady", "Shamed in the Lists", "Devotion", "Aim for Shield"]),
          ("High Elves · the Roll of Honour", ["Cut off the head!", "A Promise Unkept"]),
          ("Da Biggest an' Da Best", ["Just Anuvver Boss"]),
          ("Wood Elves · the Favour of Athel Loren", ["The Hunt Rides"])]
starts = [at(h) for h, _ in bounds] + [len(SEQ)]
for i, (h, items) in enumerate(bounds):
    lo, hi = starts[i], min(x for x in starts[i+1:] if x > starts[i])
    for it in items:
        ck(f"{it!r} sits under {h.split(' · ')[0]}", lo < at(it) < hi, f"{at(it)} not in {lo}–{hi}")

print("\n=== no stale wording ===")
ck("no temporary campaign muster", "temporary" not in ALL.lower() and "muster point" not in ALL.lower())
ck("the muster upgrade is permanent, at 100", "100 points for 250 more" in ALL)
ck("the upgrades are said to be fourteen",
   "fourteen upgrades" in ALL.lower() and not re.search(r"[Tt]welve of them", ALL))
ck("five groups, not four", "four groups" not in ALL)
ck("the line home is not halved in winter", "winter does not halve it" in ALL)
ck("no single fixed table size is promised", "Every game is played on a 6" not in ALL)

print(f"\n{len(d.tables)} tables · {len(SEQ)} blocks")
print("ALL GREEN" if not fails else f"{len(fails)} FAILED")
sys.exit(1 if fails else 0)
