# Map ornaments

Six engravings, used as the furniture an old chart carries: a compass
rose, a fleet under sail, a sun with a face, a sea serpent, a ship
beset by ice for the frozen north, and a cartouche for the panel that
announces a change of season.

All six come from **Openclipart**, which releases everything into the
**public domain (CC0)**. Nothing here is under copyright and nothing
needs attributing, but the sources are recorded so they can be found
again or replaced.

| File | Season | Source |
|---|---|---|
| compass.png   | all     | openclipart.org/detail/142441/compass-rose-bw |
| ships.png     | spring  | openclipart.org/detail/340696/bataux- |
| sun.png       | summer  | openclipart.org/detail/180064/sun-with-a-face-by-rones |
| serpent.png   | autumn  | openclipart.org/detail/315881/sea-serpent (after Olaus Magnus) |
| icebound.png  | winter  | openclipart.org/detail/189901/old-ship-at-the-south-pole |
| cartouche.png | herald  | openclipart.org/detail/293159/vintage-cartouche |

Each was downloaded as SVG, flattened, cropped to the figure, reduced
to white ink on transparency and saved as a palettised PNG. White
rather than black so the map can tint them: they are used as SVG
luminance masks with the season's colour painted through.

The three plates that sit in open water (icebound, serpent, ships)
also had their outer band feathered, so a rectangle of hatching
dissolves into the sea instead of ending on a straight edge.

The scripts that did it are in /home/claude/artwork (prep.py, cut.py,
anchors.py) — anchors.py is the one that finds where the sea is roomy
enough to put something.
