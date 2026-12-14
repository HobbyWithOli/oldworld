import subprocess, re, json
UP="/mnt/user-data/uploads/"
FOF=UP+"Forces_of_Fantasy.pdf"; RH=UP+"Ravening_Hordes_2.pdf"
CORE=UP+"df0f08e7-Core_Rulebook_compressed.pdf"
AJ={"Bretonnia":UP+"f200c214-Arcane_Journal_-_Kingdom_of_Bretonnia_compressed.pdf",
    "High Elves":UP+"cc14aa8f-Arcane_Journal_-_High_Elf_Realms_compressed.pdf",
    "Wood Elves":UP+"ae89fec0-Arcane_Journal_-_Wood_Elf_Realms_compressed.pdf",
    "Orcs & Goblins":UP+"4120d975-Arcane_Journal_-_Orc_and_Goblin_Tribes_compressed.pdf",
    "Chaos":UP+"171b750b-Arcane_Journal_-_Warriors_of_Chaos_compressed.pdf"}
SRC={"Bretonnia":[(FOF,87,87),(FOF,103,108),(AJ["Bretonnia"],47,51)],
     "Wood Elves":[(FOF,143,148),(AJ["Wood Elves"],47,51)],
     "High Elves":[(FOF,182,187),(AJ["High Elves"],47,51)],
     "Orcs & Goblins":[(RH,43,48),(AJ["Orcs & Goblins"],47,51)],
     "Chaos":[(RH,79,84),(AJ["Chaos"],47,51)]}
COMMON=[(CORE,339,344)]   # the rulebook's Common Magic Items

ITEM=re.compile(r'(?P<name>[A-Z][A-Za-z’\'\- ]{2,44}?)\s*\.{3,}\s*\+?(?P<pts>\d{1,3})\s*points', re.I)
INFAMY=re.compile(r'Army of Infamy', re.I)

def kind(nm):
    """What the item can go on. The books' own sub-headings do not survive
       extraction, but the distinction that matters at the table does:
       a banner may only be borne by a standard bearer."""
    n=nm.lower()
    if n.startswith("virtue"): return "virtue"
    if re.search(r'\bvow\b', n): return "vow"
    if re.search(r'\b(banner|standard|pennant|tapestry)\b', n): return "standard"
    return "item"

def grab(pdf,a,b):
    t=subprocess.run(["pdftotext","-q","-layout","-f",str(a),"-l",str(b),pdf,"-"],
                     capture_output=True,text=True).stdout
    lines=t.splitlines(); out=[]
    for i,line in enumerate(lines):
        for m in ITEM.finditer(line):
            nm=re.split(r'\s{3,}', m.group("name").strip())[-1].strip()
            nm=re.sub(r'^(Virtue|The)\s+(?=Virtue\b)','',nm).strip()
            nm=re.sub(r'^-\s*','',nm).strip()
            if len(nm) < 3: continue
            # this campaign fields no Armies of Infamy, so an item only they
            # may take would be an illegal choice offered
            near=" ".join(lines[i:i+7])
            if INFAMY.search(near): continue
            out.append({"name":nm, "pts":int(m.group("pts")), "kind":kind(nm)})
    return out

def dedupe(rows):
    seen={}
    for r in rows:
        k=r["name"].lower()
        if k not in seen or r["pts"] < seen[k]["pts"]: seen[k]=r
    return sorted(seen.values(), key=lambda r:(r["kind"], r["pts"], r["name"]))

out={"_common": dedupe([r for p,a,b in COMMON for r in grab(p,a,b)])}
for fac,srcs in SRC.items(): out[fac]=dedupe([r for p,a,b in srcs for r in grab(p,a,b)])
json.dump(out, open("items.json","w"), indent=1)
for k,v in out.items():
    by={}
    for r in v: by[r["kind"]]=by.get(r["kind"],0)+1
    print(f"{k:<16} {len(v):>3}  " + "  ".join(f"{a} {b}" for a,b in sorted(by.items())))
