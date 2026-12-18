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
briefing in full, with the deployment map drawn beside it.

**The map** is the app's own `DeployMap`, mounted here on the same React the
app compiles against. Zones, measurements, terrain key and objective markers
are the picture the table actually gets, not a tracing of it.

**The muster** shows what each army brings, how far behind the largest it is,
what the campaign hands it to make up the difference, and the Grand Army
percentages at that size. Armies are level by default — raise the first
army's muster to put the others behind and bring the boons out.

**Whose phone** matters, because everyone plays on their own and none
gets passed around. Pick a player and you get his sheet and nobody else's;
pick the host and you get a switch, because somebody has to be able to put
right what a player got wrong or enter for a phone that has gone flat. The
bench runs the app's own `scoresFor` for this, not a copy of the rule.

**The ground** is scored round by round, which is its own control: one
button per trove actually on the table (or the single landmark), each
showing whether this player is holding it *this* round. They come back up
empty when the round moves on, and hold again next round for more. Tap one
twice and you have taken it back, not scored it twice.

**The end of the field.** The round counter has a top — five rounds, or six
above a Battle March, and Drawn-out Conflict is worth exactly one more. On the
last round the survivors appear: a regiment still on the table but running, or
cut to a quarter of what it started as, is worth half its points, rounded up
(Dead or Fled). Half the *points*, not half the bounty — nobody's General died
and no colours were taken — and a regiment is counted under one heading only,
so what is already destroyed is not offered here.

**Scoring** is a sandbox for victory points without fighting for them. Each
army gets a roster covering every case a bounty can be — a plain regiment,
one with colours, the Battle Standard, the General — and the marks beside each
row toggle, so any combination can be made and the arithmetic watched. Tap a
regiment to destroy it; with three or more armies you choose who claims it.
Hold the objective, take the end-of-game prize, undo anything. The totals come
from the app's own `liveTotals` over the app's own events, so it is the real
ledger rather than a second opinion of it.

**Sweep everything** runs every combination of those at once: around 23,000
scenarios, in about a tenth of a second. Each one is put through the checks
below, and anything that fails is listed with the situation that caused it.

**What comes out** is a tally of which deployments, objectives and happenings
the campaign actually produces across all 27 provinces — a sweep can pass
every check and still be lopsided, with a map nobody ever sees.

## The checks

Twenty-five invariants, each one a mistake the campaign has made or could:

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
- nobody musters above the ceiling
- an army level with the largest is owed nothing; one that gave away points is
  owed something, and never the same boon twice

Scoring is checked separately, against a table of figures worked out on paper
rather than against `bountyOn` itself — a check derived from the function
under test would agree with any bug it was given. Twelve bounty cases at both
game sizes, plus the ledger: that the killer banks the points, that the loss
is charged to the regiment's owner **and to nobody else**, that a regiment
flagged as General is still only worth its points, and that an event filed
before owners were recorded still reads correctly.

Two more rules are pinned there, both of which were wrong in ways that only
showed with more than two people in the room: whose sheet a phone may write
to (`scoresFor` — a player gets his own and only his own, the host switches
to one other at a time), and whether a write stands down (`movedUnderUs`,
imported straight from `net.js` — it stands down whenever the stored copy
has changed, including when our own clock reads later, which is the case
that used to lose a player's claim).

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

A fifth was proved on the app itself: reverting the fix that charges a kill to
the regiment's owner made `qa-bench` fail with "has lost 1 unit" printed
twice for a single kill.

Restore with `node build.mjs` from the repo root.
