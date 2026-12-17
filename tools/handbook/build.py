# -*- coding: utf-8 -*-
"""The players' handbook.

Everything here comes out of rules.json, which extract.py lifts straight
from app.jsx. Nothing is retyped, so the handbook cannot quietly drift
from the campaign it describes: change a table in the app, run the two
scripts, and the PDF says the new thing.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
import json, os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph,
                                Spacer, Table, TableStyle, KeepTogether,
                                PageBreak, HRFlowable, CondPageBreak)
from reportlab.platypus.tableofcontents import TableOfContents

D = json.load(open(os.path.join(HERE, "rules.json"), encoding="utf-8"))

# ---- the look -------------------------------------------------------
# Paper and ink taken off the map itself, so the handbook and the
# screen are plainly the same campaign.
PAPER  = colors.HexColor("#f0e9d8")
INK    = colors.HexColor("#2b2721")
FAINT  = colors.HexColor("#6d6454")
RULE   = colors.HexColor("#b9ad92")
GOLD   = colors.HexColor("#8a6a1e")
BLOOD  = colors.HexColor("#7d2b2f")
SEASON = {"Spring": colors.HexColor("#4a6f39"), "Summer": colors.HexColor("#8f6a14"),
          "Autumn": colors.HexColor("#8c4512"), "Winter": colors.HexColor("#3f6e92")}

G = "/usr/share/fonts/truetype/google-fonts/ofl"
for name, path in [
    ("Cardo",   f"{G}/cardo/Cardo-Regular.ttf"),
    ("Cardo-B", f"{G}/cardo/Cardo-Bold.ttf"),
    ("Cardo-I", f"{G}/cardo/Cardo-Italic.ttf"),
    ("Body",    f"{G}/crimsontext/CrimsonText-Regular.ttf"),
    ("Body-B",  f"{G}/crimsontext/CrimsonText-SemiBold.ttf"),
    ("Body-I",  f"{G}/crimsontext/CrimsonText-Italic.ttf"),
]:
    pdfmetrics.registerFont(TTFont(name, path))
pdfmetrics.registerFontFamily("Body", normal="Body", bold="Body-B", italic="Body-I")
pdfmetrics.registerFontFamily("Cardo", normal="Cardo", bold="Cardo-B", italic="Cardo-I")

def st(name, **kw):
    base = dict(fontName="Body", fontSize=9.6, leading=12.6, textColor=INK, spaceAfter=0)
    base.update(kw)
    return ParagraphStyle(name, **base)

S = {
    "title":   st("title", fontName="Cardo", fontSize=34, leading=38, alignment=TA_CENTER, textColor=INK),
    "sub":     st("sub", fontName="Cardo-I", fontSize=14, leading=19, alignment=TA_CENTER, textColor=FAINT),
    "part":    st("part", fontName="Cardo", fontSize=23, leading=27, textColor=INK, spaceAfter=2),
    "h1":      st("h1", fontName="Cardo", fontSize=16, leading=19, textColor=INK, spaceAfter=3,
                  keepWithNext=1),
    "h2":      st("h2", fontName="Cardo", fontSize=12.4, leading=15, textColor=GOLD, spaceAfter=2,
                  keepWithNext=1),
    "body":    st("body", alignment=TA_JUSTIFY, spaceAfter=5),
    "lead":    st("lead", fontName="Body-I", fontSize=10.2, leading=13.4, textColor=FAINT, spaceAfter=6),
    "note":    st("note", fontSize=8.8, leading=11.4, textColor=FAINT, spaceAfter=4),
    "cell":    st("cell", fontSize=8.7, leading=11.0),
    "cellb":   st("cellb", fontName="Body-B", fontSize=8.7, leading=11.0),
    "roll":    st("roll", fontName="Cardo-B", fontSize=9.2, leading=11.0, alignment=TA_CENTER, textColor=GOLD),
    "toc":     st("toc", fontSize=10.2, leading=15.5),
}

def P(t, s="body"):  return Paragraph(t, S[s])

def hx(c):
    """#rrggbb for use inside <font color=...> markup."""
    return "#" + c.hexval()[2:]

