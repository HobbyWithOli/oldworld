# Map ornaments

Two sets of engravings. The furniture that sits in the open water —
a compass rose, a fleet, a sea serpent, a ship beset by ice — and the
border the chart carries, one per season.

All of it comes from **Openclipart**, which releases everything into
the **public domain (CC0)**. Nothing here is under copyright and
nothing needs attributing, but the sources are recorded so they can be
found again or replaced.

## In the water

| File | Season | Source |
|---|---|---|
| compass.png   | all     | openclipart.org/detail/142441/compass-rose-bw |
| ships.png     | spring  | openclipart.org/detail/340696/bataux- |
| serpent.png   | autumn  | openclipart.org/detail/315881/sea-serpent (after Olaus Magnus) |
| icebound.png  | winter  | openclipart.org/detail/189901/old-ship-at-the-south-pole |
| cartouche.png | herald  | openclipart.org/detail/293159/vintage-cartouche |

Summer has none: its sun moved into the border, and two suns on one
chart is one sun too many. sun.png is still here because the border
is built from it.

| File | Source |
|---|---|
| sun.png | openclipart.org/detail/180064/sun-with-a-face-by-rones |

## The borders

The Imperial calendar is a farming calendar — Pflugzeit is
plough-time, Erntezeit is harvest, Brauzeit is brewing — so the
border keeps the same year the rounds do.

| File | Season | Built from | Source |
|---|---|---|---|
| frame-spring.png | Spring | rose sprays at the four corners | openclipart.org/detail/253619/rose-frame-beyond |
| frame-summer.png | Summer | the sun at the top left, and a rule | openclipart.org/detail/180064/sun-with-a-face-by-rones |
| frame-autumn.png | Autumn | wheat and roses, run round the edge | openclipart.org/detail/224980/decorative-divider-24 |
| frame-winter.png | Winter | a bare trellis, tight to the edge | openclipart.org/detail/232029/holly-frame |

Each border is composed once, at the board's own proportions
(677 x 765, rendered at twice that), because the nine-slicing, tiling
and mirroring that turn a printer's ornament into a border are not
things SVG will do at runtime:

- **spring** nine-sliced, so the corner sprays keep their shape;
- **summer** one corner piece and a drawn rule, the rule given a floor
  of five plate pixels because thinner than that disappears into the
  anti-aliasing at the size the map is actually drawn;
- **autumn** a horizontal strip tiled along the top and bottom and
  turned a quarter for the sides, every other repeat flipped so the
  joins read as pattern rather than stutter;
- **winter** nine-sliced with the top turned upside down for the
  bottom, because the source is an arch — worked at the top, a plain
  bar at the foot.

Everything is reduced to white ink on transparency, so the app paints
the season's colour through it as a mask and one file serves whatever
colour the season turns out to be.

The scripts are in /home/claude/frames2 (makeframes.py composes the
borders, mock.py holds the slicing and tiling) and /home/claude/artwork
(prep.py, cut.py for the water pieces, anchors.py for finding where
the sea is roomy enough to put something).
