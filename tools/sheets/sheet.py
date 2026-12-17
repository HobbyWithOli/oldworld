"""An army sheet per general, in the shape of the one Alex brought.

Everything here comes from the campaign, from the Old World Builder
catalogue, from the online rules index, or from the books. Nothing is
derived or guessed: a figure this cannot source is left out rather
than invented, and the page reference is always there so the book
settles it."""
import json, os, re, sys, html as H, datetime, pathlib, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from gloss import GLOSS

DB = ("https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app"
      "/campaigns/%s/oldworld-campaign-v3.json")

def campaign():
    """The live campaign, or a file named on the command line.

    Sheets go stale the moment somebody edits their list, so the
    default is to fetch rather than to read a snapshot somebody took
    weeks ago."""
    if len(sys.argv) > 1 and not sys.argv[1].startswith("-"):
        raw = json.load(open(sys.argv[1], encoding="utf-8"))
    else:
        code = os.environ.get("CAMPAIGN", "oldworld")
        with urllib.request.urlopen(DB % code, timeout=40) as r:
            raw = json.load(r)
    return json.loads(raw) if isinstance(raw, str) else raw

CAMP = campaign()

def catalogue_of(camp):
    """Keyed by faction, each a list of units.

    The campaign carries its own copy of everything its generals can
    field - name, cost, minimum size, options, rules, profile, troop
    type and page - so there is nothing to fetch from outside it. It
    used to be read from an 845KB dump of the whole Old World Builder
    catalogue sitting in a scratch folder, which is both more than is
    needed and the first thing to disappear."""
    out = {}
    for fac, entry in (camp.get("catalogue") or {}).items():
        units = entry if isinstance(entry, list) else (entry or {}).get("units") or []
        out[fac] = {"units": units}
    return out

CAT  = catalogue_of(CAMP)
KIT  = json.load(open(HERE / "kit.json", encoding="utf-8"))
BOOK = json.load(open(HERE / "bookdata.json", encoding="utf-8"))
TODAY = datetime.date.today().strftime("%d-%m-%Y")

CATS = [("character","Characters"),("core","Core"),("special","Special"),
        ("rare","Rare"),("mercenary","Mercenaries")]
PROFILE = ["M","WS","BS","S","T","W","I","A","Ld"]

# A motif and a title for each army, in its own idiom rather than
# Khorne's. The colour is the general's own, as the campaign has it.
FACTION = {
  "Bretonnia":      ("⚜", "The Lady's Own",        "Kingdom of Bretonnia"),
  "Wood Elves":     ("❀", "The Deeper Wood",       "Wood Elf Realms"),
  "High Elves":     ("☀", "The Sapphire Host",     "High Elf Realms"),
  "Orcs & Goblins": ("⚔", "Da Proper Big Waaagh",  "Orc & Goblin Tribes"),
  "Chaos":          ("✦", "The Eightfold Path",    "Warriors of Chaos"),
}

def fkey(f): return (f or "").split("(")[0].strip()
def esc(s):  return H.escape(str(s))
def num(v):
    try: return int(float(v))
    except Exception: return 0

def unit_pts(u):
    pm = sum(o["pts"] for i,o in enumerate(u["options"])
             if u["opts"].get(str(i)) and o.get("per")=="model" and o["kind"]!="budget")
    pu = sum(o["pts"] for i,o in enumerate(u["options"])
             if u["opts"].get(str(i)) and o.get("per")!="model" and o["kind"]!="budget")
    picks = sum(p["pts"] for ps in (u.get("picks") or {}).values() for p in ps)
    return (num(u["per"]) + pm) * num(u["n"]) + pu + picks

def taken(u, *sections):
    out=[]
    for i,o in enumerate(u["options"]):
        if not u["opts"].get(str(i)) or o["kind"]=="budget": continue
        if sections and (o.get("section") or "options") not in sections: continue
        out.append((i,o))
    return out

def cost_line(u):
    """What the price is made of, so it can be checked by eye."""
    n = num(u["n"]); bits=[f"{n}×{num(u['per'])}" if n>1 else f"{num(u['per'])}"]
    for i,o in taken(u):
        if not o.get("pts"): continue
        bits.append(f"{o['label'].split(' (')[0]} {o['pts']*(n if o.get('per')=='model' else 1)}")
    for ps in (u.get("picks") or {}).values():
        for p in ps:
            if p.get("pts"): bits.append(f"{p['name']} {p['pts']}")
    return " + ".join(bits)