def rule(w=1.0, col=RULE, space=5):
    return HRFlowable(width="100%", thickness=w, color=col,
                      spaceBefore=space, spaceAfter=space, lineCap="round")

# ---- page furniture -------------------------------------------------
PAGE_W, PAGE_H = A4
MARGIN = 17 * mm
def painter(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
    n = canvas.getPageNumber()
    if n > 1:
        canvas.setFont("Cardo-I", 8.2)
        canvas.setFillColor(FAINT)
        canvas.drawString(MARGIN, 11 * mm, "The Campaign for the Old World")
        canvas.drawRightString(PAGE_W - MARGIN, 11 * mm, str(n))
        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN, 14.2 * mm, PAGE_W - MARGIN, 14.2 * mm)
    canvas.restoreState()

class Book(BaseDocTemplate):
    """Two passes: the first lays the book out and reports where every
       heading landed, the second prints the contents with real page
       numbers. multiBuild does the re-running, which matters because a
       flowable cannot simply be built twice by hand."""
    def afterFlowable(self, flowable):
        tag = getattr(flowable, "_toc", None)
        if tag:
            self.notify("TOCEntry", (tag[0], tag[1], self.page))

def mark(flow, level, text):
    flow._toc = (level, text)
    return flow

# ---- table helpers --------------------------------------------------
def roll_table(rows, head=("Roll", "", ""), widths=(13, 44, 118), zebra=True):
    """A d-table: number, name, what it does."""
    data = [[Paragraph(f"<b>{head[0]}</b>", S["cell"]),
             Paragraph(f"<b>{head[1]}</b>", S["cell"]),
             Paragraph(f"<b>{head[2]}</b>", S["cell"])]] if any(head) else []
    for n, name, eff in rows:
        data.append([Paragraph(str(n), S["roll"]),
                     Paragraph(name, S["cellb"]),
                     Paragraph(eff, S["cell"])])
    t = Table(data, colWidths=[w * mm for w in widths], repeatRows=1 if data and any(head) else 0)
    sty = [("VALIGN", (0, 0), (-1, -1), "TOP"),
           ("TOPPADDING", (0, 0), (-1, -1), 2.2),
           ("BOTTOMPADDING", (0, 0), (-1, -1), 2.2),
           ("LEFTPADDING", (0, 0), (-1, -1), 3),
           ("RIGHTPADDING", (0, 0), (-1, -1), 3),
           ("LINEBELOW", (0, 0), (-1, -2), 0.25, RULE),
           ("LINEBELOW", (0, -1), (-1, -1), 0.7, RULE)]
    if any(head):
        sty += [("LINEBELOW", (0, 0), (-1, 0), 0.7, INK),
                ("TEXTCOLOR", (0, 0), (-1, 0), INK)]
    if zebra:
        start = 1 if any(head) else 0
        for i in range(start, len(data)):
            if (i - start) % 2 == 1:
                sty.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#e7dfca")))
    t.setStyle(TableStyle(sty))
    return t

def pair_table(rows, widths=(46, 129), bold_first=True):
    """Name on the left, prose on the right."""
    data = [[Paragraph(a, S["cellb"] if bold_first else S["cell"]),
             Paragraph(b, S["cell"])] for a, b in rows]
    t = Table(data, colWidths=[w * mm for w in widths])
    sty = [("VALIGN", (0, 0), (-1, -1), "TOP"),
           ("TOPPADDING", (0, 0), (-1, -1), 2.4),
           ("BOTTOMPADDING", (0, 0), (-1, -1), 2.4),
           ("LEFTPADDING", (0, 0), (-1, -1), 3),
           ("RIGHTPADDING", (0, 0), (-1, -1), 3),
           ("LINEBELOW", (0, 0), (-1, -2), 0.25, RULE)]
    for i in range(len(data)):
        if i % 2 == 1:
            sty.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#e7dfca")))
    t.setStyle(TableStyle(sty))
    return t

def section(flow, title, lead=None, level=1, newpage=False):
    if newpage:
        flow.append(PageBreak())
    else:
        # enough room that a heading never lands with one row under it
        flow.append(CondPageBreak(52 * mm))
        flow.append(Spacer(1, 7))
    flow.append(mark(Paragraph(title, S["h1"]), level, title))
    flow.append(rule(0.8, INK, 3))
    if lead:
        flow.append(P(lead, "lead"))

