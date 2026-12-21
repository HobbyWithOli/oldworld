#!/usr/bin/env python3
"""Seed the forced-march demo campaigns.

Six boards, each one a question a player asked at the table: what
happens if somebody takes the road I was going to use? They are set
one round in, with everyone but Oli having given their order, so the
demo opens on Oli's turn with the whole thing ready to reveal.
"""
import json, sys, time, urllib.request

DB = ("https://oldworld-d81c1-default-rtdb.europe-west1."
      "firebasedatabase.app/campaigns/%s/oldworld-campaign-v3.json")

def get(code):
    with urllib.request.urlopen(DB % code) as r:
        d = json.load(r)
    return json.loads(d) if isinstance(d, str) else d

def put(code, c):
    body = json.dumps(json.dumps(c)).encode()
    req = urllib.request.Request(DB % code, data=body, method="PUT",
                                 headers={"Content-Type": "application/json"})
    urllib.request.urlopen(req).read()

live = get("oldworld")
GS = [g["id"] for g in live["generals"]]
OLI, NICK, JONNY = GS[0], GS[1], GS[2]
T = {t["name"]: t["id"] for t in live["territories"]}
LY, BIL, EST, BRS = (T["Lyonesse"], T["Bilbali & Novareno"],
                     T["Estalia"], T["Bretonnia (South)"])

SCENES = {
  "fma": dict(
    title="Caught on the second leg",
    armies={OLI: LY, NICK: EST},
    orders={OLI: {"to": EST, "via": BIL}, NICK: {"to": BIL}},
    expect="Both want the Bilbali–Estalia road. They meet on it. Oli "
           "keeps the leg he finished and stands in Bilbali; Nick never "
           "left Estalia."),
  "fmb": dict(
    title="Caught on the first leg",
    armies={OLI: LY, NICK: BIL},
    orders={OLI: {"to": EST, "via": BIL}, NICK: {"to": LY}},
    expect="Nick comes down the Lyonesse–Bilbali road, which is Oli's "
           "first leg. The march is stopped before it starts: Oli is "
           "back in Lyonesse."),
  "fmc": dict(
    title="Passing through, by roads nobody shares",
    armies={OLI: LY, NICK: BRS},
    orders={OLI: {"to": EST, "via": BIL}, NICK: {"to": BIL}},
    expect="Nick ends his round standing in the middle of Oli's march — "
           "but he got there by the Bretonnia road, not either of Oli's. "
           "No battle. Oli goes the whole way to Estalia."),
  "fmd": dict(
    title="Meeting where the round ends",
    armies={OLI: LY, NICK: EST},
    orders={OLI: {"to": EST, "via": BIL}},
    expect="Nick holds Estalia and Oli forces a march into it. A battle "
           "in the province, as any other march would give."),
  "fme": dict(
    title="Pathfinders",
    armies={OLI: LY, NICK: BIL},
    orders={OLI: {"to": EST, "via": BIL}, NICK: {"to": LY}},
    upgrades={OLI: [{"id": "pathfinders"}]},
    expect="The same clash as the first-leg demo, with Pathfinders "
           "bought. Oli's army is never caught on the road: it goes "
           "round, and both armies arrive where they meant to."),
  "fmf": dict(
    title="Three on one road",
    armies={OLI: LY, NICK: EST, JONNY: BIL},
    orders={OLI: {"to": EST, "via": BIL}, NICK: {"to": BIL},
            JONNY: {"to": EST}},
    expect="Oli forces the march; Nick and Jonny both take the "
           "Bilbali–Estalia road. Everyone with a claim on that road "
           "meets on it."),
}

for code, sc in SCENES.items():
    c = json.loads(json.dumps(live))
    orders = {g: {"to": None} for g in GS}
    orders.update(sc["orders"])
    c.update(dict(
        round=2, armies=dict(sc["armies"]),
        upgrades=sc.get("upgrades", {}),
        capitals={OLI: LY, NICK: EST},
        ownership={LY: OLI, EST: NICK},
        points={g: 12 for g in GS},
        draft=None, log=[], live={}, effects={}, idle={},
        demoNote=sc["title"] + " — " + sc["expect"],
        turn=dict(running=True, index=0, reveal=None, battles=[],
                  claims={}, orders=orders),
        updatedAt=int(time.time() * 1000)))
    put(code, c)
    print(f"{code:6s} {sc['title']}")
