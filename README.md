# The Old World Campaign

A shared campaign map for Warhammer: The Old World. Everyone opens the same
link, picks their general, and gives orders in turn. Built for a PC — there
is no phone layout. When the last order is
in, the armies march, the dice fall and the battles are fought — on every
player's screen at the same moment.

**Playing:** https://hobbywitholi.github.io/oldworld/

## How a round goes

1. The host starts the round.
2. Each general, in turn, selects their army and either marches it, holds
   position, or claims the ground it stands on. Orders are hidden — the next
   player learns nothing from the screen.
3. Once everyone has ordered, the host reveals. The armies march, each roll of
   the d100 is read out, and any battles are called.
4. Fight the battles on the table. Record who won, then write down the result.
   The losers fall back.
5. The host begins the next round.

Holding on ground the army does not already own claims it — empty or
somebody else's. Mid-round a claim is an order like any other: it is
recorded, not carried out, and the map does not change colour until the
reveal. Outside a round there is no reveal to wait for, so it takes effect
at once.

If anyone has marched into that region by the reveal, the claim fails: the
ground stays with whoever held it and the battle decides who ends up with
it. The matchups window names both the ground that changed hands and any
claim contested this way.

An enemy army already standing in the region when you open the orders panel
is a battle rather than a claim, so the button falls back to plain Hold
until that is settled.

Releasing every province also wipes the stored battle records, so the
standings start over with the campaign.

### Capitals and supply lines

Every general has a capital: the region their army stood on when the campaign
first moved. It is marked on the map by a keep flying their colours, and it
never moves afterwards — the host can reassign it from the generals panel if
a campaign needs resetting.

An army is fed down a line of its own general's regions running back to that
capital. The line is the longest unbroken run of held ground between the army
and home, and every region in it is worth a point on the march, capped at ten.
A long line can carry an army over a mountain pass as though it were open
road.

Cut the line and the army is stranded: no bonus at all and **-10** on top, so
a stranded army crossing a mountain marches at -20 and will almost certainly
start its next battle at a disadvantage. An army is stranded when the ground
it stands on is not its own, when no unbroken run of its own regions reaches
home, or when the capital itself has fallen — losing your capital strands
every army you have at once.

The line is drawn on the map as a beaded trail from the army back to the keep,
so it is obvious which single region an enemy would have to take to sever it.

### The idle camp

The first round an army holds is free — it is how you claim the ground you
have marched onto. From the second consecutive round the camp begins to rot,
and the army rolls on a table of its own: short rations, sickness, desertion,
mutiny. The longer it sits the further down that table it goes, and the last
two results cost the province outright — it throws off the banner and goes
back to nobody.

The army card says how long an army has been camped before you order it to
hold again.

### Battlefield terrain

Every region has a biome, and the battle panel says what the table should
look like before the two players set one up — eight types across thirty
regions:

| Biome | Regions |
|---|---|
| Chaos waste | 5 |
| Farmland | 5 |
| Mountain | 4 |
| Frozen tundra | 4 |
| Arid hills | 4 |
| Mountain pass | 3 |
| Forest | 3 |
| Marsh | 2 |

Two regions carry a rule of their own: the Plain of Illusion has shifting
ground, and Athel Loren has shifting trees.

Terrain lives in code rather than on the campaign. It is a property of the
map, not of a game in progress, so it needs no migrating and cannot be
edited away by accident.

### Why the battle is being fought

The rulebook has you roll a D6 for a battle's motive. The campaign does not
need to: a battle here is the end of somebody's orders, so the reason for it
is a fact about the position. Each battle is given one of six, and the first
that applies wins — the most specific reading of the position is the one
that gets played:

| | Motive | When |
|---|---|---|
| 1 | Property Damage | The region is somebody's capital |
| 2 | Access Rights | A road clash, or a fight in a pass |
| 3 | Conquer New Lands | The ground already belongs to someone |
| 4 | Nowhere to Run | An army set out with no line home |
| 5 | Border Dispute | A claim was staked this round and challenged |
| 6 | Lost Riches | Nobody's ground, and no claim on it |

Nowhere to Run sits low on purpose. Being cut off is a lasting condition
rather than one round's event — a general whose capital has fallen is cut
off in every battle until they take it back — so placed any higher it
becomes the only motive that general ever plays, and a hard scenario turns
into a punishment. Below the ground-holding motives it keeps its force: it
comes up when the fight is out in open country with no line home, which is
where a last stand belongs.