def wargear(u):
    g=[o["label"] for _,o in taken(u,"equipment")]
    g+=[o["label"] for _,o in taken(u,"options")]
    g+=[o["label"] for _,o in taken(u,"command")]
    m=[o["label"] for _,o in taken(u,"mount") if o["label"]!="On foot"]
    if m: g.append(m[0])
    for ps in (u.get("picks") or {}).values():
        g += [p["name"] for p in ps]
    # "Hand weapons, Shields" and "Hand weapons, Shortbows" both name
    # the hand weapons, so the parts are deduplicated, not the labels.
    seen=set(); out=[]
    for x in g:
        for part in re.split(r",\s*(?![^(]*\))", x):
            part=part.strip()
            if not part: continue
            k=part.lower()
            if k not in seen: seen.add(k); out.append(part)
    return out

CSS = """
@page { size: A4; margin: 15mm 14mm 16mm; @bottom-center {
  content: counter(page) " of " counter(pages); font: 8pt 'Crimson Text', serif; color: #8a8378; } }
body { font: 10.5pt/1.45 'Crimson Text', Georgia, serif; color: #241f1a; }
h1 { font-size: 23pt; margin: 0; font-weight: 600; letter-spacing: .01em; }
.sub { color: #6b6050; font-size: 9.5pt; margin: 2pt 0 10pt; }
.badge { float: right; font-size: 15pt; color: var(--c); font-weight: 600; }
h2 { font-size: 12pt; margin: 14pt 0 4pt; padding-bottom: 2pt;
     border-bottom: 1.6pt solid var(--c); letter-spacing: .06em; text-transform: uppercase; }
h3 { font-size: 13pt; margin: 11pt 0 1pt; font-weight: 600; page-break-after: avoid; }
h3 .pts { float: right; font-size: 11pt; color: var(--c); }
table { width: 100%; border-collapse: collapse; font-size: 9.6pt; }
th { text-align: left; font-weight: 600; font-size: 8.4pt; letter-spacing: .07em;
     text-transform: uppercase; color: #6b6050; border-bottom: .6pt solid #c9bfab; padding: 2pt 4pt 2pt 0; }
td { padding: 2.4pt 4pt 2.4pt 0; border-bottom: .4pt solid #e4dcc9; vertical-align: top; }
td.n, th.n { text-align: right; padding-right: 12pt; white-space: nowrap; }
table.roster { table-layout: fixed; }
table.roster col.u { width: 27%; } table.roster col.m { width: 9%; }
table.roster col.g { width: 52%; } table.roster col.p { width: 12%; }
table.kit { table-layout: fixed; }
table.kit col.w { width: 34%; } table.kit col.r { width: 12%; }
table.kit col.s { width: 9%; } table.kit col.a { width: 9%; } table.kit col.x { width: 36%; }
tr.cat td { border: none; padding-top: 7pt; font-size: 8.6pt; letter-spacing: .07em;
            text-transform: uppercase; color: var(--c); font-weight: 600; }
tr.tot td { border-top: 1.2pt solid #241f1a; border-bottom: none; font-weight: 600; padding-top: 4pt; }
.unit { page-break-inside: avoid; margin-bottom: 9pt; }
.meta { color: #6b6050; font-size: 9pt; margin: 1pt 0 4pt; }
.prof { font-size: 9.4pt; margin: 3pt 0 5pt; }
.prof td { border: none; padding: 1pt 5pt 1pt 0; }
.prof td.lbl { color: #6b6050; width: 34%; }
.prof .k { color: #8a8378; font-size: 7.6pt; letter-spacing: .04em; }
.field { margin: 2pt 0; }
.field .l { color: #6b6050; font-size: 8.4pt; letter-spacing: .07em; text-transform: uppercase;
            display: inline-block; min-width: 72pt; }
.rules { font-size: 9.3pt; color: #3a332a; }
.gloss { column-count: 2; column-gap: 14pt; font-size: 8.9pt; }
.gloss p { margin: 0 0 4.5pt; break-inside: avoid; }
.gloss b { font-weight: 600; }
.pg { color: #8a8378; font-size: 8pt; }
.foot { margin-top: 12pt; padding-top: 5pt; border-top: .6pt solid #c9bfab;
        font-size: 7.8pt; color: #6b6050; line-height: 1.4; }
.motif { font-size: 20pt; color: var(--c); }
"""

def profile_table(rows, label=None):
    if not rows: return ""
    out = ['<table class="prof">']
    for r in rows:
        name = r.get("Name") or label or ""
        cells = "".join(f'<td><span class="k">{k}</span> {esc(r[k])}</td>'
                        for k in PROFILE if r.get(k))
        out.append(f'<tr><td class="lbl">{esc(name)}</td>{cells}</tr>')
    out.append("</table>")
    return "".join(out)

