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

Needs the book PDFs, which are likewise not in the repo.