The motive decides how the game is won; the biome only decides how the table
is laid out. Both appear in the matchups at the reveal and again in the
battle panel, along with a line of why, written from the position itself.

Unlike terrain, a motive is settled at the reveal and written onto the
battle. It has to be: the position that produced it does not survive the
round. Ground changes hands, beaten armies fall back, and supply lines are
redrawn behind them, so by the time two people sit down to play there is no
honest way to work out what the fight was about. Battles created before
motives existed carry none, and the panel simply leaves the block out.

Supply is read the same way the march reads it — from where the army set
out, before any of the round's ground moved — so the army the table calls
cut off is the same one that took the −10.

### The scenario

Motive and terrain say how a battle is won and what the table looks like.
The rest of what two people need before they can play is worked out
alongside them, and the battle panel hands over the lot in one block:
points, rounds, table size, victory, set-up, deployment, first turn, and
which Random Happenings table is in play.

None of it is stored. Every part falls out of the motive and the region,
both already settled, so the scenario is derived fresh whenever it is
looked at.

**The muster** is campaign-wide and climbs as the war does — 500, 750,
1000, 1250, 1500, 1750, 2000 — with the Grand Duke stepping it up from the
generals panel. At 500–750 these are Battle March games on 30×44 or 36×48;
above 750 it is simply Warhammer on a full table, and the panel says so.

**The deployment map** comes from the ground rather than a D6, so a region
keeps its character every time it is fought over:

| Ground | Map |
|---|---|
| Pass | Mountain Pass |
| Road clash | Meeting Engagement |
| Forest, marsh | Close Encounter |
| Mountain, arid hills | Opposed Flanks |
| Chaos waste, tundra | Outflank |
| Farmland | Pitched Battle |

**First turn** follows the motive, the way the Companion's own scenarios
override the roll-off: the attacker on Property Damage and Conquer New
Lands, the claimant on a Border Dispute, the cornered army on Nowhere to
Run, a roll-off otherwise. If the motive would name everyone in the fight
it names no one, and it goes back to a roll.

**Length** is five rounds, six for Property Damage, which needs the extra
one to take a thing and then hold it.

**Random Happenings** are the Companion's tables, picked by country rather
than rolled — Wilderness Terrain in woods, marsh, mountain and pass,
Disruptive Weather on tundra, waste and arid hills, the Chaos of War on
farmland and roads. The app names the table and the page; nothing of ours
is added to it.

### The tourney

Bretonnia's track, and the other half of the answer to standing still.
An army holding position in a region it owns may **call a tourney**
instead of letting the camp rot. The idle count still climbs and a
tourney cannot be called two rounds running, so sitting about is half as
costly for Bretonnia rather than free.

The joust is Games Workshop's Full Tilt, a free download, played in the
app against a rival dukedom. Three knights a side, each dealt one of the
eight Knightly Virtues from a shuffled deck so no team holds the same
virtue twice; three jousts, three passes each. Both sides pick one of
five ploys in secret and they are turned over together — the lower
number strikes first, unless a knight is Impetuous. A hit that would
wound breaks a lance whether or not it is saved; an unhorsing takes the
joust outright; otherwise it goes on lances broken.

The only real decision is the ploy, so that is all the panel asks for.
The Lady's favours — Full Tilt's own re-rolls, spent inside the joust —
spend themselves, greedily, on the first roll that fails and still
matters: hit, then wound, then save, then the saddle. The readout says
when one goes.

**The retinue.** The three who ride are characters in the general's own
army, named by the player, stored on the campaign and the same three
every tourney. What they win and lose stays with them.

| Result | What it leaves behind |
|---|---|
| The day is yours | The knight who rode best is **raised** — a permanent honour |
| …and he already carries a disgrace | He **rides out from under it** instead; the mark is struck |
| Honours even | Nothing |
| The visitors take it | The knight who rode worst is **marked** — a permanent disgrace |

Honours and disgraces are two sides of one coin: a name and one small
permanent change to a character — a point of a characteristic, a point
of armour value, ten points of magic items either way, or being passed
over for General. Both are rolled rather than chosen, so a tourney is a
risk taken rather than a shopping trip, and both cap at three per knight.