story = []

# ---- cover ----------------------------------------------------------
story += [
    Spacer(1, 52 * mm),
    P("The Campaign for<br/>the Old World", "title"),
    Spacer(1, 7 * mm),
    HRFlowable(width="46%", thickness=1, color=RULE, hAlign="CENTER"),
    Spacer(1, 6 * mm),
    P("A Handbook for Generals", "sub"),
    Spacer(1, 2 * mm),
    P("Being the rules of the campaign entire,<br/>with every table a general may be asked to roll on", "sub"),
    Spacer(1, 30 * mm),
    P("hobbywitholi.github.io/oldworld", "sub"),
    PageBreak(),
]

# ---- contents (filled on the second pass) ---------------------------
contents = TableOfContents()
contents.levelStyles = [
    ParagraphStyle("t0", parent=S["toc"], fontName="Cardo", fontSize=11.4, leading=17,
                   spaceBefore=5, textColor=INK),
    ParagraphStyle("t1", parent=S["toc"], fontSize=9.8, leading=14, leftIndent=8),
    ParagraphStyle("t2", parent=S["toc"], fontSize=9.0, leading=13, leftIndent=18,
                   textColor=FAINT),
]
contents.dotsMinLevel = 0
story += [Paragraph("Contents", S["part"]), rule(1, INK, 6), contents, PageBreak()]

# =====================================================================
# PART ONE — the campaign, in words
# =====================================================================
story += [mark(Paragraph("I · The Campaign", S["part"]), 0, "I · The Campaign"), rule(1, INK, 6),
          P("What follows is the campaign as the app plays it. Nothing here is "
            "optional reading: the march, the supply line, the seasons and the Rot "
            "between them decide most games before a model is placed.", "lead")]

# Any section whose tables live further on is held back and printed
# above them instead. A rule and the table it governs belong on the
# same page; splitting them was how the deeds ended up under the orcs.
HELD = ["Faction rules", "Bretonnia · the Tourney", "Chaos · the Path to Glory",
        "Greenskins · Da Biggest an' Da Best", "High Elves · the Roll of Honour",
        "Wood Elves · the favour of Athel Loren",
        "The seasons", "Climate"]
RULE_BY_H = {r["h"]: r for r in D["RULES"]}
missing = [h for h in HELD if h not in RULE_BY_H]
assert not missing, missing

def para(text):
    """One paragraph of the app's own words.

    A paragraph that opens "## " is a sub-heading: the longer sections
    carry their own structure and it has to survive the trip. Every
    paragraph in the pack goes through here, so the marker cannot be
    honoured in one place and printed literally in another."""
    if text.startswith("## "):
        story.append(mark(Paragraph(text[3:], S["h2"]), 2, text[3:]))
    else:
        story.append(P(text))

def prose(h):
    """A whole section of the app's own words, dropped straight in."""
    for p in RULE_BY_H[h]["p"]:
        para(p)

for sec in D["RULES"]:
    if sec["h"] in HELD:
        continue
    section(story, sec["h"])
    prose(sec["h"])

# =====================================================================
# PART TWO — the tables
# =====================================================================
story += [PageBreak(),
          mark(Paragraph("II · The Tables", S["part"]), 0, "II · The Tables"), rule(1, INK, 6),
          P("Every table the campaign rolls on, in the order you are likely to "
            "meet them. Higher is better on all of them but the Rot, which runs "
            "the other way, and the Forced March, which only contains negative "
            "outcomes.", "lead")]

# --- the march -------------------------------------------------------
section(story, "The March · d100",
        "Rolled every time you march, and the result stands for your next battle. "
        "The Season, route and your supply line move the roll before you read it, so "
        "the number you look up is rarely the number on the dice.")
story.append(roll_table([(r["n"], r["title"], r["effect"]) for r in D["D100"]],
                        head=("d100", "Result", "What it does")))

# --- forced march ----------------------------------------------------
section(story, "The Forced March · d20",
        "Rolled on top of the ordinary march when you cover two regions in a round. "
        "Nothing on it is good.", newpage=True)