def unit_block(u, cat_entry):
    e = cat_entry or {}
    n = num(u["n"])
    stats = list(e.get("stats") or [])
    mount = None
    for _,o in taken(u,"mount"):
        if o["label"] != "On foot":
            mount = next((m for m in (e.get("mounts") or []) if m["name"]==o["label"]), None)
    if mount and mount.get("stats"):
        stats = stats + [{**r, "Name": f"{mount['name']}"} for r in mount["stats"]]
    bk = BOOK.get(u["name"], {})
    title = u.get("title")
    head = f'{esc(title)} <span style="color:#6b6050;font-size:10pt">· {esc(u["name"])}</span>' if title \
           else (f'{n} × {esc(u["name"])}' if n>1 else esc(u["name"]))

    kit_rows=[]
    for _,o in taken(u):
        for k in o.get("kit") or []:
            d = KIT.get(k.get("url",""), {})
            if d and (d.get("range") or d.get("armour")):
                kit_rows.append(d)
    seen=set(); kit_rows=[k for k in kit_rows if not (k["name"] in seen or seen.add(k["name"]))]

    rules = list(e.get("rules") or u.get("rules") or [])
    for _,o in taken(u):
        if o.get("url") and o["url"].startswith("special-rules/"):
            rules.append({"name": o["label"], "page": o.get("page","")})
    seen=set(); rules=[r for r in rules if not (r["name"] in seen or seen.add(r["name"]))]

    p=[f'<div class="unit"><h3><span class="pts">{unit_pts(u)}</span>{head}</h3>']
    meta=[bk.get("troop") or e.get("troop",""), f'Base {bk["base"]}' if bk.get("base") else "",
          f'Unit size {bk["size"]}' if bk.get("size") else "", e.get("page","")]
    p.append(f'<div class="meta">{esc(" · ".join(x for x in meta if x))}</div>')
    p.append(profile_table(stats, u["name"]))
    gear = wargear(u)
    if gear: p.append(f'<div class="field"><span class="l">Wargear</span>{esc(", ".join(gear))}</div>')
    p.append(f'<div class="field"><span class="l">Cost</span>{esc(cost_line(u))}</div>')
    if kit_rows:
        p.append('<table class="kit"><colgroup><col class="w"><col class="r"><col class="s">'
                 '<col class="a"><col class="x"></colgroup>'
                 '<tr><th>Weapon or armour</th><th class="n">Range</th><th class="n">S</th>'
                 '<th class="n">AP</th><th>Rules</th></tr>')
        for k in kit_rows:
            av = f'armour value {k["armour"]}' if k.get("armour") else ""
            p.append(f'<tr><td>{esc(k["name"])} <span class="pg">{esc(k["page"])}</span></td>'
                     f'<td class="n">{esc(k["range"])}</td><td class="n">{esc(k["S"])}</td>'
                     f'<td class="n">{esc(k["ap"])}</td><td>{esc(k["rules"] or av)}</td></tr>')
        p.append("</table>")
    if rules:
        txt = ", ".join(f'{esc(r["name"])} <span class="pg">{esc(r["page"])}</span>' for r in rules)
        p.append(f'<div class="field" style="margin-top:4pt"><span class="l">Rules</span>'
                 f'<span class="rules">{txt}</span></div>')
    lore = u.get("lore") or (u["lores"][0] if len(u.get("lores") or [])==1 else None)
    if lore and (CAMP.get("lores") or {}).get(lore):
        L=CAMP["lores"][lore]
        sp=", ".join(f'{s["index"] if s["index"]!="signature" else "sig"} {s["name"]}' for s in L["spells"])
        p.append(f'<div class="field"><span class="l">Magic</span>{esc(L["name"])}: {esc(sp)}</div>')
    p.append("</div>")
    return "".join(p)

