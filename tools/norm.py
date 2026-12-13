import json, re
d=json.load(open("entries.json"))
NAMED=re.compile(r'^(?:A|An)\s+([A-Z][A-Za-z\- ]+?)\s+may\b', re.I)
out={}
for fac, ents in d.items():
    units=[]
    for e in ents:
        base=[p for p in e["profiles"] if not p["pts"].startswith("+")]
        ups =[p for p in e["profiles"] if p["pts"].startswith("+")]
        for p in base:
            nm=p["name"]
            opts=[]
            for o in e["options"]:
                m=NAMED.match(o["label"])
                if m and m.group(1).lower() not in nm.lower():
                    continue          # "A Duke may purchase..." only applies to the Duke
                opts.append(o)
            # a +N profile row is an upgrade you buy, so make it an option
            for u in ups:
                if any(u["name"].lower() in (o["label"] or "").lower() for o in opts):
                    continue      # the options text already offers this upgrade
                opts.append({"label": f"Upgrade one model to a {u['name']}",
                             "pts": int(u["pts"].lstrip("+")), "per": "unit",
                             "group": None, "kind": "option"})
            units.append({"name":nm, "pts":int(p["pts"]), "size":e.get("Unit Size","?"),
                          "type":e.get("Troop Type",""), "equip":e.get("Equipment",""),
                          "options":opts})
    # drop exact duplicates
    # the same unit can be picked up twice; keep whichever copy carries
    # the most options, since a bare one is a summary table, not the entry
    best={}
    for u in units:
        k=(u["name"], u["pts"])
        if k not in best or len(u["options"]) > len(best[k]["options"]): best[k]=u
    keep=list(best.values())
    out[fac]=keep
    print(f"{fac}: {len(keep)} units, {sum(len(u['options']) for u in keep)} options")
json.dump(out, open("units.json","w"), indent=1)

L=["# Forces of Fantasy — units and options","",
   "Pulled from the book's text, not retyped. Points are **per model**; options say which.",
   "Options sharing a *group* are a pick-one choice. **budget** is an allowance, not a fixed cost.",""]
for fac, us in out.items():
    L += [f"## {fac}", ""]
    for u in us:
        L.append(f"### {u['name']} — {u['pts']} pts each")
        L.append(f"Unit size {u['size']} · {u['type']}" + (f" · {u['equip']}" if u['equip'] else ""))
        if u["options"]:
            L += ["", "| Option | Cost | Per | Pick-one |","|---|---:|---|---|"]
            for o in u["options"]:
                g="" if o["group"] is None else f"group {o['group']}"
                L.append(f"| {o['label']} | {o['pts']}{' (budget)' if o['kind']=='budget' else ''} | {o['per']} | {g} |")
        L.append("")
open("units-and-options.md","w").write("\n".join(L))
