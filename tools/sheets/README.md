# Army sheets

One PDF per general, in the shape of the sheet Alex brought to the
campaign: the roster with category subtotals, a block per unit with
its profile, wargear, cost and weapon table, a glossary of the rules
that army actually uses, and the bases.

`sheet.py` reads the live campaign, the Old World Builder catalogue,
the rules index pages cached under /tmp/rules, and the base and unit
sizes lifted from the books. `gloss.py` is the glossary: each entry
condensed from the rules index in our own words, with the book and
page beside it so the book settles anything the summary does not.

Nothing is derived. Unit Strength, tray sizes, march distances and
save chains are not shown, because they cannot be sourced from the
data we hold - they would have to be worked out, and a sheet that
quietly computes one of them wrongly is worse than one that leaves it
to the player.
