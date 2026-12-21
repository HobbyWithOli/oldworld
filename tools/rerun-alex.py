#!/usr/bin/env python3
"""Rebuild round 2 as it stood before the reveal, into a scratch copy.

Alex asked to change his move after the round had already been turned.
There is no un-reveal in the app, so the only honest way to work out
what his march would have given him is to put the board back the way it
was, change his order, and let the app reveal it again — the same code
that resolved the round the first time.

The scratch copy is thrown away afterwards. Only Alex's part of its
reveal is carried across to the live campaign, and only after the rest
of its outcome has been checked against the reveal that really
happened: same armies, same ground, same broken claims. If any of that
differs, the reconstruction was wrong and nothing is copied.
"""
import json, sys, urllib.request

DB = ("https://oldworld-d81c1-default-rtdb.europe-west1."
      "firebasedatabase.app/campaigns/%s/oldworld-campaign-v3.json")
LIVE, SCRATCH = "oldworld", "alexfix"

def get(code):
    d = json.load(urllib.request.urlopen(DB % code))
    return json.loads(d) if isinstance(d, str) else d

def put(code, c):
    req = urllib.request.Request(DB % code, method="PUT",
                                 data=json.dumps(json.dumps(c)).encode(),
                                 headers={"Content-Type": "application/json"})
    urllib.request.urlopen(req).read()

c = get(LIVE)
T = {t["name"]: t["id"] for t in c["territories"]}
N = {t["id"]: t["name"] for t in c["territories"]}
G = {g["id"]: g["name"] for g in c["generals"]}
ALEX = next(k for k, v in G.items() if v == "Alex")
rev = c["turn"]["reveal"]

# ---- put the board back ---------------------------------------------
pre = json.loads(json.dumps(c))
pre["armies"] = {m["generalId"]: m["from"] for m in rev["moves"] if m.get("from")}

own = dict(c.get("ownership") or {})
for tg in rev["tookGround"]:                     # ground taken this round
    if tg.get("from"):
        own[tg["region"]] = tg["from"]
    else:
        own.pop(tg["region"], None)
pre["ownership"] = own

pts = dict(c.get("points") or {})
for p in rev["purse"]:                           # the round's earnings
    pts[p["generalId"]] = pts.get(p["generalId"], 0) - p["total"]
pre["points"] = pts

fav = dict(c.get("favour") or {})
for f in rev.get("favourMoves") or []:
    fav[f["generalId"]] = f["from"]
pre["favour"] = fav

# Everyone who held had their idle counter stepped on; everyone who
# marched had it put back to nothing.
idle = {}
for m in rev["moves"]:
    idle[m["generalId"]] = max(0, (c.get("idle") or {}).get(m["generalId"], 0) - 1) if m.get("held") else 0
pre["idle"] = idle

# The claims the holders had laid, which is what turned into tookGround
# and brokenClaims. Alex's is the one being withdrawn.
claims = {}
for tg in rev["tookGround"]:
    claims[tg["generalId"]] = {"region": tg["region"], "from": tg.get("from")}
for bc in rev["brokenClaims"]:
    claims[bc["generalId"]] = {"region": bc["region"],
                               "from": own.get(bc["region"]) if own.get(bc["region"]) != bc["generalId"] else None}
claims.pop(ALEX, None)

orders = dict((c["turn"].get("orders") or {}))
orders[ALEX] = {"to": T["Athel Loren"]}          # the change he asked for

pre["turn"] = {"running": True, "index": -1, "reveal": None, "battles": [],
               "claims": claims, "orders": orders}
pre["log"] = []
pre.pop("hostAuth", None)                        # scratch copy needs no gate
pre["updatedAt"] = int(__import__("time").time() * 1000)

put(SCRATCH, pre)
print(f"scratch '{SCRATCH}' seeded from the pre-reveal board")
print("  armies :", {G[k]: N[v] for k, v in pre["armies"].items()})
print("  ground :", {G[v]: sum(1 for x in own.values() if x == v) for v in set(own.values())})
print("  points :", {G[k]: v for k, v in pts.items()})
print("  claims :", {G[k]: N[v['region']] for k, v in claims.items()})
print("  Alex   :", f"march on {N[orders[ALEX]['to']]}")
