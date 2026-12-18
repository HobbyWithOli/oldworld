# The scenario bench

A page for testing `scenarioFor` — the function that decides, for a given
battle, what the table is actually told: the deployment map, the objective,
the Random Happenings table, how long the game runs, who goes first, and what
the victory points are worth.

Open `/tools/bench/` on any server running the repo. Locally:

    python3 -m http.server 8903
    # then http://localhost:8903/tools/bench/

## It runs the app's own code

`engine.js` is generated from `src/app.jsx` by `build.mjs` in this folder: the
same Babel pass the app itself gets, with a list of exports bolted on the end.
Nothing here reimplements anything. That matters more than it sounds — a bench
that reimplemented `scenarioFor` would test the reimplementation, agree with
itself for ever, and tell you nothing.

Two things keep it honest:

- `node build.mjs` (at the repo root) rebuilds `engine.js` every time it builds
  the app, so the bench can never be quietly testing last month's code.
- The bench build **throws** if a helper it tests has been renamed out of
  `app.jsx`, rather than silently dropping it from the export list. The app
  still builds; the build just tells you loudly that the bench went stale.

## What it does

**Pick a situation** — motive, province or road, two to six armies, any muster
on the ladder, any round of the year, siege or not — and read the resulting
briefing in full.

**Sweep everything** runs every combination of those at once: around 23,000
scenarios, in about a tenth of a second. Each one is put through the checks
below, and anything that fails is listed with the situation that caused it.

**What comes out** is a tally of which deployments, objectives and happenings
the campaign actually produces across all 27 provinces — a sweep can pass
every check and still be lopsided, with a map nobody ever sees.

## The checks

Twenty-one invariants, each one a mistake the campaign has made or could:

- the deployment exists in both `DEPLOYMENTS` and `DEPLOY_GEOM`
- there are at least as many deployment zones as there are armies
- two armies are never sent to a multi-way map, and three or more never get a
  two-zone one
- the ground is troves or a landmark — never both, never neither
- a map from the Companion cites its page; one of ours does not pretend to
- a happening table the book settles in advance has been rolled; one it leaves
  to the table has not
- the game is five rounds at Battle March and six above it
- the victory points are the ones for a game that size (50/25, or 100/50)
- the first turn is either given to a proper subset of the armies or rolled
  for — never half of each — and whoever gets it is in the battle
- every army is mustered at something
- the scenario pays what its own briefing text says it pays
- the season rule reads as prose and its battle rules are separate lines

If you add an invariant, add it to the `CHECKS` list in `index.html` — the
sweep, the single-scenario view and `qa-bench.mjs` all read from that one list.

## Proving the checks bite

Twenty-one checks that always pass may just be toothless. The way to tell is to
break something on purpose and watch the right check catch it. Edit
`engine.js` directly (it is generated, so just rebuild afterwards), reload, and
sweep. Four that have been confirmed to fail loudly:

| break | what should catch it | scenarios hit |
|---|---|---|
| `sides === 3` → `"pitched-battle"` | zones, and the multi-way rule | 4,704 |
| `vpScale` always returns `VP_AT.march` | victory points by game size | 16,800 |
| a third objective `kind` | troves or a landmark | 8,400 |
| rounds stop following muster | game length | 16,800 |

Restore with `node build.mjs` from the repo root.