story.append(roll_table([(r["n"], r["title"], r["effect"]) for r in D["FORCED_MARCH"]],
                        head=("d20", "Result", "What it does")))

# --- the rot ---------------------------------------------------------
section(story, "The Rot · d20")
story.append(P("This table runs the other way to all the others: 1 is a grumble "
               "and 20 loses you the province.", "lead"))
story.append(roll_table([(r["n"], r["title"], r["effect"]) for r in D["STAGNATION"]],
                        head=("d20", "Result", "What it does")))

# --- boons -----------------------------------------------------------
section(story, "Boons · d20",
        "Rolled by the smaller army when musters are uneven: once for every full "
        "250 points fewer it has than the largest army on the field. The same Boon "
        "cannot be applied more than once.")
story.append(roll_table([(r["n"], r["title"], r["effect"]) for r in D["BOONS"]],
                        head=("d20", "Boon", "What it does")))

# --- upgrades --------------------------------------------------------
section(story, "Campaign point upgrades", newpage=True,
        lead="Bought once and kept for the rest of the campaign. What each costs and "
             "what it does; the groups they fall into are described in part one.")
story.append(roll_table(
    [(u["cost"], u["name"], u["note"]) for u in D["UPGRADES"]] +
    # Raising the muster is not an upgrade in the app's list, but it is
    # bought with the same points and belongs in the same table.
    [(D["MUSTER_UP_BASE"], "Increase Muster",
      f'{D["MUSTER_UP_BASE"]} points for {D["MUSTER_UP"]} additional available muster points '
      "for your army. Everyone you meet below your muster rolls on the Boons table.")],
    head=("Cost", "Upgrade", "What it does"), widths=(13, 40, 122)))
story.append(Spacer(1, 7))
story.append(mark(Paragraph("What a round pays, at a glance", S["h2"]), 2, "What a round pays"))
story.append(pair_table([
    ("Ground held", "3 points for your first three regions, then 1 for every further two. "
                    "A large empire is worth having, but it will not pay for itself."),
    ("A battle fought", "2 points, win or lose, for turning up to it."),
    ("A battle won", "3 points on top, for holding the field."),
    ("The line home", "1 point for a supply line of 3 or more, 2 for a line of 6 or more. "
                      "This is the length of the line, so winter does not halve it — the "
                      "halving falls on the bonus to your march roll, not on what the line pays."),
]))

# --- the seasons -----------------------------------------------------
section(story, "The Seasons", newpage=True)
prose("The seasons")
story.append(Spacer(1, 4))
story.append(mark(Paragraph("The four seasons, at a glance", S["h2"]), 2, "The four seasons"))
for name in ("Spring", "Summer", "Autumn", "Winter"):
    s = D["SEASON_RULES"][name]
    months = [m["name"] for m in D["MONTHS"] if m["season"] == name]
    block = [Paragraph(f'<font color="{hx(SEASON[name])}">{name}</font>'
                       f'  <font size="9" color="{hx(FAINT)}">'
                       f'{" · ".join(months)}</font>', S["h2"]),
             P(s["blurb"], "lead"),
             pair_table([("On the road", s["road"])] +
                        [("In battle" if i == 0 else "", b) for i, b in enumerate(s["battle"])] +
                        ([("Besides", "Mountain passes are shut to anything that is not already "
                                      "in the mountains. Supply lines are halved, and quartered in "
                                      "the far north. An army that holds in a region its own general "
                                      "owns takes no Rot — wintering is what armies are for — but "
                                      "one sitting on anyone else's ground rots as it would in any "
                                      "other season.")] if name == "Winter" else [])),
             Spacer(1, 8)]
    story.append(KeepTogether(block))

# --- climate ---------------------------------------------------------
def seat_of(tid):
    for pl in D["SETTLEMENTS"].get(tid, []):
        if pl.get("seat"):
            return pl["name"]
    return tid.replace("t-", "").replace("-", " ").title()

section(story, "The Climate")
prose("Climate")

# Battles' own prose now opens part one; part two keeps only its tables.
section(story, "Why You Are Fighting",
        "The reason two armies have met decides the victory conditions. The app "
        "picks it from what actually happened on the map.", newpage=True)
