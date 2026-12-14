# Unit data extraction

Pulls units, points and options out of the Warhammer: The Old World army
books into JSON for the campaign's unit catalogue.

The books are a three-column magazine layout: a flavour-text sidebar that
swaps sides on facing pages, and a margin tab naming the troop type. Both
bleed into any naive text extraction and wreck the parse. So:

1. `pdfplumber` finds the main column, by the x position of the labels that
   only ever appear in it — Options:, Unit Size:, Troop Type:, Base Size:,
   Equipment:.
2. `pdftotext -layout` re-extracts just that crop, because poppler spaces
   words correctly where pdfplumber runs them together.
3. `build.py` parses the clean single-column text: the stat table (anchored
   on the Points column position), the Unit Size / Troop Type / Equipment
   fields, and the Options block.
4. `norm.py` turns entries into one record per unit. A page shared by
   several profiles (Duke / Baron / Paladin) becomes three units; options
   naming one of them ("A Duke may purchase...") attach only to that one;
   a +N profile row becomes a buyable upgrade unless the options already
   offer it.

Options carry a cost, whether it is per model or per unit, whether it is a
fixed cost or a points budget (magic items), and a group number when the
book makes them a pick-one choice.

The output is NOT committed: it is Games Workshop's data, and this repo is
a public site. It is loaded into the campaign's own store instead.

## Running it

    BOOK=/path/Forces_of_Fantasy.pdf \
    RANGES='{"Bretonnia":[86,119],"Wood Elves":[120,155],"High Elves":[156,196]}' \
    python3 build.py && python3 norm.py

    BOOK=/path/Ravening_Hordes.pdf \
    RANGES='{"Orcs & Goblins":[12,55],"Chaos":[56,91]}' \
    ENT=rh_entries.json UNITS=rh_units.json MD=rh.md \
    python3 build.py && python3 norm.py

Ranges are PDF pages, which run one ahead of the printed numbers.

Between them the two books give the five armies this campaign uses:
132 units and 622 options. Both Chaos generals draw on Warriors of
Chaos, so they share one catalogue.

Needs the book PDFs, which are likewise not in the repo.

## Writing to a campaign from outside the app

A client ignores anything it does not consider newer:

```js
if (remote && remote.updatedAt > stateRef.current.updatedAt) setCampaign(remote);
```

So a write that leaves `updatedAt` alone reaches the database and is
invisible to every open browser. Worse, the next thing anyone does in
one of those browsers writes its own whole copy of the campaign back
and the change is gone, with nothing to say it ever happened.

**Always set `updatedAt` to now when writing from a script**, even when
the change is a single roster, and tell whoever has the app open to
reload — their tab still holds the older copy until it does.
