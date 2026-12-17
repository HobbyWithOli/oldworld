# The handbook

`The Campaign for the Old World - Handbook.pdf` is what the players read.
It is generated, never written: every rule and every table in it is lifted
out of `src/app.jsx`, so the handbook cannot drift away from the campaign
the app actually runs.

Rebuild it after any change to the rules text or the tables:

```sh
tools/handbook/pack.sh
```

Four steps, and each one can stop the build.

| | |
|---|---|
| `extract.py` | Cuts `RULES` and every table out of `app.jsx` and evaluates them with node into `rules.json`. The scanner is comment-aware — an apostrophe inside a `//` comment used to open a phantom string and swallow the rest of the file. |
| `build.py` | Sets the PDF with reportlab. One `para()` renders every paragraph, so a `## ` sub-heading cannot be honoured in one place and printed literally in another. `knit()` wraps each section in a `KeepTogether` where it fits on a page. |
| `verify.py` | Reads the finished PDF back and compares it against `rules.json`: table lengths, sampled rows, which faction owns which table. It also hunts by hand for wording that has been retired, so it cannot creep back — phantom tables that were never written, Power and Dispel dice the Old World does not use, and "disordered" said of anything but a charge. |
| `spill.py` | Measures where each section's ink actually falls and reports sections split across a page that one page could have held. Measuring heading-to-heading instead gets this exactly backwards, because it charges the white space a moved section leaves behind to the section before it. `KNIT_OFF=1` builds the ragged version to check the measure still separates them. |

Generated files — `rules.json`, `_rules.mjs`, `handbook.md` — are not
committed. The PDF is, so the current handbook is always available
without a build.

`verify-docx.py` is separate: it walks a `.docx` in true document order,
for checking an export that has been round-tripped through a word
processor. A flattened string puts every table after every paragraph,
which is how "the deeds are filed under the orcs" once passed a check.
