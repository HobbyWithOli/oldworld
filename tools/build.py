import pdfplumber, re, subprocess, statistics, json
import os
PDF=os.environ.get("BOOK","/mnt/user-data/uploads/Forces_of_Fantasy.pdf")
import json as _j
RANGES=_j.loads(os.environ.get("RANGES",'{"Bretonnia":[86,119],"Wood Elves":[120,155],"High Elves":[156,196]}'))
ANCH=re.compile(r'^(Options:|Unit Size:|Troop Type:|Base Size:|Equipment:)$')
HDR=re.compile(r'\bM\s+WS\s+BS\s+S\s+T\s+W\s+I\s+A\s+Ld\s+Points\b')
LEAD=re.compile(r'\s*\.{3,}\s*')
COST=re.compile(r'^\+?(\d{1,4})\s*points?(?:\s+per\s+(model|unit))?\b|^(Free)\b', re.I)
FIELD=lambda k: re.compile(r'^\s*'+k+r':\s*(.+?)\s*$')
MAGIC=re.compile(r'magic (items|standard)', re.I)

def col_left(pg):
    ws=pg.extract_words()
    if not ws: return None
    lefts=[w["x0"] for w in ws if ANCH.match(w["text"])]
    if not lefts: lefts=[w["x0"] for w in ws if w["text"].startswith("Options")]
    return statistics.median(lefts) if lefts else None

def crop_text(n, L):
    x=max(0,int(L)-12)
    return subprocess.run(["pdftotext","-q","-layout","-f",str(n),"-l",str(n),
                           "-x",str(x),"-y","0","-W","430","-H","800",PDF,"-"],
                          capture_output=True,text=True).stdout

def parse_page(txt):
    lines=txt.splitlines()
    ent=[]
    for i,l in enumerate(lines):
        if not HDR.search(l): continue
        # heading = nearest non-blank line above
        title=None
        for k in range(i-1,max(-1,i-4),-1):
            if lines[k].strip(): title=lines[k].strip(); break
        pcol=l.index("Points")
        profiles=[]
        j=i+1
        while j < len(lines) and j < i+8:
            row=lines[j]
            if len(row) >= pcol - 2:
                # Points is the rightmost column; pick the numeric token
                # whose centre sits closest to the header's, rather than
                # the first one in a window - a row can carry * or - in
                # the stat columns and shift everything along.
                pmid = pcol + 3
                best=None
                for m2 in re.finditer(r'\+?\d{1,4}', row):
                    if m2.start() < pcol - 14: continue
                    mid=(m2.start()+m2.end())/2
                    d=abs(mid-pmid)
                    if best is None or d < best[0]: best=(d, m2.group(0))
                if best and best[0] <= 12:
                    nm=re.split(r'\s{2,}', row[:max(0,pcol-14)].strip())[0].strip()
                    if nm: profiles.append({"name":nm, "pts":best[1]})
            j+=1
        meta={}
        for k in range(i, min(i+22, len(lines))):
            for key in ("Troop Type","Base Size","Unit Size","Equipment"):
                m=FIELD(key).match(lines[k])
                if m and key not in meta:
                    meta[key]=re.split(r'\s{2,}', m.group(1))[0].strip()
        # options
        opts=[]; oi=None
        for k in range(i, min(i+26, len(lines))):
            if re.match(r'^\s*Options:\s*$', lines[k]): oi=k; break
        if oi is not None:
            group=0; excl=False; alt=0; bullet_from=0
            for k in range(oi+1, min(oi+40, len(lines))):
                l2=lines[k]
                # the next unit entry begins; this one's options are done
                if re.search(r'Special Rules:|Troop Type:|Base Size:', l2): break
                if HDR.search(l2): break
                # "Or:" makes what follows an alternative to what came before
                # "Or:" makes everything after it an alternative to the
                # items of the bullet so far: either set, not both
                if re.match(r'^\s*Or:(\s|$)', l2):
                    group+=1; excl=True; alt+=1
                    for o in opts[bullet_from:]:
                        o["alt"]=alt; o["altSide"]=0
                    continue
                # a new top-level bullet always resets exclusivity: it only
                # holds for the items under the bullet that declared it
                head0=re.split(r'\s{6,}', l2.strip())[0]
                if re.match(r'^•', head0):
                    group+=1; bullet_from=len(opts); alt_open=False
                    head=re.sub(r'^•\s*','',head0).rstrip(':')
                    excl = bool(re.search(r'one of the following|either|one of these', head, re.I))
                if not LEAD.search(l2): continue
                label, rest = LEAD.split(l2, 1)
                sub = bool(re.match(r'^\s*-', label))
                label = re.sub(r'^\s*[•\-]\s*','', label).strip()
                m=COST.match(rest.strip())
                if not m or not label: continue
                if m.group(3): pts, per = 0, "unit"
                else:
                    pts=int(m.group(1))
                    per = m.group(2) or ("unit" if MAGIC.search(label) else "model")
                rec={"label":label, "pts":pts, "per":per,
                     "group": group if (sub and excl) else None,
                     "kind": "budget" if MAGIC.search(label) else "option"}
                if alt and any(o.get("alt")==alt for o in opts):
                    rec["alt"]=alt; rec["altSide"]=1
                opts.append(rec)
        if title and profiles:
            ent.append({"entry":title, "profiles":profiles, **meta, "options":opts})
    return ent

out={}
with pdfplumber.open(PDF) as doc:
    for fac,(a,b) in RANGES.items():
        ents=[]
        for n in range(a,b+1):
            L=col_left(doc.pages[n-1])
            if L is None: continue
            ents += parse_page(crop_text(n,L))
        out[fac]=ents
        print(f"{fac}: {len(ents)} entries, {sum(len(e['options']) for e in ents)} options")
json.dump(out, open(os.environ.get("ENT","entries.json"),"w"), indent=1)
