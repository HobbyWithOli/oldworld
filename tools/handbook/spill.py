"""Sections that run over a page break when one page could hold them.

Measured by where a section's ink actually falls, not by the distance
between headings: once a section is pushed to a fresh page it leaves
white space behind it, and a heading-to-heading measure charges that
space to the section before, which makes a fixed layout look worse
than the broken one.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
import sys, pdfplumber
MARGIN = 14 * 72 / 25.4
PDF = os.path.join(HERE, "The Campaign for the Old World - Handbook.pdf")

sections, cur = [], None
with pdfplumber.open(PDF) as pdf:
    H = pdf.pages[0].height
    USABLE = H - 2 * MARGIN - 18
    for i, pg in enumerate(pdf.pages, 1):
        if i <= 3:
            continue                                   # title and contents
        rows = {}
        for ch in pg.chars:
            rows.setdefault(round(ch["top"]), []).append(ch)
        for top in sorted(rows):
            chs = rows[top]
            txt = "".join(c["text"] for c in chs).strip()
            if not txt or txt.startswith("The Campaign for the Old World"):
                continue
            size = max(c["size"] for c in chs)
            bottom = max(c["bottom"] for c in chs)
            if size >= 11.5 and len(txt) > 2:          # a heading starts a section
                cur = {"name": txt, "pages": {}, "size": size}
                sections.append(cur)
            if cur is None:
                continue
            seen = cur["pages"].setdefault(i, [top, bottom])
            seen[0] = min(seen[0], top)
            seen[1] = max(seen[1], bottom)

bad = []
for s in sections:
    if len(s["pages"]) < 2:
        continue
    ink = sum(b - t for t, b in s["pages"].values())
    if ink <= USABLE:
        bad.append((s["name"], sorted(s["pages"]), round(ink)))
for name, pages, ink in bad:
    print(f"  spills  {name[:42]:42s} p{pages[0]}→p{pages[-1]}  {ink}pt of {round(USABLE)}")
print(f"\n{len(bad)} sections split that one page could have held")
sys.exit(1 if bad else 0)
