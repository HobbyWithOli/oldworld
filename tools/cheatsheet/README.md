# The cheatsheet

`The Campaign for the Old World - Using the Map.pdf` is the sheet that
goes beside the Handbook. The Handbook is the rules entire; this is the
other thing a general needs — which part of the screen to press, in
what order, and what the map is telling him.

```sh
python3 -I tools/cheatsheet/build.py
```

Set from `tools/handbook/house.py`, which holds the paper, the ink and
the faces. Both documents read as one set because they are set from one
palette; a palette copied by hand into a second script is a palette
that will be two palettes by the spring.

Unlike the Handbook, this one is **written, not generated**. Nothing in
it restates a rule — rules belong in the Handbook, which is lifted
straight out of `app.jsx` and cannot drift — but the taps it describes
are read off the live interface by hand. So when a button is renamed or
a panel moves, this is the file that has to be told.

`art/` holds screengrabs of the live build, taken from a throwaway
campaign so nothing in them is anybody's real game. Retake them when
the screens they show change:

| | |
|---|---|
| `order-panel.png` | An army picked up, showing March to and Force the march. |
| `confirm-order.png` | The right-hand end of the top bar with an order waiting. |
| `board.jpg` | Provinces in their holders' colours, shields, capitals. |
| `scoring.png` | A battle being scored, taken as a player and not as the host — the host's screen carries a control nobody else has. |

The same words are kept as a live doc, so the group can comment on them
and Oli can fix a line without a rebuild. The PDF is the copy to print.
