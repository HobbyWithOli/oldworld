/* The scenario bench, run without anybody opening it.
   The bench is there to be read by a person, but its sweep is an
   ordinary test and there is no reason to wait for somebody to click
   it. This opens the bench, presses the sweep, and fails if a single
   one of the twenty-odd thousand scenarios trips a check. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const BASE = process.env.BASE || "http://localhost:8903";
const fails = [];
const ok = (what, cond, detail) => {
  if (!cond) fails.push(detail ? `${what} — ${detail}` : what);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const noise = [];
page.on("pageerror", (e) => noise.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error" && !isBrowserNoise(m.text())) noise.push(m.text());
});

await page.goto(`${BASE}/tools/bench/`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#built", { timeout: 20000 });
await page.waitForFunction(() => document.querySelector("#one").textContent.trim().length > 0,
  null, { timeout: 20000 });

/* The bench loads the app's own engine over the network (React from
   esm.sh, same as the app). If that failed, everything below would
   pass vacuously, so check the engine is really there first. */
const counts = await page.locator("#built").textContent();
ok("the bench found the campaign's motives and provinces",
  /\d+ motives · \d+ provinces · \d+ checks/.test(counts), counts);
const checks = Number((counts.match(/(\d+) checks/) || [])[1] || 0);
ok("there are checks to run", checks >= 15, `${checks} checks`);

const single = await page.locator("#one").textContent();
ok("a scenario renders", /What the table is told/i.test(single));
ok("the season rule is prose, not an object",
  !/\[object Object\]/.test(single), "[object Object] in the brief");

/* The map is the app's own component mounted here, so if React or the
   component ever stops loading this is where it shows. */
const svgs = await page.locator("#map svg").count();
ok("the deployment map draws", svgs >= 1, `${svgs} svg`);
const zones = await page.locator("#map svg polygon, #map svg rect, #map svg path").count();
ok("the map has something on it", zones >= 2, `${zones} shapes`);
ok("the terrain key draws",
  (await page.locator("#terrain").textContent()).trim().length > 0);

const must = await page.locator("#musterPanel").textContent();
ok("the muster panel lists the armies", /Oli[\s\S]*Josh/.test(must));
ok("the muster panel gives the Grand Army limits", /Core at least 25%/.test(must));

/* Uneven musters are the only way boons appear, and the boon shape
   caught the bench out once already — an object, not a tuple. */
await page.selectOption("#uneven", "2");
await page.waitForTimeout(250);
const uneven = await page.locator("#musterPanel").textContent();
ok("raising the muster puts the others behind", /\b500\b/.test(uneven));
ok("those behind are owed a named boon by its title",
  /Dry Powder|Corn for the Horses|They Know the Ground|Word From the Villages|A Sympathetic Priest|The Ground Shakes|The Enemy Overextends|The Whole Land Rises/.test(uneven),
  uneven.replace(/\s+/g, " ").slice(0, 160));
ok("no boon prints as undefined", !/undefined|\[object Object\]/.test(uneven));
await page.selectOption("#uneven", "0");
await page.waitForTimeout(250);

/* Whose sheet is on the phone. Everyone plays on their own, so a
   player gets one sheet; the host gets a switch and still one sheet. */
await page.selectOption("#sides", "3");
await page.waitForTimeout(400);
const heads = async () => (await page.locator("#scoring h2").allInnerTexts())
  .filter((t) => /what .* can claim/i.test(t));
ok("a player is given one sheet, his own", (await heads()).length === 1, (await heads()).join(" | "));
ok("...and is told the others are scoring on their own phones",
  /scoring\s+on\s+(their own phones|his own phone)/.test(
    (await page.locator("#scoring").textContent()).replace(/\s+/g, " ")));
ok("a player gets no switch", (await page.locator("#actingAs").count()) === 0);

await page.selectOption("#viewer", "__host__");
await page.waitForTimeout(400);
ok("the host gets a switch", (await page.locator("#actingAs").count()) === 1);
ok("...and still only one sheet at a time", (await heads()).length === 1, (await heads()).join(" | "));
const before = (await heads())[0];
const opts = await page.locator("#actingAs option").evaluateAll((e) => e.map((o) => o.value));
const now = await page.locator("#actingAs").inputValue();
await page.selectOption("#actingAs", opts.find((v) => v !== now));
await page.waitForTimeout(400);
ok("switching changes whose sheet it is", (await heads())[0] !== before,
  `${before} → ${(await heads())[0]}`);
await page.selectOption("#viewer", opts[0]);
await page.waitForTimeout(400);

/* The ground is scored round by round: held at the end of your turn it
   pays, and next round it pays again — so the buttons are the state of
   each piece of ground THIS round, not a running tally. */
const ground = page.locator("[data-hold]");
const nGround = await ground.count();
ok("one button for each piece of ground, and only for this phone",
  nGround >= 1 && nGround <= 3, `${nGround}`);
await ground.first().click();
await page.waitForTimeout(250);
ok("holding a piece of ground shows as held",
  (await ground.first().getAttribute("aria-pressed")) === "true");
await ground.first().click();
await page.waitForTimeout(250);
ok("tapping it again gives it back",
  (await ground.first().getAttribute("aria-pressed")) === "false"
  && (await page.locator("[data-undo]").count()) === 0);
await ground.first().click();
await page.waitForTimeout(250);
await page.locator('[data-round="1"]').click();
await page.waitForTimeout(300);
ok("the next round starts with the ground unclaimed",
  (await ground.first().getAttribute("aria-pressed")) === "false");
ok("...but last round's points are kept",
  (await page.locator("[data-undo]").count()) === 1);
await page.locator('[data-undo]').first().click();
await page.waitForTimeout(300);

