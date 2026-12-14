import subprocess, re, json, pdfplumber, statistics
BOOKS=[("/mnt/user-data/uploads/Forces_of_Fantasy.pdf",
        {"Bretonnia":86,"Wood Elves":120,"High Elves":156}),
       ("/mnt/user-data/uploads/Ravening_Hordes_2.pdf",
        {"Orcs & Goblins":12,"Chaos":56})]
HEAD=re.compile(r'^(Characters|Core|Special|Rare|Mercenaries|Allies)\s*$')

def gutter(pdf, page):
    """Where the right-hand column starts, from the x of the headings."""
    with pdfplumber.open(pdf) as doc:
        ws=doc.pages[page-1].extract_words()
    xs=sorted({round(w["x0"]) for w in ws if w["text"] in
               ("Characters","Core","Special","Rare","Mercenaries","Allies")})
    if len(xs) < 2: return None
    # the biggest jump between heading x positions is the gutter
    gaps=[(xs[i+1]-xs[i], xs[i+1]) for i in range(len(xs)-1)]
    g=max(gaps)[1]
    return g

def comp(pdf, page):
    cuts=gutter(pdf,page)
    t=subprocess.run(["pdftotext","-q","-layout","-f",str(page),"-l",str(page),pdf,"-"],
                     capture_output=True,text=True).stdout
    lines=t.splitlines()
    # map the pdf x to a character column by finding a heading in the text
    col=None
    for l in lines:
        for h in ("Rare","Special","Mercenaries","Allies"):
            i=l.find(h)
            if i > 20 and l[:i].strip()=="" or (i>20 and HEAD.match(l[i:].strip())):
                col=i; break
        if col: break
    cats={}
    for side in (0,1):
        cur=None
        for raw in lines:
            line = raw[:col] if side==0 else raw[col:]
            s=line.strip()
            if HEAD.match(s): cur=s; cats.setdefault(cur,[]); continue
            if not cur or cur in ("Mercenaries","Allies"): continue
            if not s.startswith("•"): continue
            body=re.sub(r'^•\s*','',s)
            body=re.sub(r'^\d+[\-+]?\d*\s+','',body)
            body=re.sub(r'\s+per\s+.*$','',body)
            body=re.sub(r'^(unit|units)\s+of\s+','',body)
            for part in re.split(r'\s+and/or\s+|,\s+|\s+or\s+', body):
                p=re.sub(r'^(unit|units)\s+of\s+','',part.strip().rstrip('.').strip())
                if p and len(p)>2 and not p[0].isdigit() and "may " not in p.lower():
                    cats[cur].append(p)
    return {k:v for k,v in cats.items() if k not in ("Mercenaries","Allies")}, col

out={}
for pdf, pages in BOOKS:
    for fac, pg in pages.items():
        c, col = comp(pdf,pg)
        out[fac]=c
        print("="*58); print(f"{fac}  (gutter col {col})")
        for k,v in c.items(): print(f"  {k}: {' | '.join(v)}")
json.dump(out, open("cats.json","w"), indent=1)
