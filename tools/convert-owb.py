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
    """The English name. A note can be a list of them - "0-1 per army",
       "Replace Close Order" - which reads as a sentence, not a list."""
    if isinstance(o, list):
        return ", ".join(x for x in (en(i) for i in o) if x) or d
    return (o or {}).get("name_en", d) if isinstance(o, dict) else (o or d)

def plain(name):
    """Old World Builder tells two same-named units apart with a brace -
       Griffon {high elves}. Inside one army's list there is only ever
       the one, so the brace is noise on a card."""
    return re.sub(r"\s*\{[^}]*\}", "", name or "").strip()

def allowed(o, slug):
    """Options can be limited to one army composition. This campaign uses
       each faction's Grand Army list and no Armies of Infamy."""
    ac = o.get("armyComposition")
    if ac is None: return True
    if isinstance(ac, str): return ac == slug
    if isinstance(ac, list): return slug in ac
    if isinstance(ac, dict): return slug in ac
    return True

# ---------------------------------------------------------------- index
# The rules index keys everything - units, mounts, magic items, spells,
# special rules - by a flattened name. Matching against it gives each
# one a page reference, a link, and for a unit its profile. The text
# itself is NOT taken: the app fetches that at view time.
def idxkey(s):
    s = (s or "").strip().lower()
    s = re.sub(r"\*+$", "", s)
    s = s.replace("{", " ").replace("}", " ")        # {warriors of chaos}
    s = re.sub(r"\(([^)]*)\)", r" \1 ", s)            # (if mounted)
    s = re.sub(r"[^a-z0-9 ]+", " ", s)               # commas, apostrophes
    return re.sub(r"\s+", " ", s).strip()

IDX = {idxkey(k): v for k, v in rules_index.items()}
IDX_KEYS = sorted(IDX)

def look(name, slug=None):
    k = idxkey(name)
    if not k: return None
    # "Regeneration (5+)" and "Fly (10)" are one rule with a value on
    # it, so the value comes off before the name is looked up.
    bare = idxkey(re.sub(r"\s*\([^)]*\)", "", (name or "").replace("{", " ").replace("}", " ")))
    for c in (k, bare, re.sub(r"ies$", "y", k), re.sub(r"s$", "", k), "the " + k,
              re.sub(r"^the ", "", k), re.sub(r"s$", "", bare)):
        if c and c in IDX: return IDX[c]
    # Several armies have a Chaos Armour, so "chaos armour" alone is
    # ambiguous and the army settles it.
    if slug:
        army = idxkey(slug.replace("-", " "))
        for c in (f"{k} {army}", f"{bare} {army}"):
            if c in IDX: return IDX[c]
    # "Orion" -> "orion the king in the woods", but only when one entry fits
    for base in (k, bare):
        pre = [x for x in IDX_KEYS if x.startswith(base + " ")]
        if len(pre) == 1: return IDX[pre[0]]
    return None

def kit_for(label, slug=None):
    """A piece of equipment is a rule too - what a shield is worth, when
       a lance counts. One label often lists several: "Hand weapons,
       Shields" or "Heavy armour, Barding", so each part is looked up on
       its own against the rulebook's weapons and armour."""
    out, seen = [], set()
    for part in re.split(r"\s*,\s*", re.sub(r"\s*\([^)]*\)", "", label or "")):
        part = part.strip()
        if not part: continue
        hit = look(part, slug)
        url = str((hit or {}).get("url", ""))
        if url.startswith("weapons-of-war/") and url not in seen:
            seen.add(url)
            out.append({"name": part, "url": url, "page": hit.get("page", "")})
    return out

def ref(name, slug=None):
    """What the app needs to show a thing and link to its rule."""
    hit = look(name, slug)
    if not hit: return {}
    out = {}
    if hit.get("url"): out["url"] = hit["url"]
    if hit.get("page"): out["page"] = hit["page"]
    if hit.get("troopType"): out["troop"] = hit["troopType"]
    if hit.get("stats"):
        out["stats"] = [{k: v for k, v in row.items() if v not in ("", None)}
                        for row in hit["stats"]]
    return out

def rules_for(u, slug=None):
    out = []
    for name in re.split(r",\s*", en(u.get("specialRules"), "")):
        n = name.strip()
        if not n: continue
        out.append({"name": n, **ref(n, slug)})
    return out

# Old World Builder omits the per-model flag on these, so a unit-wide
# upgrade prices once instead of once a model. Each was read back from
# the books: "Any model in the unit may take ... +N points per model".
# Keyed by unit and option label; add to it only with a page to hand.
PER_MODEL_FIX = {
    ("Border Princes Brigands", "Additional hand weapon"),
    ("Border Princes Brigands", "Shields"),
    ("Black Orc Mob", "Additional hand weapons"),
    ("Black Orc Mob", "Great weapons"),
    ("Black Orc Mob", "Shields"),
    ("Dragon Ogre Shaggoth", "Additional hand weapon"),
    ("Dragon Ogre Shaggoth", "Great weapon"),
    ("Minotaur Herd", "Additional hand weapon"),
    ("Minotaur Herd", "Great weapon"),
    ("Minotaur Herd", "Shield"),
    ("Wardancers", "Additional hand weapon"),
}