def sheet(gid, g):
    roster = (CAMP.get("rosters") or {}).get(gid) or {"units": []}
    units  = [u for u in roster["units"] if u.get("name")]
    if not units: return None
    fac    = fkey(g.get("faction",""))
    motif, title, longname = FACTION.get(fac, ("❖", fac or "Army", fac))
    colour = g.get("color") or "#6b5a3a"
    muster = num(CAMP.get("muster") or 500)
    total  = sum(unit_pts(u) for u in units)
    pool   = {x["name"]: x for x in (CAT.get(fac) or {"units": []})["units"]}
    general = next((u.get("title") or u["name"] for u in units
                    if any(o["label"]=="General" for _,o in taken(u))), None)

    rows=[]
    for key,label in CATS:
        mine=[u for u in units if (u.get("cat") or "core")==key]
        if not mine: continue
        sub=sum(unit_pts(u) for u in mine)
        rows.append(f'<tr class="cat"><td colspan="4">{label} &nbsp; {sub} · '
                    f'{round(100*sub/muster,1)}%</td></tr>')
        for u in mine:
            nm = f'{esc(u["title"])}: {esc(u["name"])}' if u.get("title") else esc(u["name"])
            rows.append(f'<tr><td>{nm}</td><td class="n">{num(u["n"])}</td>'
                        f'<td>{esc(", ".join(wargear(u)))}</td>'
                        f'<td class="n">{unit_pts(u)}</td></tr>')
    rows.append(f'<tr class="tot"><td>Total</td><td></td><td></td><td class="n">{total}</td></tr>')

    body=[]
    for key,label in CATS:
        mine=[u for u in units if (u.get("cat") or "core")==key]
        if not mine: continue
        body.append(f'<h2>{label}</h2>')
        for u in mine: body.append(unit_block(u, pool.get(u["name"])))

    # only the rules this army actually uses, condensed, with their page
    used={}
    for u in units:
        e=pool.get(u["name"]) or {}
        for r in list(e.get("rules") or u.get("rules") or []): used[r["name"]]=r.get("page","")
        for _,o in taken(u):
            if o.get("url","").startswith("special-rules/"): used[o["label"]]=o.get("page","")
    def gloss_of(name):
        if name in GLOSS: return GLOSS[name]
        base=re.sub(r"\s*\([^)]*\)$","",name)
        for k,v in GLOSS.items():
            if re.sub(r"\s*\([^)]*\)$","",k)==base: return v
        return None
    gl=[]
    for name in sorted(used):
        g2=gloss_of(name)
        if g2: gl.append(f'<p><b>{esc(name)}</b> <span class="pg">{esc(used[name])}</span><br>{esc(g2)}</p>')
        else:  gl.append(f'<p><b>{esc(name)}</b> <span class="pg">{esc(used[name])}</span></p>')

    kit=[]
    for u in units:
        bk=BOOK.get(u["name"],{})
        if bk.get("base"): kit.append(f'{num(u["n"])} × {esc(u["name"])}: {esc(bk["base"])}')

    return f"""<!doctype html><html><head><meta charset="utf-8">
<style>:root {{ --c: {colour} }} {CSS}</style></head><body>
<div class="badge">{total} pts</div>
<div class="motif">{motif}</div>
<h1>{esc(title)}</h1>
<div class="sub">{esc(longname)} · Battle March · {total} / {muster} points
{" · General: " + esc(general) if general else ""} · {esc(g.get("name",""))} · {TODAY}</div>
<h2>Army roster</h2>
<table class="roster"><colgroup><col class="u"><col class="m"><col class="g"><col class="p"></colgroup>
<tr><th>Unit</th><th class="n">Models</th><th>Wargear and upgrades</th><th class="n">Pts</th></tr>
{"".join(rows)}</table>
{"".join(body)}
<h2>Special rules</h2><div class="gloss">{"".join(gl)}</div>
<h2>Bases</h2><div class="rules">{esc(" · ".join(kit))}</div>
<div class="foot">Unit, item and spell data from Old World Builder (old-world-builder.com), CC BY 4.0.
Rule summaries condensed from the Warhammer: The Old World Online Rules Index (tow.whfb.app); the page
reference beside each one is the book that settles it. Base and unit sizes from Forces of Fantasy and
Ravening Hordes. Points are errata 1.5.3. Unit Strength, tray sizes, march distances and save chains are
not shown: this sheet carries nothing it cannot source. Generated {TODAY} for the Old World campaign.</div>
</body></html>"""

if __name__ == "__main__":
    import weasyprint
    out = pathlib.Path(os.environ.get("SHEETS_OUT") or (HERE / "out"))
    out.mkdir(parents=True, exist_ok=True)
    for g in CAMP["generals"]:
        h=sheet(g["id"], g)
        if not h: print(f"  {g['name']:<6} no roster"); continue
        p=out/f"{g['name']}-{fkey(g.get('faction','')).replace(' ','-').replace('&','and')}.pdf"
        weasyprint.HTML(string=h).write_pdf(str(p))
        print(f"  {g['name']:<6} {p.name:<34} {p.stat().st_size//1024} KB")