Redemption is deliberately narrow: only the knight who *earns* the day
sheds a mark. An earlier version let any marked knight be redeemed by
any win, and simulating a long campaign showed honours effectively never
happened — every win went to clearing somebody's disgrace while losses
piled up without limit. Over a realistic campaign the current rule sits
near even: after eight tourneys the median net is zero, with the middle
half of outcomes between two disgraces down and one honour up, and real
weight in both tails. Playing the ploys well pushes that upward; the
numbers above come from a model choosing them at random.

### The Path to Glory

The Chaos track, for both Chaos generals. The rules are identical; only
the words change, because Khorne and Slaanesh do not ask for the same
things or give in the same way. The patron is read off the general's
faction, and Nurgle, Tzeentch and Undivided have their own voices too
should anyone switch.

**The table is already theirs.** *Gaze of the Gods* is a real special
rule in Ravening Hordes, rolled at the table whenever a Chaos character
kills their opponent in a challenge. Nothing of it is reproduced here.
What the campaign adds is that the boon no longer ends with the game:
the champion keeps it, and the player writes down what it was.

**The trigger is single combat**, recorded as "challenges won" in the
post-battle form — the one piece of data no other track needed. Each
win owes the champion an answer from his patron.

**The jeopardy is the collecting**, as the March of Chaos describes it:
a champion drunk on the gifts he has been given can find them taken
away, "leaving a once-mighty warrior as little more than an empty husk
or a thoughtless mass of flesh." Every gift may be refused for nothing.
Taking one is a D6 against everything already carried — at or under the
number borne and the gods take him, every gift with him, and a new
champion starts from nothing. The old one is remembered as a husk.

| Borne | Chance the gods take him |
|---|---|
| 0 | none |
| 1 | 1 in 6 |
| 2 | 2 in 6 |
| 3 | 3 in 6 |
| 4 | 4 in 6 |

Simulated over twelve offers, a player who stops at three ends with
2.93 borne and has lost 0.77 champions; one who pushes to four ends
with 3.07 and has lost 1.76; one who never refuses ends with **1.60**
and has lost 2.87. Greed is strictly punished and the optimum is
exactly where the fluff says it is. It is also the only one of the five
tracks where the ceiling is a decision rather than a cap.

### The Roll of Honour

The High Elf track, and the mirror of the tourney. Where a Chaos
champion is given gifts at random and an Orc simply grows, a prince of
Ulthuan says beforehand what he intends to do and is held to it.

**Declaration is open.** Before the battle the prince names one deed in
the battle panel, where the other side can see it and go out of their
way to deny it. Declaring is optional — promising nothing costs
nothing.

| Deed | Kept when | Glorious Honour |
|---|---|---|
| Cut off the head! | You fell the enemy general | +1 Weapon Skill |
| Burn their banners! | You take two or more enemy standards | +1 Wound |
| Show them our skill! | You win having lost two units or fewer | +1 Leadership |
| Drive them back! | You slay five or more enemy units | +1 Attack |
| Bring honour to Ulthuan! | You beat a general who has beaten you earlier | +1 Initiative |
| The Lion roars! | You win without losing a single unit | +1 to armour value |

**Nothing new is written down.** Every condition is checked against the
tally that gets filled in after the game anyway — slain, lost, the
warlord felled, standards taken, who won — plus `campaign.stats` for
*Bring honour to Ulthuan!*, which is why only the app can offer that one: it knows
who has beaten whom across the whole campaign.

**Failure marks you.** A Mark of Shame is a small permanent penalty,
rolled from a table mirroring the Bretonnian disgraces and capped at
three. The deed itself stays on the list and can be attempted again —
only an inscribed deed leaves the pool, so the list shrinks as you
succeed and the easy ones go first.

**Penance is declared, not awarded.** A prince carrying a Mark of Shame
can name a deed *as penance* rather than for a Glorious Honour, and must do so
before the battle. That avoids the trap the tourney fell into, where
automatic redemption meant honours never happened: here it is the
player's call, made without knowing how the day will go.

### Da Biggest an' Da Best

The Greenskin track, and the mirror of Bretonnia's: where a knight is
rewarded for resting, an Orc is punished for it.

**Growth** comes from violence alone. Every battle a Greenskin army
fights adds to the Warboss's size — one for a scrap, two for one he
won. Losing still counts. Nothing else moves it.