story.append(pair_table([(m["name"], m["table"]) for m in D["MOTIVES"].values()]))

section(story, "Deployments",
        "Chosen by the ground you are fighting over, or by the number of armies on it. "
        "Page numbers are the Generals Companion; the last three have none, because every "
        "map in the book is drawn for two armies and these are the campaign's own.")
def dep_head(d):
    """The book's page, or a note that there is no book to send them to."""
    tag = (f'p{d["page"]}' if d.get("page") else "this campaign")
    return f'{d["name"]}<br/><font size="7.6" color="#6d6454">{tag}</font>'
story.append(pair_table([(dep_head(d), d["note"]) for d in D["DEPLOYMENTS"].values()]))

section(story, "In Play",
        "One of these is loose on the field in every battle, chosen by the ground.", newpage=True)
for key, h in D["HAPPENINGS"].items():
    block = [Paragraph(f'{h["name"]}  <font size="9" color="{hx(FAINT)}">'
                       f'Generals Companion p{h["page"]}</font>', S["h2"]),
             P(h["when"], "lead"),
             roll_table([(i + 1, a, b) for i, (a, b) in enumerate(h["rolls"])],
                        head=("", "", ""), widths=(10, 42, 123)),
             Spacer(1, 8)]
    story.append(KeepTogether(block))

# --- the ground ------------------------------------------------------
section(story, "The Ground", "What the table should look like, by the province you are fighting in.")
story.append(pair_table([(b["name"], b["setup"]) for b in D["BIOMES"].values()]))

# =====================================================================
# PART THREE — the factions
# =====================================================================
story += [PageBreak(),
          mark(Paragraph("III · The Factions", S["part"]), 0, "III · The Factions"), rule(1, INK, 6),
          P("Each army keeps its own account of the campaign beside the map. These "
            "are earned at the table and cost no campaign points.", "lead")]
prose("Faction rules")

section(story, "Bretonnia · the Tourney")
prose("Bretonnia · the Tourney")
story.append(Spacer(1, 3))
story.append(mark(Paragraph("Virtues · d8", S["h2"]), 2, "Virtues"))
story.append(roll_table([(v["n"], v["name"], v["note"]) for v in D["VIRTUES"]], head=("", "", "")))
story.append(Spacer(1, 7))
story.append(mark(Paragraph("Ploys", S["h2"]), 2, "Ploys"))
story.append(P("Chosen, not rolled. Both lances are levelled at once: you pick one in "
               "secret, your rival picks his, and the two are turned over together.", "lead"))
story.append(roll_table([("", p["name"], p["note"]) for p in D["PLOYS"]], head=("", "", "")))
story.append(Spacer(1, 7))
story.append(mark(Paragraph("Honours · d6", S["h2"]), 2, "Honours"))
story.append(P("Won by the knight who rode best when the day is won.", "lead"))
story.append(roll_table([(h["n"], h["name"], h["effect"]) for h in D["HONOURS"]], head=("", "", "")))
story.append(Spacer(1, 7))
story.append(mark(Paragraph("Disgraces · d6", S["h2"]), 2, "Disgraces"))
story.append(P("Borne by the knight who rode worst when the day is lost.", "lead"))
story.append(roll_table([(h["n"], h["name"], h["effect"]) for h in D["DISGRACES"]], head=("", "", "")))

section(story, "High Elves · the Roll of Honour", newpage=True)
prose("High Elves · the Roll of Honour")
story.append(Spacer(1, 3))
story.append(mark(Paragraph("The Deeds", S["h2"]), 2, "The Deeds"))
story.append(P("Named before the battle, in front of everybody. Each may be "
               "chosen only once.", "lead"))
story.append(pair_table([(d["name"], f'<i>“{d["says"]}”</i><br/>{d["needs"]} '
                                     f'<b>{d["gain"]}</b>') for d in D["DEEDS"]]))
story.append(Spacer(1, 7))
story.append(mark(Paragraph("Marks of Shame · d6", S["h2"]), 2, "Marks of Shame"))
story.append(P("Taken by the general when a deed is promised and not done. "
               "Three is the most anyone may carry.", "lead"))
story.append(roll_table([(b["n"], b["name"], b["effect"]) for b in D["BROKEN_WORDS"]],
                        head=("", "", "")))

