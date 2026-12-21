#!/usr/bin/env python3
"""Carry Alex's re-run march across to the live campaign.

Only his part moves. Everything the reveal gave the other five —
their rolls, their ground, both battles — is left exactly as it was
played, because the scratch copy re-rolled all of it and none of that
is wanted here.

The write is guarded on updatedAt: if anyone has touched the campaign
since this script read it, nothing is written.
"""
import json, sys, time, urllib.request

DB = ("https://oldworld-d81c1-default-rtdb.europe-west1."
      "firebasedatabase.app/campaigns/oldworld/oldworld-campaign-v3.json")
ALEX = "g-mxavsmj4"
BFP, AL = "t-black-fire-pass", "t-athel-loren"

# Alex's march, as the app's own reveal rolled it on the rebuilt board.
MOVE = {
    "generalId": ALEX, "from": BFP, "to": AL, "kind": "mountain",
    "forced": None, "via": None,
    "legRoads": [{"id": "r-033", "a": BFP, "b": AL, "leg": 0}],
    "roll": {"raw": 67, "mod": -9, "n": 58,
             "title": "Plunder on the Way",
             "effect": "You gain a re-roll for one break test. So does your opponent.",
             "region": AL, "kind": "mountain", "forced": None,
             "supply": {"connected": True, "length": 1}},
}
PURSE = {"generalId": ALEX, "ground": 1, "supply": 0, "battles": 0, "total": 1, "round": 2}

raw = urllib.request.urlopen(DB).read().decode()
c = json.loads(json.loads(raw))
stamp = c.get("updatedAt")
open("/home/claude/backups/oldworld-before-alex.json", "w").write(raw)

N = {t["id"]: t["name"] for t in c["territories"]}
G = {g["id"]: g["name"] for g in c["generals"]}
rev = c["turn"]["reveal"]

before = {
    "army": N.get((c.get("armies") or {}).get(ALEX)),
    "holds": sorted(N[k] for k, v in (c.get("ownership") or {}).items() if v == ALEX),
    "points": (c.get("points") or {}).get(ALEX),
    "idle": (c.get("idle") or {}).get(ALEX),
}

# ---- his army stands somewhere else now -----------------------------
c["armies"] = {**(c.get("armies") or {}), ALEX: AL}

# ---- the claim he never made ----------------------------------------
own = dict(c.get("ownership") or {})
if own.get(BFP) == ALEX:
    del own[BFP]
c["ownership"] = own
rev["tookGround"] = [t for t in rev["tookGround"] if t["generalId"] != ALEX]

# ---- the round's earnings, his line only ----------------------------
old = next((p["total"] for p in rev["purse"] if p["generalId"] == ALEX), 0)
c["points"] = {**(c.get("points") or {}), ALEX: (c.get("points") or {}).get(ALEX, 0) - old + PURSE["total"]}
rev["purse"] = [PURSE if p["generalId"] == ALEX else p for p in rev["purse"]]

# ---- he marched, so the camp is struck ------------------------------
c["idle"] = {**(c.get("idle") or {}), ALEX: 0}

# ---- the move, and the roll the table will play off -----------------
rev["moves"] = [MOVE if m["generalId"] == ALEX else m for m in rev["moves"]]
c["effects"] = {**(c.get("effects") or {}), ALEX: MOVE["roll"]}

c["log"] = [{
    "id": f"{int(time.time()*1000)}-fix",
    "at": int(time.time() * 1000),
    "undone": False,
    "text": ("Round 2 amended by the Grand Duke: Alex marches from Black Fire Pass "
             "to Athel Loren instead of claiming the pass. The march was rolled on "
             "the rebuilt board — 67, −9 for the pass, 58: Plunder on the Way. "
             "Black Fire Pass is unclaimed again and his purse for the round is 1."),
}] + list(c.get("log") or [])

c["updatedAt"] = int(time.time() * 1000)

# ---- nobody else moved while we worked ------------------------------
fresh = json.loads(json.load(urllib.request.urlopen(DB)) if False else json.loads(urllib.request.urlopen(DB).read().decode()))
if fresh.get("updatedAt") != stamp:
    sys.exit(f"ABORTED — the campaign changed while this ran ({stamp} -> {fresh.get('updatedAt')}). Nothing written.")

req = urllib.request.Request(DB, method="PUT",
                             data=json.dumps(json.dumps(c)).encode(),
                             headers={"Content-Type": "application/json"})
urllib.request.urlopen(req).read()

after = {
    "army": N.get(c["armies"][ALEX]),
    "holds": sorted(N[k] for k, v in c["ownership"].items() if v == ALEX),
    "points": c["points"][ALEX],
    "idle": c["idle"][ALEX],
}
print("written.\n")
for k in before:
    print(f"  {k:7s} {str(before[k]):42s} ->  {after[k]}")
