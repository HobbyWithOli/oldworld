"""Turn the Old World Builder datasets into the campaign's catalogue.

Their data is Creative Commons BY 4.0, so it may be reused with credit.
It is better than parsing the books ourselves in every way that matters:
the points carry the official errata, mounts and magic are modelled, and
magic items keep the categories the books put them in."""
import json, os, re

REPO = "/home/claude/nthiebes/old-world-builder"
GAMES = f"{REPO}/public/games/the-old-world"
SLUG = {"Bretonnia": "kingdom-of-bretonnia", "Wood Elves": "wood-elf-realms",
        "High Elves": "high-elf-realms", "Orcs & Goblins": "orc-and-goblin-tribes",
        "Chaos": "warriors-of-chaos"}
CAT = {"characters": "character", "core": "core", "special": "special",
       "rare": "rare", "mercenaries": "mercenary"}

rules_index = json.load(open(f"{REPO}/src/components/rules-index/rules-index-export.json"))
i18n = json.load(open(f"{REPO}/src/i18n/en.json"))
lores_raw = json.load(open(f"{REPO}/src/assets/lores-of-magic-with-spells.json"))
items_raw = json.load(open(f"{GAMES}/magic-items.json"))

def en(o, d=""):
    return (o or {}).get("name_en", d) if isinstance(o, dict) else (o or d)

def allowed(o, slug):
    """Options can be limited to one army composition. This campaign uses
       each faction's Grand Army list and no Armies of Infamy."""
    ac = o.get("armyComposition")
    if ac is None: return True
    if isinstance(ac, str): return ac == slug
    if isinstance(ac, list): return slug in ac
    if isinstance(ac, dict): return slug in ac
    return True

def rules_for(u):
    out = []
    for name in re.split(r",\s*", en(u.get("specialRules"), "")):
        n = name.strip()
        if not n: continue
        hit = rules_index.get(n.lower())
        out.append({"name": n, **({"url": hit["url"], "page": hit.get("page", "")} if hit else {})})
    return out

def opts_for(u, slug):
    """Everything buyable on a unit, each tagged with the section it
       belongs in. Tagging here rather than guessing from the label in
       the app means the app never has to pattern-match prose."""
    out = []
    def add(src, section, locked_key=None, group=None):
        for o in src or []:
            if not allowed(o, slug): continue
            rec = {"label": en(o), "pts": int(o.get("points") or 0),
                   "per": "model" if o.get("perModel") else "unit",
                   "section": section, "group": group, "kind": "option"}
            note = en(o.get("notes"), "")
            if note: rec["label"] += f" ({note})"
            if locked_key and (o.get(locked_key) or o.get("active")):
                rec["locked"] = True
            if o.get("magic"):
                rec["grants"] = en(o)
            out.append(rec)
    add(u.get("equipment"), "equipment", "equippedDefault")
    add(u.get("armor"), "equipment", "active")
    add(u.get("options"), "options")
    add(u.get("command"), "command")
    # a mount is a choice of one, with the default already made
    for m in u.get("mounts") or []:
        if not allowed(m, slug): continue
        out.append({"label": en(m), "pts": int(m.get("points") or 0), "per": "unit",
                    "section": "mount", "group": "mount", "kind": "option",
                    **({"default": True} if m.get("active") else {})})
    # points allowances: magic items, virtues, pledges, a magic standard
    def allowance(name, types, mx, note=None, needs=None):
        rec = {"label": name, "pts": int(mx or 0), "per": "unit",
               "section": "allowance", "group": None, "kind": "budget",
               "types": types or []}
        if note: rec["note"] = note
        if needs: rec["needs"] = needs
        out.append(rec)
    for b in u.get("items") or []:
        if not allowed(b, slug): continue
        allowance(en(b), b.get("types"), b.get("maxPoints"), en(b.get("notes")) or None)
    for c in u.get("command") or []:
        if c.get("magic") and allowed(c, slug):
            allowance(f"{en(c)} \u00b7 magic standard", c["magic"].get("types"),
                      c["magic"].get("maxPoints"), needs=en(c))
    return out