section(story, "Greenskins · Da Biggest an' Da Best")
prose("Greenskins · Da Biggest an' Da Best")
story.append(Spacer(1, 3))
story.append(mark(Paragraph("How the Warboss grows", S["h2"]), 2, "How the Warboss grows"))
story.append(pair_table([(f'{t["at"]}+ · {t["name"]}', t["gain"] or "Where every boss starts.")
                         for t in D["WAAAGH_TIERS"]], widths=(50, 125)))

section(story, "Wood Elves · the Favour of Athel Loren", newpage=True)
prose("Wood Elves · the favour of Athel Loren")
story.append(Spacer(1, 3))
story.append(pair_table([(f'{"+" if s["n"] > 0 else ""}{s["n"]} · {s["name"]}', s["table"])
                         for s in D["FAVOUR_STEPS"]], widths=(42, 133)))

section(story, "Chaos · the Path to Glory")
prose("Chaos · the Path to Glory")
story.append(Spacer(1, 3))
story.append(pair_table([(f'{p["name"]}<br/><font size="7.6" color="#6d6454">{p["path"]}</font>',
                          f'<b>Offered:</b> {p["offered"]}<br/><b>Refused:</b> {p["refused"]}')
                         for p in D["PATRONS"].values()]))
# One table, four rows a result. The rule is printed once per result
# because it is the same under every god; only the name and the line
# beneath it belong to the patron. Five near-identical pages asked a
# player to find his own among them, which is four pages of nothing.
GODS = [("khorne", "Khorne"), ("slaanesh", "Slaanesh"),
        ("nurgle", "Nurgle"), ("tzeentch", "Tzeentch")]
section(story, "The Gifts · d20",
        "Offered when a champion kills his man in a challenge, and kept for the rest "
        "of the campaign. No champion bears the same gift twice, so a repeat is rolled "
        "again. The rule is the same under every god; read the line for your own patron.",
        level=2, newpage=True)
rows, sty = [], [("VALIGN", (0, 0), (-1, -1), "TOP"),
                 ("TOPPADDING", (0, 0), (-1, -1), 1.8), ("BOTTOMPADDING", (0, 0), (-1, -1), 1.8),
                 ("LEFTPADDING", (0, 0), (-1, -1), 3), ("RIGHTPADDING", (0, 0), (-1, -1), 3)]
rows.append([Paragraph("<b>d20</b>", S["cell"]), Paragraph("<b>Patron</b>", S["cell"]),
             Paragraph("<b>Gift</b>", S["cell"]), Paragraph("<b>What is said of it</b>", S["cell"])])
sty += [("LINEBELOW", (0, 0), (-1, 0), 0.7, INK), ("TEXTCOLOR", (0, 0), (-1, 0), INK)]
for g in D["GIFTS"]:
    top = len(rows)
    rows.append([Paragraph(f'<b>{g["n"]}</b>', S["roll"]),
                 Paragraph(f'<b>{g["rule"]}</b>', S["cell"]), "", ""])
    sty += [("SPAN", (1, top), (3, top)),
            ("LINEABOVE", (0, top), (-1, top), 0.7, RULE),
            ("BACKGROUND", (0, top), (-1, top), colors.HexColor("#e7dfca"))]
    for key, god in GODS:
        rows.append([Paragraph("", S["cell"]), Paragraph(god, S["cellb"]),
                     Paragraph(g[key]["name"], S["cellb"]), Paragraph(g[key]["says"], S["cell"])])
t = Table(rows, colWidths=[10 * mm, 24 * mm, 44 * mm, 97 * mm], repeatRows=1)
t.setStyle(TableStyle(sty))
story.append(t)
story.append(Spacer(1, 5))
story.append(P("A champion who serves no one god in particular takes the plain wording, "
               "which the app shows him in place of a patron's.", "lead"))

# =====================================================================
# APPENDIX — the map
# =====================================================================
story += [PageBreak(),
          mark(Paragraph("Appendix · The Provinces", S["part"]), 0, "Appendix · The Provinces"),
          rule(1, INK, 6),
          P("Twenty-seven provinces, their seats, and the climate each sits in.", "lead")]