| Size | | What the Warboss gets |
|---|---|---|
| 0 | Just Anuvver Boss | — |
| 3 | Gettin' a Reputation | +1 Leadership |
| 6 | Big an' Mean | +1 Strength |
| 9 | Dead 'Ard | +1 Wound |
| 12 | Da Biggest an' Da Best | +1 Attack |

Cumulative, and capped at 14. The boss is named by the player and the
name is kept on the campaign.

**The jeopardy is internal.** Two rounds without a battle and somebody
in the tribe fancies the job. The counter behind that is reset by
battles and by nothing else — not by settling the challenge — so a
Greenskin who stops fighting gets a challenger every round, each one
bolder than the last. The only way to keep the job is to keep finding
fights.

When one steps up there are two answers. **Let 'im 'ave a go** is a
scrap: the boss rolls a D6 plus his tier, the challenger rolls a D6
plus how long the lads have been idle, ties to the boss. Win and he
grows another point; lose and there is a new boss at size 3, with
everything above that gone. **Send 'im off wiv some boyz** costs three
size and carries no risk.

Both are live options, which took a correction to get right. With the
restless counter resetting on a settled challenge it was always exactly
2 when one fired, so the odds never varied and sending him off was
strictly worse — a choice that is never correct is not a choice. With
the counter running on, the crossover is real: a boss at size 12 should
fight at two rounds idle (expecting 11.4 against 9) and pay the man off
at four (8.8 against 9). A small boss should always scrap, having
nothing to lose.

### The battle, at the table

Reached from **Open at the table** in the battle panel. Three tabs,
built to be held in one hand while a game is going on.

**It works on a phone.** The map is drawn for a PC and the page says so
in its viewport (`width=1280`); while a battle is open that is swapped
for `width=device-width` and swapped back on close, so the one view
people will have at a table gets the device and the rest of the app is
left alone.

**Lists** is a placeholder for army lists.

**Scenario** is the sheet: everything two people need to set up — points, rounds, table
size, the motive and how victory is decided, the ground, what is being
fought over, who takes the first turn, the Random Happenings table in
play, the Battle March victory points, and whatever each side carries
from the campaign — Athel Loren's mood, the Warboss's size, a declared
deed, a champion's gifts, a knight's honours, even a bad road roll.

**Every game is on 6′ × 4′**, whatever the muster, so there is only one
board to own. The six deployment maps are therefore held as *fractions*
of the table rather than as inches, and the dimension labels on the
diagram are computed from the drawing — a figure can never drift away
from the shape it measures. The proportions are the Generals Companion's
(pp26–27); the inches are what they come to here, which is why Pitched
Battle lands on the familiar 12″.

**The map carries terrain and objectives.** Features are picked by biome
and placed from a hash of the region id, so a province always plays over
the same ground, and candidate slots inside a deployment zone are
skipped. A pass is special-cased: impassable ground runs along both long
edges between the zones, because a Mountain Pass deployment assumes a
corridor and without it the map makes no sense. Treasure troves and the
strategic landmark are marked too. The legend says plainly that terrain
is a suggestion and the zones and measurements are not.

**Motives are special rules, not deployments.** An earlier version had
them prescribing how to set up — Access Rights told you to deploy in a
column, which flatly contradicted whichever deployment map was also on
the sheet. Each motive is now a victory-point rule layered on top of the
Battle March objective, the way the Companion's own scenarios work, and
deployment is left to the deployment map.

**Random Happenings carry their effects.** All six results of whichever
table is in play are summarised on the sheet in our own words, with the
trigger above them, so nobody needs the book open mid-game.

**What is fought over comes from the region**, not a D6 — the same hash
trick as the deployment map, so a place always has the same prize in it.
Two troves, three troves, or a strategic landmark with one of the three
unusual properties.

**The game** is the live record. Victory points go in as they are
scored rather than being totted up at the end, with one-tap buttons for
the fixed sources — trove, standard, their general, and a challenge won
for Chaos — a box for anything else, and a round counter.

It is stored as a list of **events** rather than running totals, under
`campaign.live[battleKey]`. That means both players can add to the same
battle from different phones, any entry can be taken back without
arithmetic, and the totals are always a sum of things somebody actually
entered. Losses are never entered: one side destroying a unit *is* the
other side losing one, so `lost` is read off the opposing side's kills.

