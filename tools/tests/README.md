# The test suite

Two kinds of check, and one script that runs both.

    cd tools/tests
    npm run setup        # once: playwright, and a chromium for it
    ./run-all.sh

## checks/ — the harnesses

Node, no browser, seconds to run. Each one slices pure functions out of
`src/app.jsx` by marker strings and exercises them directly, so they test the
app's own code rather than a copy of it. Some also read the source as text, to
assert that a rule is still written the way it is meant to be — those catch a
rule being quietly rewritten in a way that a behaviour test would not.

Files beginning with `_` are shared slicers, not suites; the runner skips them.

## browser/ — the Playwright suites

Each one forks a throwaway campaign, drives the real app in a real browser
against a local server, and deletes the campaign afterwards. The runner does
the forking and the tearing down; run one on its own with:

    QA_CODE=mycode node browser/qa-tally.mjs

Two of them take `BASE`, which points them at a deployed site instead of
localhost — worth doing before trusting a release, because a suite that only
ever runs against the working copy cannot catch a bad deploy:

    BASE=https://hobbywitholi.github.io/oldworld QA_CODE=mycode node browser/qa-tally.mjs

`qa-bench.mjs` needs no campaign at all: it drives `tools/bench/`, which runs
the app's own scenario builder over every situation the campaign can produce.

## What the suites cover

| suite | what it holds down |
|---|---|
| `qa-cost` | the campaign-points dialog matches the roll |
| `qa-place` | placing armies, and where they may go |
| `qa-flow` | the turn, the reveal, the battles that come out of it |
| `qa-admin` | the host's controls, and who may reach them |
| `qa-season` | the seasonal surround and the turn of the year |
| `qa-boon` | what a smaller army is owed |
| `qa-wipe` | the season change, and what it clears |
| `qa-pick` | the muster picker and the General chip |
| `qa-draft` | the opening draft |
| `qa-tally` | the battle at the table: kills, ground, rounds, Dead or Fled |
| `qa-bench` | 47,000 scenarios through the bench's invariants |
| `qa-share` | two phones on one battle: whose sheet, and whose write wins |

## Writing one

The thing worth holding onto: **a check that cannot fail is worse than no
check**, because it reads as cover. When you add one for a bug, break the fix
on purpose first and watch the check go red. Several checks in here were
written, passed, and turned out to be testing nothing — the host detection in
`qa-share` read its answer off a label that a broken filter would also print,
and `tally.mjs` once asserted a string that the fix had already deleted.

`fork2.py` is the campaign copier the runner uses. It takes a code, and
`delete` to tear one down.