CL = {"north": "far north", "temperate": "temperate", "south": "south"}
rows = []
for tid in sorted(D["SETTLEMENTS"], key=seat_of):
    places = D["SETTLEMENTS"][tid]
    lesser = ", ".join(f'{p["name"]} <font size="7.4" color="#6d6454">{p["kind"]}</font>'
                       for p in places if not p.get("seat"))
    rows.append([Paragraph(seat_of(tid), S["cellb"]),
                 Paragraph(CL.get(D["CLIMATE"].get(tid, "temperate"), ""), S["cell"]),
                 Paragraph(lesser or "—", S["cell"])])
head = [Paragraph("<b>Seat</b>", S["cell"]), Paragraph("<b>Climate</b>", S["cell"]),
        Paragraph("<b>Other places</b>", S["cell"])]
t = Table([head] + rows, colWidths=[52 * mm, 26 * mm, 97 * mm], repeatRows=1)
sty = [("VALIGN", (0, 0), (-1, -1), "TOP"), ("TOPPADDING", (0, 0), (-1, -1), 2.4),
       ("BOTTOMPADDING", (0, 0), (-1, -1), 2.4), ("LEFTPADDING", (0, 0), (-1, -1), 3),
       ("LINEBELOW", (0, 0), (-1, 0), 0.7, INK), ("LINEBELOW", (0, 1), (-1, -2), 0.25, RULE)]
for i in range(1, len(rows) + 1):
    if i % 2 == 0:
        sty.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#e7dfca")))
t.setStyle(TableStyle(sty))
story.append(t)

# ---- build, twice, so the contents can carry real page numbers ------
OUT = os.path.join(HERE, "The Campaign for the Old World - Handbook.pdf")

doc = Book(OUT, pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN,
           topMargin=16 * mm, bottomMargin=19 * mm,
           title="The Campaign for the Old World \u2014 A Handbook for Generals",
           author="Hobby With Oli", subject="Campaign rules and tables")
frame = Frame(MARGIN, 19 * mm, PAGE_W - 2 * MARGIN, PAGE_H - 35 * mm, id="main",
              leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
doc.addPageTemplates([PageTemplate(id="p", frames=[frame], onPage=painter)])


def knit(flow, width, usable):
    """Keep a section on one page where one page can hold it.

    The story is a flat list, so group it at its headings and measure
    each group against the frame. A group that fits is wrapped in a
    KeepTogether, which moves it whole to the next page rather than
    leaving three rows behind; a group too tall for any page — the
    hundred-row march table — is left alone, because wrapping that only
    buys a blank page before it splits anyway.

    Page breaks are structure, not content, so they stay outside the
    groups they separate.
    """
    out, group = [], []

    def flush():
        if not group:
            return
        try:
            tall = sum(f.wrap(width, 10_000)[1] for f in group)
        except Exception:
            tall = 0                      # not measurable: leave it be
        keep = 0 < tall <= usable
        if os.environ.get("KNIT_DEBUG"):
            head = next((getattr(f, "_toc", None) for f in group if getattr(f, "_toc", None)), None)
            print(f"   {'keep' if keep else 'let '}  {tall:>6.0f}pt  {len(group):>2} flowables  "
                  f"{(head[1] if head else '(no heading)')[:40]}")
        out.append(KeepTogether(group[:]) if keep else group[:])
        group.clear()

    for f in flow:
        # The contents cannot be measured before the build — it has no
        # canvas yet — and page breaks are structure, not content.
        if isinstance(f, (PageBreak, CondPageBreak, TableOfContents)):
            flush(); out.append(f); continue
        if getattr(f, "_toc", None) is not None:
            flush()
        group.append(f)
    flush()
    # unwrap the plain lists back into the stream
    final = []
    for item in out:
        final.extend(item) if isinstance(item, list) else final.append(item)
    return final


# KNIT_OFF builds the ragged version, so spill.py can be shown to tell
# the two apart rather than passing on anything put in front of it.
if not os.environ.get("KNIT_OFF"):
    story = knit(story, PAGE_W - 2 * MARGIN, PAGE_H - 35 * mm)
doc.multiBuild(story)
print("built", OUT, os.path.getsize(OUT) // 1024, "KB")