def opts_for(u, slug):
    """Everything buyable on a unit, each tagged with the section it
       belongs in. Tagging here rather than guessing from the label in
       the app means the app never has to pattern-match prose."""
    out = []
    def add(src, section, locked_key=None, group=None):
        for o in src or []:
            if not allowed(o, slug): continue
            rec = {"label": en(o), "pts": int(o.get("points") or 0),
                   "per": "model" if (o.get("perModel") or (en(u), en(o)) in PER_MODEL_FIX) else "unit",
                   "section": section, "group": group, "kind": "option"}
            note = en(o.get("notes"), "")
            if note: rec["label"] += f" ({note})"
            if locked_key and (o.get(locked_key) or o.get("active")):
                rec["locked"] = True
            if o.get("magic"):
                rec["grants"] = en(o)
            # An option that names a special rule - a Mark of Chaos, a
            # Kindred - carries that rule with it. Only special rules:
            # matching an option called "Shields" against the whole
            # index would link it to somebody's magic shield.
            r = ref(en(o), slug)
            if str(r.get("url", "")).startswith("special-rules/"):
                rec["url"], rec["page"] = r["url"], r.get("page", "")
            if section in ("equipment", "options"):
                k = kit_for(rec["label"], slug)
                if k: rec["kit"] = k
            # An option can carry its own choice beneath it - a Wizard
            # and the levels it may be bought up to. The parent is the
            # label, the children are a pick-one of their own, and the
            # points live on the children.
            kids = [k for k in (o.get("options") or []) if allowed(k, slug)]
            if kids:
                rec.pop("url", None); rec.pop("page", None)
                gid = f"sub-{len(out)}"
                rec["locked"] = True if o.get("alwaysActive") else rec.get("locked", False)
                if not rec["locked"]: rec.pop("locked", None)
                out.append(rec)
                for k in kids:
                    kr = ref(en(k), slug)
                    krule = ({"url": kr["url"], "page": kr.get("page", "")}
                             if str(kr.get("url", "")).startswith("special-rules/") else {})
                    out.append({"label": en(k), "pts": int(k.get("points") or 0),
                                "per": "model" if k.get("perModel") else "unit",
                                "section": section, "group": gid, "kind": "option",
                                **({"default": True} if k.get("active") else {}),
                                **({"needs": rec["label"]} if not rec.get("locked") else {}),
                                **krule})
                continue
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
                "rules": rules_for(u, slug),
                **ref(en(u)),
            }
            if u.get("maximum"): rec["max"] = int(u["maximum"])
            mounts = [m for m in (u.get("mounts") or []) if allowed(m, slug)]
            if mounts:
                rec["mounts"] = [{"name": en(m), "pts": int(m.get("points") or 0),
                                  **({"default": True} if m.get("active") else {}),
                                  **ref(en(m))} for m in mounts]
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

# Which item list holds each kind of thing - knightly-virtues holds the
# virtues, elven-honours the honours - so that an allowance asking for a
# type can be answered without naming its list by hand.
POOL_OF_TYPE = {}
for _g, _xs in items_raw.items():
    for _it in (_xs or []):
        if isinstance(_it, dict) and _it.get("type"):
            POOL_OF_TYPE.setdefault(_it["type"], set()).add(_g)

def items_for(slug, wanted_types=()):
    """The general list, the faction's own, and whatever list answers an
       allowance this faction's units offer - forest spites, elven
       honours, gifts of chaos. Without this they offer an empty page."""
    pool = {}
    groups = ["general", slug] + [k for k in items_raw
                                  if k not in ("general",) and k.startswith(slug)]
    # Only reach outside for a type the base lists cannot answer: a
    # common type like "weapon" appears in every faction's list, and
    # pulling those in would offer a High Elf the Orcs' magic swords.
    covered = {it.get("type") for g in groups for it in (items_raw.get(g) or [])}
    for t in sorted(set(wanted_types) - covered):
        groups += sorted(POOL_OF_TYPE.get(t, ()))
    for g in dict.fromkeys(groups):
        for it in items_raw.get(g, []) or []:
            pool[en(it).lower()] = {"name": en(it), "pts": int(it.get("points") or 0),
                                    "type": it.get("type") or "enchanted-item",
                                    **({"onePerArmy": True} if it.get("onePerArmy") else {}),
                                    **ref(en(it))}
    return sorted(pool.values(), key=lambda r: (r["type"], r["pts"], r["name"]))

out = {}
for fac, slug in SLUG.items():
    units = units_for(fac, slug)
    wanted = {t for u in units for o in u["options"]
              if o["kind"] == "budget" for t in (o.get("types") or [])}
    out[fac] = {"units": units, "items": items_for(slug, wanted)}

def spell_slug(name):
    """An apostrophe closes up rather than becoming a gap: the index
       knows the-ladys-gift, not the-lady-s-gift."""
    t = name.lower().replace("&", "and").replace("'", "").replace("\u2019", "")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")

def titled(name):
    """Title case that leaves 's alone and keeps the small words small."""
    small = {"of", "the", "and", "a", "an", "to", "in", "on", "from", "with"}
    out = []
    for i, w in enumerate(name.split()):
        out.append(w if (w.lower() in small and i) else
                   re.sub(r"^([a-z])", lambda m: m.group(1).upper(), w))
    return " ".join(out)

out["_lores"] = {k: {"name": i18n.get(f"magic.lore.{k}", k),
                     "spells": [{"name": i18n.get("magic.spell." + spell_slug(s), titled(s)),
                                 "index": v.get("index", ""),
                                 **ref(i18n.get("magic.spell." + spell_slug(s), titled(s)))}
                                for s, v in sp.items()]}
                 for k, sp in lores_raw.items()}
# Every reference has been resolved by now, so the display names can
# drop the disambiguating braces they were matched on.
def tidy(x):
    if isinstance(x, dict):
        for k in ("name", "label"):
            if isinstance(x.get(k), str): x[k] = plain(x[k])
        for v in x.values(): tidy(v)
    elif isinstance(x, list):
        for v in x: tidy(v)
for fac, v in out.items():
    if not fac.startswith("_"): tidy(v)

out["_rulesBase"] = "https://tow.whfb.app/"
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
