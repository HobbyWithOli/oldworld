# Army sheets

One PDF per general, in the shape of the sheet Alex brought to the
campaign: the roster with category subtotals and percentages, a block
per unit with its profile, wargear, cost and weapon table, a glossary
of the rules that army actually uses, and the bases.

```sh
tools/sheets/sheets.sh                     # the live campaign
CAMPAIGN=yeartest tools/sheets/sheets.sh   # any other code
tools/sheets/sheets.sh some-campaign.json  # a file, for a dry run
```

PDFs land in `out/`, which is not committed — they are regenerated
from the campaign rather than stored, because a sheet goes stale the
moment somebody edits their list. Needs python3 with weasyprint.

## Where everything comes from

`sheet.py` reads the campaign straight out of the database, and takes
the unit data from the campaign's own catalogue: name, cost, minimum
size, options, rules, profile, troop type and page are all already in
there. Two small files sit beside it — `kit.json`, the range, Strength
and AP of the weapons and armour these six armies carry, and
`bookdata.json`, their base and unit sizes — each entry with the book
and page it came from.

`gloss.py` is the glossary. Each entry is condensed from the rules
index in our own words, with the book and page beside it so the book
settles anything the summary does not. The sheets carry no rule text
verbatim, and nothing here caches any.

## What it will not do

Nothing is derived. Unit Strength, tray sizes, march distances and
save chains are not shown, because they cannot be sourced from the
data we hold — they would have to be worked out, and a sheet that
quietly computes one of them wrongly is worse than one that leaves it
to the player.
