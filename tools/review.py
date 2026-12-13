import json
d=json.load(open("entries.json"))
L=["# Forces of Fantasy — units and options","",
   "Pulled from the book's own text, not retyped. Points are **per model** unless the line says per unit.",
   "Lines sharing a *grp* are a pick-one choice. **Budget** means a points allowance, not a fixed cost.",""]
tot=0
for fac, ents in d.items():
    L += [f"## {fac}", ""]
    for e in ents:
        names=" / ".join(f"{p['name']} {p['pts']}" for p in e["profiles"])
        L.append(f"### {e['entry']}")
        L.append(f"*{names}* — unit size {e.get('Unit Size','?')} · {e.get('Troop Type','?')}")
        if e.get("Equipment"): L.append(f"Equipment: {e['Equipment']}")
        if e["options"]:
            L += ["", "| Option | Cost | Per | Pick-one |", "|---|---:|---|---|"]
            for o in e["options"]:
                tot+=1
                g = "" if o["group"] is None else f"group {o['group']}"
                cost = f"{o['pts']}" + (" (budget)" if o["kind"]=="budget" else "")
                L.append(f"| {o['label']} | {cost} | {o['per']} | {g} |")
        L.append("")
open("units-and-options.md","w").write("\n".join(L))
print(f"{sum(len(v) for v in d.values())} entries, {tot} option lines")