Settling from here calls the same `resolveBattle` as the old tally with
a sheet derived from the events, so everything downstream is unchanged —
the standings recount, a High Elf's declared deed is checked, a Chaos
challenge becomes a pending gift, a Warboss grows. The live record is
then deleted. The typed tally in the battle panel still exists for
anyone who would rather just write the result up afterwards.

**Printing** goes through the browser's own print dialogue and its Save
as PDF, so there is no PDF library to ship and the output matches what
is on screen. The sheet is rendered on paper colours even inside the
dark app, for that reason. It is put into `document.body` with a portal
rather than left inside the app tree — printing hides every other child
of the body, which cannot reach inside `#root`, and a sheet left in one
of the app's scroll panes gets clipped to one page instead of running
onto a second. It prints correctly whether or not the person ticks
background graphics.

### The favour of Athel Loren

The Wood Elves' own track, and the first of the faction mechanics. Athel
Loren tolerates its elves rather than belongs to them, and what it watches
is not whether they win but what kind of country they are taking.

At each reveal the ground a Wood Elf holds is scored — woods, mire and
the unploughed hills count for it, tilled fields and blighted waste
against it, and rock, ice, the passes and the two bare southern hill
provinces — Estalia and the Badlands — not at all. Only the sign matters: more wild than tilled
and the favour rises one step, more tilled than wild and it falls one.
Acreage is irrelevant, so a small holding of the right ground is as good
as a large one, and the mood moves slowly enough to feel it turning and
answer it.

| | Mood | On the table |
|---|---|---|
| +3 | The Hunt Rides | Tree spirits up to a tenth of the muster, free |
| +2 | The Groves Stir | Tree spirits up to a twentieth of the muster, free |
| +1 | Watched Kindly | Place one extra wood after terrain is set |
| 0 | The Forest Is Silent | Nothing |
| −1 | Branches Turn | You place no woods at all |
| −2 | The Wood Withdraws | No tree spirits may be mustered |
| −3 | Forsaken | No tree spirits, and woods are dangerous terrain to you too |

It is stored rather than derived, because it is path-dependent: the mood
is where a season of choices has left it, not a sum of the current map.
It shows on the army card with which way the ground is pushing it, in the
reveal when it moves, and in the scenario block of any battle a Wood Elf
is fighting, where the opponent sees it too.

The faction is matched on the general's faction name, not on a person, so
it follows whoever plays Wood Elves.

### Recording a result

Settling a battle happens in two steps: who held the field, then what it cost.
Per general:

| Field | |
|---|---|
| Units slain | required |
| Units lost | required |
| Victory points | optional |
| Banners taken | optional |
| General felled | optional — their army's own general fell |

With two armies on the table, slain and lost are the same number from opposite
sides, so typing one fills in the other. With three or more they are entered
separately. A free-text line for anything worth remembering goes into the log
alongside the result.

### Standings

The button beside the round card opens the leaderboard: regions held, battles
won and fought, units slain, kill ratio, victory points, and enemy generals
felled (credited to whoever held the field). It is recounted from the stored
battle records every time it is drawn, so correcting a battle corrects the
table.

### The travel roll

Every army that marches rolls d100 on arrival. The result applies to the
battle it fights there, and lasts until it marches again.

| Roll | Meaning |
|---|---|
| 1–40 | A setback on the road |
| 41–60 | An uneventful march |
| 61–100 | The road was kind |

A mountain pass takes 10 off the roll, a sea crossing 5. Results are capped
at 1 and 100.

### Falling back

A beaten army retreats to the best ground it can reach, in this order:

1. Adjacent ground its general owns — no penalty
2. Adjacent neutral ground — no penalty
3. Adjacent ground held by someone other than the victor — minor penalty (1–40)
4. Nowhere to go: it stands in the field it just lost — major penalty (1–20)

Within a tier, empty regions are preferred and one is drawn at random.

## Campaigns and codes

Everyone typing the same **campaign code** shares a campaign. The code is in
the link, so `index.html#agincourt` puts you straight into one called
`agincourt`. Change the code to start a fresh campaign; the old one is left
untouched and can be returned to by typing its code again.

The code is shown next to the map title, and tapping it lets you change it.

## Where the shared state lives

A Firebase Realtime Database. `src/config.js` holds the database URL — that
is the whole configuration, because the Realtime Database is the only
Firebase product in use. There is no web app to register and no API key: a
key is for Auth, Storage and Analytics, none of which this uses.

