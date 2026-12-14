import json
U=json.load(open("all_units.json"))

CATS={
 "Bretonnia":{
  "character":["Duke","Baron","Paladin","Prophetess","Damsel","Sergeant-at-Arms"],
  "core":["Knight of the Realm (11 pts)","Knight of the Realm (24 pts)","Man-at-Arms","Peasant Bowmen","Knight Errant"],
  "special":["Squire","Questing Knight","Pegasus Knight","Mounted Yeoman","Battle Pilgrims & Grail Reliquae"],
  "rare":["Grail Knight","Field Trebuchet"]},
 "Wood Elves":{
  "character":["Glade Lord","Glade Captain","Spellweaver","Spellsinger","Shadowdancer","Waystalker","Treeman Ancient","Branchwraith"],
  "core":["Glade Guard","Eternal Guard","Dryad","Glade Rider"],
  "special":["Deepwood Scout","Wildwood Ranger","Wardancer","Sister of the Thorn","Wild Rider","Warhawk Rider","Tree Kin"],
  "rare":["Waywatcher","Great Eagle","Treeman"]},
 "High Elves":{
  "character":["Prince","Noble","Archmage","Mage","Dragon Mage","Handmaiden"],
  "core":["Elven Spearman","Elven Archer","Lothern Sea Guard","Ellyrian Reaver","Silver Helm"],
  "special":["White Lion","Swordmasters Of Hoeth","Phoenix Guard","Shadow Warrior","Tiranoc Chariot","Dragon Prince"],
  "rare":["Sister of Avelorn","Lion Chariot","Lothern Skycutter","Flamespyre Phoenix","Frostheart Phoenix","Great Eagle","Eagle-claw Bolt Thrower"]},
 "Orcs & Goblins":{
  "core":["Orc Boy","Goblin","Snotlings","Night Goblin","Squig Herder","Cave Squig","Goblin Spider Rider Mob","Wolf Rider"],
  "special":["Black Orc","Common Troll","River Troll","Stone Troll","Boar Boy","Goblin Wolf Chariot","Snotling Pump Wagon","Night Goblin Squig Hopper Mob","Goblin Bolt Throwa"],
  "rare":["Arachnarok Spider","Giant","Mangler Squig","Rock Lobber","Doom Diver Catapult"]},
 "Chaos":{
  "character":["Chaos Lord","Exalted Champion","Aspiring Champion","Daemon Prince","Sorcerer Lord","Exalted Sorcerer"],
  "core":["Chaos Warrior","Chosen Chaos Warrior","Chaos Marauder","Forsaken","Chaos Knight","Chosen Chaos Knight","Marauder Horseman","Chaos Warhound"],
  "special":["Chaos Ogre","Chaos Troll","Chaos Spawn","Chariot","Chimera"],
  "rare":["Gorebeast Chariot","Hellcannon"]},
}
# crew profiles belong to the machine they ride, not the muster list
DROP={"Peasant crew","Tiranoc Charioteer (x2)","Lion Charioteer (x2)","Sea Guard Crew (x3)",
      "Sea Guard Crew","Goblin Crew (x3)","Snotling Crew (x6)","Goblin Crew (x8)","Goblin Crew",
      "Chaos Charioteer (x2)","Chaos Dwarf"}

# Corrections the books' own layout does not express. The Marks of
# Chaos are printed as separate bullets, so nothing in the text marks
# them as a choice, but a unit bears one Mark.
PICK_ONE=[r'^Mark of ']

def drop_lone_groups(opts):
    import collections
    c=collections.Counter(o["group"] for o in opts if o["group"] is not None)
    for o in opts:
        if o["group"] is not None and c[o["group"]] < 2: o["group"]=None
    return opts

def regroup(opts):
    """Put options matching a pick-one pattern into a group of their own."""
    import re as _re
    nxt = max([o["group"] for o in opts if o["group"] is not None] or [0]) + 1
    for pat in PICK_ONE:
        hits=[o for o in opts if _re.search(pat, o["label"], _re.I)]
        if len(hits) > 1:
            for o in hits: o["group"]=nxt
            nxt+=1
    return drop_lone_groups(opts)

out={}; unplaced=[]
for fac, units in U.items():
    m={}
    for cat, names in CATS.get(fac,{}).items():
        for n in names: m[n]=cat
    rows=[]
    for u in units:
        if u["name"] in DROP: continue
        cat=m.get(u["name"])
        if cat is None:
            cat = "character" if "character" in (u["type"] or "").lower() else None
        if cat is None:
            unplaced.append((fac,u["name"],u["pts"])); continue
        size=str(u["size"] or "")
        digits="".join(ch for ch in size if ch.isdigit())
        rows.append({"name":u["name"],"cat":cat,"per":u["pts"],
                     "min":max(1,int(digits or 1)),"size":size,
                     "type":u["type"],"equip":u["equip"],
                     "options":regroup([{"label":o["label"],"pts":o["pts"],"per":o["per"],
                                 "group":o["group"],"kind":o["kind"],
                                 **({"alt":o["alt"],"altSide":o["altSide"]} if o.get("alt") else {})}
                                for o in u["options"]])})
    out[fac]=sorted(rows, key=lambda r: r["name"])
json.dump(out, open("old-world-catalogue.json","w"), indent=1)

import os
print("faction            units  options  by category")
for f,rows in out.items():
    bc={}
    for r in rows: bc[r["cat"]]=bc.get(r["cat"],0)+1
    print(f"{f:<18} {len(rows):>5} {sum(len(r['options']) for r in rows):>8}  " +
          " ".join(f"{k} {v}" for k,v in sorted(bc.items())))
print("\nunplaced:", unplaced or "none")
print("size:", round(os.path.getsize("old-world-catalogue.json")/1024), "KB")
