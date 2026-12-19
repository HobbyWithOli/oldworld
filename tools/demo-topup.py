#!/usr/bin/env python3
"""Make road and harbour building possible in a demonstration campaign.

Separate from make-demo.py on purpose: that one builds a campaign from
scratch and would throw away whatever has been played since. This only
adds what the two rules need, and leaves the game where it stands.

A road costs 20 campaign points and goes on any route. A harbour costs
18 and needs two regions the general holds that both have ships putting
in and are NOT already joined — which is the rule that catches people
out, since a general whose whole coast is one connected stretch has
nowhere to open a lane to.

    python3 tools/demo-topup.py <code> [points]
"""
import json
import sys
import time
import urllib.request

DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns"
KEY = "oldworld-campaign-v3"
ROAD, HARBOUR = 20, 18


def get(code):
    raw = json.load(urllib.request.urlopen(f"{DB}/{code}/{KEY}.json"))
    return json.loads(raw) if isinstance(raw, str) else raw


def put(code, c):
    body = json.dumps(json.dumps({**c, "updatedAt": int(time.time() * 1000)})).encode()
    urllib.request.urlopen(urllib.request.Request(
        f"{DB}/{code}/{KEY}.json", data=body, method="PUT",
        headers={"Content-Type": "application/json"})).read()


def main(code, purse):
    c = get(code)
    name = {t["id"]: t["name"] for t in c["territories"]}
    routes = c["routes"]
    joined = {(r["a"], r["b"]) for r in routes} | {(r["b"], r["a"]) for r in routes}
    coastal = {x for r in routes if r["kind"] == "sea" for x in (r["a"], r["b"])}
    own = dict(c.get("ownership") or {})

    def lanes_for(gid, owned):
        mine = [t for t, o in owned.items() if o == gid and t in coastal]
        return [(a, b) for i, a in enumerate(mine) for b in mine[i + 1:] if (a, b) not in joined]

    c["points"] = {**(c.get("points") or {}), **{g["id"]: purse for g in c["generals"]}}

    # Each general wants somewhere to open a lane TO. Give the shortest
    # possible push: one unclaimed stretch of coast, and only to a
    # general who has nowhere to sail from.
    free = [t["id"] for t in c["territories"]
            if t["id"] not in own and t["id"] in coastal]
    granted = []
    for g in c["generals"]:
        gid = g["id"]
        if lanes_for(gid, own):
            continue
        pick = next((t for t in free if lanes_for(gid, {**own, t: gid})), None)
        if pick:
            own[pick] = gid
            free.remove(pick)
            granted.append((g["name"], name[pick]))
    c["ownership"] = own

    put(code, c)

    print(f"{code}: {purse} campaign points each "
          f"(a road is {ROAD}, a harbour {HARBOUR})")
    for who, where in granted:
        print(f"  {who} given {where}, to have a coast to sail from")
    for g in c["generals"]:
        ls = lanes_for(g["id"], own)
        print(f"  {g['name']}: {len(ls)} harbour lane(s) open — "
              + "; ".join(f"{name[a]} to {name[b]}" for a, b in ls[:3]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "megdemo",
                  int(sys.argv[2]) if len(sys.argv) > 2 else 80))