Neither the URL nor the project id is a secret. They identify the database;
they do not open it. What decides who may read and write is the rules.

### Database rules

Paste these into **Realtime Database → Rules** and publish:

```json
{
  "rules": {
    "campaigns": {
      "$code": {
        ".read": true,
        ".write": true
      }
    }
  }
}
```

Anyone who knows a campaign code can read and write that campaign, and
nothing else in the database is reachable. **Do not leave the default test
rules in place** — they stop working after 30 days without warning, and the
campaign simply stops syncing.

With no database configured the campaign still runs, but only on the screen
it is open on. The chip by the title reads `local` rather than `shared`.

## Working on it

```
src/app.jsx     the campaign itself
src/net.js      shared state: Firebase, or this browser alone
src/sound.js    every sound, built from oscillators at the moment it plays
src/config.js   which database, and the default campaign code
assets/map.webp the map artwork
build.mjs       compiles src/app.jsx into app.js
```

GitHub Pages serves files exactly as committed and has no build step, so the
JSX is compiled here instead of in the browser. After changing anything in
`src/`:

```
npm install @babel/core @babel/preset-react
node build.mjs
```

Then commit both your change and the rebuilt `app.js`.

Nothing is bundled. React arrives from a CDN as an ES module and the Firebase
SDK is loaded only if a database is configured.

## Notes

- **Hidden orders are hidden by the interface, not by encryption.** A player
  determined to read someone else's pending order could find it. This is a
  game between friends, not a secure system.
- **The host passphrase** is set from the generals panel. What is stored in
  the campaign is a salted SHA-256 of it, never the passphrase, so reading
  the database does not hand it over. Picking the host's name then asks for
  it; without it you can play as that general but not run the campaign. The
  check happens in the browser, so someone willing to edit JavaScript can
  still get past it — it stops a player taking the campaign over, it is not
  a vault.
- Region names appear on hover. Admin → *Show every name at once* pins them
  all on, which is usually what you want on a large screen.
- The map zooms with the widget in its top-left corner, and pans by dragging
  once zoomed in. The wheel scrolls the page, as it should.
- Two views: **full width**, where the map takes the whole window and the page
  scrolls, and **whole map**, which fits the campaign on one screen. The
  generals, armies and admin panels live in a drawer behind **☰ generals**.
- Sound is synthesised in the browser, so there are no audio files. The
  toggle by the title mutes it, and the choice is remembered.
- Take a backup from Admin → Backup after a session worth keeping.

## How it is set and what it is called

### Type

Three faces, and only three. The books themselves are set in Brioso Pro
with Elysium and Carta Marina for display — all Adobe's, none of them
ours to ship — but `pdffonts` on the Core Rulebook turns up one we *can*
use: **IM Fell English SC**, Igino Marini's digitisation of a
seventeenth-century English type, in the public domain and on Google
Fonts. Games Workshop set their own small caps in it.

| | Face | Used for |
|---|---|---|
| `display` / `serif` | IM Fell English | Titles, headings, map labels |
| `caps` | IM Fell English SC | Eyebrow labels and section tags |
| body | EB Garamond | Everything else |

IM Fell English SC draws lower case *as* small caps, so text set in it
is written normally and never put through `text-transform: uppercase` —
that was the old approach and it is gone. EB Garamond stands in for
Brioso Pro: the same calligraphic old-style bones, free to use. Georgia
backs all three up if the web fonts do not arrive.

Garamond sets small, so the page's base is 17px and Tailwind's `text-xs`
and `text-sm` are nudged up to suit a serif rather than the 16px sans
they were drawn for.

### Words

One word per thing, in anything a player reads:

| | Not |
|---|---|
| **territory** | region, province |
| **general** (the persona) | — |
| **player** (the human at the screen) | — |
| **the Grand Duke** | the host |
| **round** (of the campaign) | turn |
| **turn** (within a game) | round |
| **muster** | points limit |

The code still says `region` throughout, because that is the field name
and comments should match the code they sit beside. Only player-facing
strings were changed.

The five faction tracks each have a name and are always called by it:
**the tourney**, **the Path to Glory**, **Da Biggest an' Da Best**, **the
Roll of Honour**, **the favour of Athel Loren**. They used to be nine
loose paragraphs inside the Battles section of the rules; each now has
its own heading.
