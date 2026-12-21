"""The house style: the paper, the ink, the faces and the furniture.

Lifted out of build.py so that anything else set for this campaign is
set in the same hand. The handbook is the thing people read most, so it
is the thing everything else should look like — and a palette copied by
hand into a second script is a palette that will be two palettes by the
spring.

Nothing here knows what document it is setting. The caller says what
goes in the running foot.
"""
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable

# ---- the palette ----------------------------------------------------
PAPER  = colors.HexColor("#f0e9d8")
INK    = colors.HexColor("#2b2721")
FAINT  = colors.HexColor("#6d6454")
RULE   = colors.HexColor("#b9ad92")
GOLD   = colors.HexColor("#8a6a1e")
BLOOD  = colors.HexColor("#7d2b2f")
ZEBRA  = colors.HexColor("#e7dfca")
SEASON = {"Spring": colors.HexColor("#4a6f39"), "Summer": colors.HexColor("#8f6a14"),
          "Autumn": colors.HexColor("#8c4512"), "Winter": colors.HexColor("#3f6e92")}

# ---- the faces ------------------------------------------------------
G = "/usr/share/fonts/truetype/google-fonts/ofl"
for _name, _path in [
    ("Cardo",   f"{G}/cardo/Cardo-Regular.ttf"),
    ("Cardo-B", f"{G}/cardo/Cardo-Bold.ttf"),
    ("Cardo-I", f"{G}/cardo/Cardo-Italic.ttf"),
    ("Body",    f"{G}/crimsontext/CrimsonText-Regular.ttf"),
    ("Body-B",  f"{G}/crimsontext/CrimsonText-SemiBold.ttf"),
    ("Body-I",  f"{G}/crimsontext/CrimsonText-Italic.ttf"),
]:
    pdfmetrics.registerFont(TTFont(_name, _path))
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


def hx(c):
    """#rrggbb for use inside <font color=...> markup."""
    return "#" + c.hexval()[2:]


def rule(w=1.0, col=RULE, space=5):
    return HRFlowable(width="100%", thickness=w, color=col,
                      spaceBefore=space, spaceAfter=space, lineCap="round")


# ---- page furniture -------------------------------------------------
PAGE_W, PAGE_H = A4
MARGIN = 17 * mm


def make_painter(foot, first_bare=True):
    """Lay the paper down and print the running foot.

    `foot` is what stands in the bottom left of every page after the
    first. `first_bare` leaves page one clean, which is what a title
    page wants and a one-page sheet does not.
    """
    def painter(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(PAPER)
        canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        n = canvas.getPageNumber()
        if n > 1 or not first_bare:
            canvas.setFont("Cardo-I", 8.2)
            canvas.setFillColor(FAINT)
            canvas.drawString(MARGIN, 11 * mm, foot)
            canvas.drawRightString(PAGE_W - MARGIN, 11 * mm, str(n))
            canvas.setStrokeColor(RULE)
            canvas.setLineWidth(0.5)
            canvas.line(MARGIN, 14.2 * mm, PAGE_W - MARGIN, 14.2 * mm)
        canvas.restoreState()
    return painter
