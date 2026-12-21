"""The players' cheatsheet, set in the handbook's hand.

The Handbook is the rules entire. This is the other thing a general
needs: which part of the screen to press, in what order, and what the
map is telling him. The two are meant to be read together, so they are
set from one palette and one pair of faces — see handbook/house.py.

The pictures are screengrabs of the live build, taken from a throwaway
campaign so that nothing in them is anybody's real game.

    python3 -I tools/cheatsheet/build.py
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
# Isolated runs drop the script's own directory from the path, and the
# house style is a sibling of the handbook, not of this.
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "handbook"))

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (BaseDocTemplate, Frame, Image, KeepTogether,
                                PageTemplate, Paragraph, Spacer, Table, TableStyle)

from house import (INK, FAINT, RULE, GOLD, ZEBRA, S, st, hx, rule,
                   PAGE_W, PAGE_H, MARGIN, make_painter)

OUT = os.path.join(HERE, "The Campaign for the Old World - Using the Map.pdf")
ART = os.path.join(HERE, "art")
COL = PAGE_W - 2 * MARGIN

# A sheet carried to a table is read in snatches, so it is set a little
# larger than the handbook and never justified: a ragged edge is easier
# to find your place in again.
K = {
    "title":  st("ctitle", fontName="Cardo", fontSize=27, leading=31, alignment=TA_CENTER),
    "sub":    st("csub", fontName="Cardo-I", fontSize=11.6, leading=15.5,
                 alignment=TA_CENTER, textColor=FAINT),
    "h1":     st("ch1", fontName="Cardo", fontSize=16, leading=19, spaceAfter=4,
                 spaceBefore=2, keepWithNext=1),
    "body":   st("cbody", fontSize=10.0, leading=13.4, spaceAfter=5),
    "step":   st("cstep", fontSize=10.0, leading=13.4, spaceAfter=3,
                 leftIndent=13, firstLineIndent=-13),
    "bullet": st("cbullet", fontSize=10.0, leading=13.4, spaceAfter=4,
                 leftIndent=11, firstLineIndent=-11),
    "caption": st("ccap", fontName="Body-I", fontSize=8.5, leading=11.2,
                  alignment=TA_CENTER, textColor=FAINT, spaceAfter=2),
    "cell":   st("ccell", fontSize=9.0, leading=11.6),
    "cellb":  st("ccellb", fontName="Body-B", fontSize=9.0, leading=11.6),
}


def P(t, s="body"):
    return Paragraph(t, K[s])


def gold(t):
    return f'<font color="{hx(GOLD)}">{t}</font>'


def plate(name, width_mm, caption):
    """A screengrab with its caption, kept on one page with it."""
    from PIL import Image as PILImage
    path = os.path.join(ART, name)
    w, h = PILImage.open(path).size
    width = width_mm * mm
    img = Image(path, width=width, height=width * h / w)
    img.hAlign = "CENTER"
    return KeepTogether([Spacer(1, 2 * mm), img, Spacer(1, 1.6 * mm),
                         P(caption, "caption"), Spacer(1, 2.5 * mm)])


def key_table(rows):
    """The map key: what you see, and what it means."""
    data = [[Paragraph("What you see", K["cellb"]), Paragraph("What it means", K["cellb"])]]
    for a, b in rows:
        data.append([Paragraph(a, K["cell"]), Paragraph(b, K["cell"])])
    t = Table(data, colWidths=[COL * 0.34, COL * 0.66], hAlign="LEFT")
    sty = [("VALIGN", (0, 0), (-1, -1), "TOP"),
           ("TOPPADDING", (0, 0), (-1, -1), 3.2),
           ("BOTTOMPADDING", (0, 0), (-1, -1), 3.2),
           ("LEFTPADDING", (0, 0), (-1, -1), 5),
           ("RIGHTPADDING", (0, 0), (-1, -1), 5),
           ("LINEBELOW", (0, 0), (-1, 0), 0.7, INK),
           ("LINEBELOW", (0, 1), (-1, -2), 0.25, RULE)]
    for i in range(1, len(data)):
        if i % 2 == 0:
            sty.append(("BACKGROUND", (0, i), (-1, i), ZEBRA))
    t.setStyle(TableStyle(sty))
    return t


story = []

# ---- the head -------------------------------------------------------
story += [
    Spacer(1, 3 * mm),
    Paragraph("Using the Map", K["title"]),
    rule(0.8, INK, 5),
    Paragraph("A cheatsheet for generals", K["sub"]),
    Paragraph("Which part of the screen to press, and what the map is telling you.<br/>"
              "The rules themselves are in the Handbook, and in the app under the "
              f"{gold('i')} button.", K["sub"]),
    Spacer(1, 6 * mm),
]

# ---- getting in -----------------------------------------------------
story += [
    Paragraph("Getting in", K["h1"]),
    P("Open the link and tap your name. The device remembers you from then on, so you "
      "only do this once."),
    P("If you tap the wrong name, tell Oli and he can release it. He can also give an "
      "order on your behalf if you cannot get to a screen, and the panel says so when "
      "he does."),
    P("The map works on a phone, and that is what it is built for. Everyone uses their own."),
    Spacer(1, 3 * mm),
]

# ---- giving your order ----------------------------------------------
story += [
    Paragraph("Giving your order", K["h1"]),
    P(f"<b>Nothing is sent until you press {gold('Confirm Order')}.</b> That is the one "
      "people miss."),
    P("<b>1.</b>&nbsp; Wait for your turn. The panel says whose it is.", "step"),
    P("<b>2.</b>&nbsp; Tap your army shield, or the province it stands in.", "step"),
    P("<b>3.</b>&nbsp; Pick one of three orders: <b>Hold</b> (or <b>Claim</b>, in "
      "ground that is not yours), <b>March</b>, or <b>Forced March</b>.", "step"),
    P("<b>4.</b>&nbsp; <b>March</b> lists every road out — pick one. <b>Forced March</b> "
      "asks twice: first where the army goes, then where it goes on from there. You "
      "choose the way through yourself, and it cannot turn back the way it came.", "step"),
    P("<b>5.</b>&nbsp; The dialog prices the march before you commit — the going, the "
      "modifiers and what moved them.", "step"),
    P("<b>6.</b>&nbsp; Press <b>Set the order</b>. The dialog closes and a dashed line "
      "shows where your army is headed.", "step"),
    P(f"<b>7.</b>&nbsp; Press <b>{gold('Confirm Order')}</b>, at the top of the round "
   "panel, to send it.", "step"),
    Spacer(1, 1.5 * mm),
    plate("order-pair.png", 150,
          "Oli’s army at Lyonesse. Left: March lists every road out, each naming the going "
          "and what it costs. Right: the same army forcing the march — having chosen "
          "Bilbali & Novareno as the way through, it is asked where the round ends, and "
          "Lyonesse, where it set out, is not on the list."),
    P("Until you press it, the order is on your screen and nowhere else. Nobody can see "
      "it, nothing is written down, and <b>take it back</b> beside the button clears it so "
      "you can choose again. Choosing a different destination simply replaces it."),
    P("Once confirmed, the order is sealed until the Grand Duke reveals the round."),
    plate("confirm-order.png", 104,
          "The top of the round panel, once an order is set. Nothing has been sent until "
          "the pale button is pressed. Fold the panel away and the pair moves to the top "
          "right corner of the screen, so it is never out of reach."),
]

# ---- reading the map ------------------------------------------------
story += [
    Paragraph("Reading the map", K["h1"]),
    P("Roads stay hidden until you pick up an army, so the map stays legible. Pick yours "
      "up and only its own roads appear."),
    plate("board.jpg", 150,
          "A province is washed in the colour of whoever holds it. The lettered shield is an "
          "army, the disc beside it the roll its last march made, and the small keep a capital."),
    key_table([
        ("Green dashed outline", "One road away. March there this round."),
        ("Amber short-dashed outline", "Where a forced march can go next. Tappable."),
        ("Pale solid line", "Road. No modifier to the going."),
        ("Blue dashed line with a disc",
         "Sea crossing. &#8722;15 in autumn, &#8722;20 in winter, otherwise &#8722;5."),
        ("Violet dotted line with a peak",
         "Mountain pass. &#8722;10, or &#8722;25 in winter — &#8722;35 if either end is in the far north."),
        ("A line crossed out", "A pass winter has shut. Nothing comes over it."),
        ("Solid line in a general’s colour", "A road somebody has built."),
        ("A keep flying colours", "That general’s capital. It never moves."),
    ]),
    Spacer(1, 3 * mm),
    P("Tap a road to see where it runs and who holds each end. Hovering a province names "
      "it and says who holds it. Drag the map to move it; zoom with the control at the "
      "top left."),
    Spacer(1, 2 * mm),
]

# ---- at the table ---------------------------------------------------
story += [
    Paragraph("At the table", K["h1"]),
    P("Open the battle and press <b>Open at the table</b>. Three sections: <b>Scenario</b> "
      "to set up, <b>The game</b> to score, and the army viewer to look at either list."),
    P("Both of you score from your own phones, at the same time, and <b>each of you only "
      "ever scores your own points</b>. Your sheet lists your opponent’s army, not yours."),
    plate("scoring.png", 162,
          "Nick’s phone during a battle against Oli. Every button on it claims points for "
          "Nick: the ground he holds this round, and each of Oli’s units as it goes down. "
          "The star marks Oli’s General, the flag a unit carrying colours."),
    P("<b>•</b>&nbsp; <b>Killing a unit</b> — tap it. That claims everything it was worth in "
      "one tap, general and standards included. It goes struck through.", "bullet"),
    P("<b>•</b>&nbsp; <b>Made a mistake</b> — tap it again to put it back up. You can only "
      "take back your own claims; one your opponent made shows struck through and will not "
      "budge.", "bullet"),
    P("<b>•</b>&nbsp; <b>Holding ground</b> — a button for each trove, or for the landmark. "
      "Scored round by round, and it resets each round, so press it again on the next one "
      "if you still hold it.", "bullet"),
    P("<b>•</b>&nbsp; <b>End of the battle</b> — the last round offers <b>Dead or Fled</b>: "
      "every enemy unit still on the table that is fleeing, or down to a quarter or less, is "
      "worth half its points rounding up.", "bullet"),
    P("Nothing is tallied at the end, because the record is already made. Press who held "
      "the field and the battle is filed as it was played."),
    Spacer(1, 2 * mm),
]

# ---- what catches people out ----------------------------------------
catches = [
    ("An order you have set is not an order you have sent.",
     "<b>Confirm Order</b>, at the top of the round panel — or in the top right corner "
     "of the screen if you have folded the panel away."),
    ("You are not limited to one province.",
     "<b>Forced March</b> covers two in a round. It asks for the first province, then the "
     "second from there, so the road the army takes is the one you picked."),
    ("A forced march can be caught on the road.",
     "If anyone takes a road your march was going to use, either way round, you meet them "
     "on it and fight there — and your army stops at the end of whichever leg it had "
     "reached."),
    ("The panel covers the right of the map.",
     "Anything under it cannot be tapped. Fold it with the small arrow in its header and "
     "the map underneath comes back."),
    ("Holding still has a cost.",
     "The first round is free; from the second round in the same place the Rot sets in, and "
     "the worst results lose you the province outright."),
    ("A claim can fail.",
     "March into the same province as somebody else in the same round and the claim does "
     "not stand — a battle decides it."),
    ("Name your characters.",
     "The Called field in the list builder is what the sheets and the kill buttons use, so "
     "a man you have named is that man all campaign."),
    ("The i button has the rules.",
     "The Rot, supply lines, seasons, campaign points, your faction rule, why you are "
     "fighting — all of it, and it is the copy everybody is looking at."),
]
story += [Paragraph("What catches people out", K["h1"])]
story += [P(f"<b>•</b>&nbsp; {gold('<b>' + a + '</b>')} {b}", "bullet") for a, b in catches]

# ---- set it ---------------------------------------------------------
doc = BaseDocTemplate(
    OUT, pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN,
    topMargin=16 * mm, bottomMargin=19 * mm,
    title="The Campaign for the Old World — Using the Map",
    author="Hobby With Oli", subject="A cheatsheet for the campaign map")
frame = Frame(MARGIN, 19 * mm, COL, PAGE_H - 35 * mm, id="main",
              leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
# The foot runs on page one too: this is a sheet, not a book with a cover.
doc.addPageTemplates([PageTemplate(id="p", frames=[frame],
                                   onPage=make_painter("Using the Map", first_bare=False))])
doc.build(story)
print(f"built {OUT} {os.path.getsize(OUT) // 1024} KB")
