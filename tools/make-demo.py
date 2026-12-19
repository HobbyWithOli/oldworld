#!/usr/bin/env python3
"""Set a campaign up as a two-general demonstration.

Not a test fixture — something to hand somebody who has never seen the
app, with the map already coloured, a war chest with something in it,
and a battle waiting to be opened at the table. An empty campaign shows
nothing: the whole of it is in what a round looks like once it is being
played.

    python3 tools/make-demo.py <code>
"""
import json
import sys
import time
import urllib.request

DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns"
KEY = "oldworld-campaign-v3"


def get(code):
    raw = json.load(urllib.request.urlopen(f"{DB}/{code}/{KEY}.json"))
    return json.loads(raw) if isinstance(raw, str) else raw


def put(code, c):
    body = json.dumps(json.dumps({**c, "updatedAt": int(time.time() * 1000)})).encode()
    req = urllib.request.Request(f"{DB}/{code}/{KEY}.json", data=body, method="PUT",
                                 headers={"Content-Type": "application/json"})
    urllib.request.urlopen(req).read()


def main(code):
    c = get(code)

    OLI, MEG = "oli", "meg"
    # The High Elf roster already in the campaign, handed to Meg.
    elves = next((g["id"] for g in c["generals"] if g.get("faction") == "High Elves"), None)
    rosters = c.get("rosters") or {}

    c["generals"] = [
        {"id": OLI, "name": "Oli", "faction": "Bretonnia", "color": "#2e5f96"},
        {"id": MEG, "name": "Meg", "faction": "High Elves", "color": "#c9a227"},
    ]
    c["rosters"] = {
        OLI: rosters.get(OLI, {"units": []}),
        MEG: rosters.get(elves, {"units": []}),
    }

    # Bretonnia holds the west; the elves have come ashore in the north.
    hers = ["t-westerland", "t-the-sarl-coast", "t-middenland-talabecland"]
    his = ["t-couronne-gisoreux", "t-lyonesse", "t-bretonnia-south", "t-athel-loren"]
    c["ownership"] = {**{t: OLI for t in his}, **{t: MEG for t in hers}}
    c["capitals"] = {OLI: "t-couronne-gisoreux", MEG: "t-westerland"}

    # Both armies in Athel Loren, which has treasure troves on its table.
    field = "t-athel-loren"
    c["armies"] = {OLI: field, MEG: field}

    c["round"] = 3
    c["muster"] = 500
    c["points"] = {OLI: 7, MEG: 5}
    c["draft"] = None
    c["live"] = {}
    c["tuning"] = {}
    c["effects"] = {}
    c["idle"] = {}
    c["released"] = []
    c["battles"] = []
    for k in ("favour", "glory", "waaagh", "retinue", "lastTourney"):
        c[k] = {} if isinstance(c.get(k), dict) else c.get(k)

    # A round already revealed, with the battle drawn and waiting.
    c["turn"] = {
        "running": True,
        "index": -1,
        # A round with something in it. With no moves the reveal says
        # "held its ground, no roll" against both names: true of a round
        # nobody marched in, and a dull thing to open a demonstration on.
        "reveal": {
            "at": int(time.time() * 1000),
            "moves": [
                {"generalId": OLI, "held": True, "from": field, "idle": 0, "rot": None},
                {"generalId": MEG, "from": "t-couronne-gisoreux", "to": field,
                 "kind": "land", "forced": None,
                 "roll": {"n": 9, "mod": 0, "total": 9}},
            ],
        },
        "orders": {},
        "claims": {},
        "battles": [{
            "region": field,
            "generals": [OLI, MEG],
            "motive": {
                "key": "conquer-new-lands",
                "generals": [OLI, MEG],
                "road": None,
                "owner": OLI,
                "capitalOf": None,
                "cornered": [],
                "disputed": False,
                "claimant": MEG,
                "attackers": [MEG],
                "defenders": [OLI],
                "siege": False,
            },
        }],
    }

    c["log"] = [
        {"at": int(time.time() * 1000) - 900000, "text": "Meg's ships are sighted off the Sarl Coast"},
        {"at": int(time.time() * 1000) - 700000, "text": "Meg takes Westerland and raises her standard there"},
        {"at": int(time.time() * 1000) - 500000, "text": "Oli musters at Couronne & Gisoreux"},
        {"at": int(time.time() * 1000) - 300000, "text": "Meg marches on Athel Loren"},
        {"at": int(time.time() * 1000) - 120000, "text": "Oli rides to meet her"},
    ]
    # The fork marks itself a test copy, which is right for a test and
    # wrong for something you are showing somebody.
    c["title"] = "The Old World"
    c.pop("hostAuth", None)   # no passphrase on a demonstration

    put(code, c)
    print(f"{code}: Oli (Bretonnia) and Meg (High Elves), round 3, "
          f"{len(his)} provinces to {len(hers)}, a battle drawn in Athel Loren")
    print(f"https://hobbywitholi.github.io/oldworld/#{code}")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "megdemo"))