def units_for(fac, slug):
    d = json.load(open(f"{GAMES}/{slug}.json"))
    out = []
    for key, cat in CAT.items():
        for u in d.get(key, []):
            ac = (u.get("armyComposition") or {}).get(slug)
            if u.get("armyComposition") and not ac:
                continue                      # not in this army's Grand Army list
            rec = {
                "name": en(u), "cat": CAT.get((ac or {}).get("category", key), cat),
                "per": int(u.get("points") or 0),
                "min": max(1, int(u.get("minimum") or 1)),
                "options": opts_for(u, slug),
                "rules": rules_for(u),
            }
            if u.get("maximum"): rec["max"] = int(u["maximum"])
            mounts = [m for m in (u.get("mounts") or []) if allowed(m, slug)]
            if mounts:
                rec["mounts"] = [{"name": en(m), "pts": int(m.get("points") or 0),
                                  **({"default": True} if m.get("active") else {})} for m in mounts]
            buckets = [b for b in (u.get("items") or []) if allowed(b, slug)]
            if buckets:
                rec["allowances"] = [{"name": en(b), "types": b.get("types") or [],
                                      "max": int(b.get("maxPoints") or 0),
                                      **({"note": en(b.get("notes"))} if b.get("notes") else {})}
                                     for b in buckets]
            for c in u.get("command") or []:
                if c.get("magic"):
                    rec.setdefault("allowances", []).append(
                        {"name": f"{en(c)} · magic standard", "types": c["magic"].get("types") or [],
                         "max": int(c["magic"].get("maxPoints") or 0), "needs": en(c)})
            if u.get("lores"): rec["lores"] = u["lores"]
            out.append(rec)
    return sorted(out, key=lambda r: r["name"])

def items_for(slug):
    pool = {}
    groups = ["general", slug] + [k for k in items_raw
                                  if k not in ("general",) and k.startswith(slug)]
    # a faction's own virtue and pledge lists are keyed separately
    if slug == "kingdom-of-bretonnia":
        groups += ["knightly-virtues", "pledges-of-honour", "knightly-pledges-of-honour"]
    for g in groups:
        for it in items_raw.get(g, []) or []:
            pool[en(it).lower()] = {"name": en(it), "pts": int(it.get("points") or 0),
                                    "type": it.get("type") or "enchanted-item",
                                    **({"onePerArmy": True} if it.get("onePerArmy") else {})}
    return sorted(pool.values(), key=lambda r: (r["type"], r["pts"], r["name"]))

out = {}
for fac, slug in SLUG.items():
    out[fac] = {"units": units_for(fac, slug), "items": items_for(slug)}

out["_lores"] = {k: {"name": i18n.get(f"magic.lore.{k}", k),
                     "spells": [{"name": i18n.get("magic.spell." + re.sub(r"[^a-z0-9]+", "-",
                                 s.lower().replace("&", "and")).strip("-"), s.title()),
                                 "index": v.get("index", "")} for s, v in sp.items()]}
                 for k, sp in lores_raw.items()}
out["_credit"] = ("Unit, item and spell data from Old World Builder "
                  "(old-world-builder.com), CC BY 4.0. Rules links to tow.whfb.app.")
json.dump(out, open("old-world-catalogue.json", "w"), indent=1)

print(f'{os.path.getsize("old-world-catalogue.json")//1024} KB')
for f in SLUG:
    u = out[f]["units"]
    print(f'{f:<16}{len(u):>3} units  {sum(len(x["options"]) for x in u):>4} options  '
          f'{sum(1 for x in u for o in x["options"] if o["section"]=="mount"):>3} mounts  '
          f'{sum(len(x.get("rules",[])) for x in u):>4} rules  {len(out[f]["items"]):>4} items')
print(f'lores: {len(out["_lores"])}, spells: {sum(len(v["spells"]) for v in out["_lores"].values())}')
