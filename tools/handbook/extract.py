# -*- coding: utf-8 -*-
"""Lift the rules and every table out of app.jsx, exactly as the app has
them, and hand them to node to turn into JSON. Nothing is retyped: if a
table changes in the app, this picks the change up."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
import json, re, subprocess, sys

SRC = os.path.join(REPO, "src", "app.jsx")
s = open(SRC, encoding="utf-8").read()

WANT = ["RULES", "D100", "FORCED_MARCH", "STAGNATION", "BOONS", "UPGRADES",
        "SEASON_RULES", "CLIMATE", "CLIMATE_NAME", "MOTIVES", "DEPLOYMENTS",
        "HAPPENINGS", "HONOURS", "DISGRACES", "VIRTUES", "PLOYS",
        "WAAAGH_TIERS", "FAVOUR_STEPS", "PATRONS", "GIFTS", "BIOMES", "PERILS",
        "MONTHS", "MUSTER_LADDER", "ROAD_MODIFIER", "SETTLEMENTS",
        # referenced by the tables above, so they must come first
        "DEEDS", "BROKEN_WORDS", "TRACK_ROLE", "MUSTER_UP", "MUSTER_UP_BASE"]

OPEN, CLOSE = {"[": "]", "{": "}"}, {"]": "[", "}": "{"}

def grab(name):
    # const or let: the tuning layer rewrites the constants it can
    # change at runtime into `let`, and a scanner that only knew `const`
    # quietly stopped finding them — so the handbook went on rebuilding
    # itself out of a rules.json nobody had refreshed in days.
    m = re.search(r"^(?:const|let) %s = " % re.escape(name), s, re.M)
    if not m:
        sys.exit("cannot find " + name)
    j = m.end()
    if s[j] not in OPEN:
        k = s.index("\n", j)
        return s[m.start():k]
    depth, instr, esc, cmt = 0, None, False, None
    k = j
    while k < len(s):
        ch = s[k]
        if esc: esc = False
        elif cmt:
            # Comments are skipped whole. An apostrophe in one — "Oli's" —
            # otherwise opens a string that runs to the next quote mark
            # several thousand lines away, and the grab swallows the file.
            if cmt == "//" and ch == "\n": cmt = None
            elif cmt == "/*" and s[k:k + 2] == "*/": cmt, k = None, k + 1
        elif instr:
            if ch == "\\": esc = True
            elif ch == instr: instr = None
        elif s[k:k + 2] in ("//", "/*"): cmt, k = s[k:k + 2], k + 1
        elif ch in "\"'`": instr = ch
        elif ch in OPEN: depth += 1
        elif ch in CLOSE:
            depth -= 1
            if depth == 0: break
        k += 1
    tail = s[k + 1:s.index("\n", k)]            # .map(...) and the like
    return s[m.start():k + 1] + (tail if tail.strip().startswith(".") else "")

DEPS = ["DEEDS", "BROKEN_WORDS", "TRACK_ROLE"]
# RULES quotes several of the tables, so it is built last of all
order = DEPS + [n for n in WANT if n not in DEPS and n != "RULES"] + ["RULES"]
mod = "\n".join(grab(n) for n in order)
mod += "\nconsole.log(JSON.stringify({%s}, null, 1));" % ", ".join(order)
open("_rules.mjs", "w", encoding="utf-8").write(mod)
out = subprocess.run(["node", "_rules.mjs"], capture_output=True, text=True)
if out.returncode:
    sys.exit(out.stderr[:1500])
data = json.loads(out.stdout)
json.dump(data, open("rules.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for k, v in data.items():
    n = len(v) if isinstance(v, (list, dict)) else 1
    print(f"  {k:16s} {n}")