/* The counter has a top — five rounds, or six above a Battle March,
   and Drawn-out Conflict is worth exactly one more. And at the end the
   field is counted: a regiment still standing but running, or cut to a
   quarter, is worth half its points, rounded up. */
ok("the field is not counted before the end",
  (await page.locator("[data-half]").count()) === 0);
for (let i = 0; i < 10; i++) {
  const next = page.locator('[data-round="1"]');
  if (await next.isDisabled()) break;
  await next.click();
  await page.waitForTimeout(90);
}
await page.waitForTimeout(300);
ok("the round counter stops", await page.locator('[data-round="1"]').isDisabled());
const halves = page.locator("[data-half]");
ok("the field is counted at the end", (await halves.count()) >= 1, `${await halves.count()}`);
const tip = await halves.first().getAttribute("title");
const m = tip.match(/half of (\d+) is (\d+)/);
ok("and half is half the points, rounded up",
  m && Number(m[2]) === Math.ceil(Number(m[1]) / 2), tip);
await halves.first().click();
await page.waitForTimeout(250);
ok("ticking one counts it", (await halves.first().getAttribute("aria-pressed")) === "true");
await halves.first().click();
await page.waitForTimeout(250);
ok("...and ticking it again takes it back",
  (await halves.first().getAttribute("aria-pressed")) === "false"
  && (await page.locator("[data-undo]").count()) === 0);
for (let i = 0; i < 12; i++) {
  const back = page.locator('[data-round="-1"]');
  if (await back.isDisabled()) break;
  await back.click();
  await page.waitForTimeout(90);
}
await page.waitForTimeout(300);

/* Scoring: a kill claims the whole bounty in one tap, the unit cannot
   be killed twice, and only its owner is charged the loss. */
await page.selectOption("#muster", "1000");
await page.waitForTimeout(400);
const firstKill = page.locator("[data-kill]").first();
const bounty = Number((await firstKill.textContent()).match(/(\d+)\s*$/)[1]);
/* data-kill is "who claims it | whose regiment | which one", so the
   test knows who should be charged without guessing. */
const [killer, killedOwner] = (await firstKill.getAttribute("data-kill")).split("|");
ok("a regiment is worth more than nothing", bounty > 0, String(bounty));
ok("the sheet offers somebody else's regiments, not its own",
  killer !== killedOwner, `${killer} claiming ${killedOwner}'s`);
await firstKill.click();
await page.waitForTimeout(300);
ok("the killed regiment is struck through",
  (await page.locator("[data-kill]").first().getAttribute("data-down")) === "1");
ok("...and still tappable, because the claim is yours to take back",
  !(await page.locator("[data-kill]").first().isDisabled()));
const scores = await page.locator("#scoring table").first().textContent();
ok("the bounty was claimed in full", scores.includes(String(bounty)),
  scores.replace(/\s+/g, " ").slice(0, 140));

/* Only one sheet is on screen now, so the victim's losses have to be
   looked at from the victim's phone. The host switch is how, and the
   point of the check is that the THIRD army mourns nothing. */
const lossOn = async (gid) => {
  await page.selectOption("#viewer", "__host__");
  await page.waitForTimeout(250);
  await page.selectOption("#actingAs", gid);
  await page.waitForTimeout(350);
  const m = (await page.locator("#scoring").textContent()).replace(/\s+/g, " ")
    .match(/has lost (\d+)/);
  return m ? Number(m[1]) : null;
};
const victim = killedOwner;
/* #viewer is always there; #actingAs only exists while the host is
   looking, which he is not at this point. */
const allGens = (await page.locator("#viewer option").evaluateAll((e) => e.map((o) => o.value)))
  .filter((v) => v !== "__host__");
const bystander = allGens.find((v) => v !== victim && v !== killer);
ok("there is a third army to be a bystander", !!bystander, allGens.join(", "));
ok("the regiment's owner is charged the loss", (await lossOn(victim)) === 1, `${victim}`);
ok("the third army is charged nothing", (await lossOn(bystander)) === 0, `${bystander}`);
await page.selectOption("#viewer", killer);
await page.waitForTimeout(350);
await page.locator("[data-undo]").first().click();
await page.waitForTimeout(300);
ok("undo puts the regiment back",
  !(await page.locator("[data-kill]").first().isDisabled()));
await page.selectOption("#sides", "2");
await page.waitForTimeout(300);

await page.locator("#sweep").click();
await page.waitForFunction(() => /scenarios/.test(document.querySelector("#sweepout").textContent),
  null, { timeout: 60000 });

const sweep = (await page.locator("#sweepout").textContent()).replace(/\s+/g, " ");
const n = Number(((sweep.match(/([\d,]+) scenarios/) || [])[1] || "0").replace(/,/g, ""));
ok("the sweep covered the whole campaign", n > 10000, `${n} scenarios`);
ok("every scenario the campaign can produce holds up",
  /none with a problem/.test(sweep),
  (sweep.match(/[\d,]+ with a problem[\s\S]{0,200}/) || [""])[0]);

/* The bounty table is checked against figures worked out on paper, so
   this is the one place the arithmetic is not grading itself. */
ok("every bounty matches the figure worked out on paper",
  /What a kill is worth[\s\S]{0,40}all \d+ hold/.test(sweep),
  (sweep.match(/What a kill is worth[\s\S]{0,120}/) || [""])[0]);

ok("no errors on the page", noise.length === 0, noise.slice(0, 2).join(" | "));

await browser.close();

if (fails.length) {
  console.log(`qa-bench: ${fails.length} FAILED`);
  fails.forEach((f) => console.log("  ✗ " + f));
  process.exit(1);
}
console.log(`qa-bench: ok — ${n.toLocaleString()} scenarios, ${checks} checks, all clean`);
