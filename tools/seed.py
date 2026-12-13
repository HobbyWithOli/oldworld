import json
# name, category, points per model, minimum unit size
C = {
 "Bretonnia": [
  ("Duke","character",175,1),("Baron","character",100,1),("Paladin","character",60,1),
  ("Prophetess","character",135,1),("Damsel","character",60,1),("Sergeant-at-Arms","character",45,1),
  ("Knights of the Realm on Foot","core",11,5),("Mounted Knights of the Realm","core",24,5),
  ("Men-at-Arms","core",4,10),("Peasant Bowmen","core",5,10),("Knights Errant","core",19,5),
  ("Squires","special",7,5),("Questing Knights","special",26,5),("Pegasus Knights","special",55,3),
  ("Mounted Yeomen","special",13,5),("Battle Pilgrims","special",8,5),
  ("Grail Knights","rare",38,3),("Field Trebuchet","rare",100,1),
 ],
 "Wood Elves": [
  ("Glade Lord","character",135,1),("Glade Captain","character",70,1),("Spellweaver","character",155,1),
  ("Spellsinger","character",80,1),("Shadowdancer","character",85,1),("Waystalker","character",85,1),
  ("Treeman Ancient","character",265,1),("Branchwraith","character",80,1),
  ("Glade Guard","core",11,5),("Eternal Guard","core",13,5),("Dryads","core",13,5),("Glade Riders","core",18,5),
  ("Deepwood Scouts","special",13,5),("Wildwood Rangers","special",14,5),("Wardancers","special",16,5),
  ("Sisters of the Thorn","special",24,5),("Wild Riders","special",27,5),("Warhawk Riders","special",44,3),
  ("Tree Kin","special",51,2),
  ("Treemen","rare",215,1),("Waywatchers","rare",16,5),("Great Eagles","rare",60,1),
 ],
 "High Elves": [
  ("Prince","character",130,1),("Noble","character",70,1),("Archmage","character",155,1),
  ("Mage","character",80,1),("Dragon Mage","character",275,1),("Handmaiden of the Everqueen","character",65,1),
  ("Elven Spearmen","core",9,5),("Elven Archers","core",10,5),("Lothern Sea Guard","core",11,5),
  ("Ellyrian Reavers","core",16,5),("Silver Helms","core",23,5),
  ("White Lions of Chrace","special",14,5),("Swordmasters of Hoeth","special",14,5),
  ("Phoenix Guard","special",16,5),("Shadow Warriors","special",14,5),("Tiranoc Chariot","special",75,1),
  ("Dragon Princes of Caledor","special",37,5),
  ("Sisters of Avelorn","rare",15,5),("Lion Chariot of Chrace","rare",125,1),("Lothern Skycutter","rare",90,1),
  ("Flamespyre Phoenix","rare",170,1),("Frostheart Phoenix","rare",205,1),("Great Eagles","rare",60,1),
  ("Eagle-claw Bolt Thrower","rare",80,1),
 ],
}
out={f:[{"name":n,"cat":c,"per":p,"min":m} for n,c,p,m in rows] for f,rows in C.items()}
json.dump(out, open("catalogue.json","w"), indent=1)
ORDER=["character","core","special","rare"]
LAB={"character":"Characters","core":"Core","special":"Special","rare":"Rare"}
lines=["# Forces of Fantasy — unit catalogue",""]
for f,rows in C.items():
    lines += [f"## {f}", "", "| Unit | Category | Points each | Min size | ×min |", "|---|---|---:|---:|---:|"]
    for cat in ORDER:
        for n,c,p,m in rows:
            if c!=cat: continue
            lines.append(f"| {n} | {LAB[c]} | {p} | {m} | {p*m} |")
    lines.append("")
open("catalogue.md","w").write("\n".join(lines))
print(f"{sum(len(v) for v in out.values())} units across {len(out)} factions")
for f,v in out.items(): print(f"  {f}: {len(v)}")
