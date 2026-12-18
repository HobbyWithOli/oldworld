/* Handing one laptop round during the draft.

   The draft runs in a panel of its own, and the "You are playing as"
   switcher lived in the panel that shows every other round. So a group
   sharing a screen could start a campaign and then find no way to pass
   it to the next general to choose their ground. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qadraft";
const read = async () => {
  const raw = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof raw === "string" ? JSON.parse(raw) : raw;
};
const seed = async (state) => {
  const c = await read();
  Object.assign(c, state, { updatedAt: Date.now() });
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify(c)) });
};

const base = await read();
const G = base.generals.map((g) => g.id);
const nameOf = (id) => (base.generals.find((g) => g.id === id) || {}).name || id;

let bad = 0;
const ok = (what, cond, extra = "") => { if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`); };

/* A draft under way, nobody placed yet, and the second general to
   choose is not the one holding the laptop. */
await seed({ draft: { order: G, index: 0 }, capitals: {}, released: [],
             turn: { running: false, index: 0, reveal: null, battles: [], claims: {}, orders: {} } });

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1480, height: 1050 } });
const errs = []; let stage = "draft";
p.on("pageerror", (e) => errs.push(`${stage}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(`${stage}: ${m.text()}`); });

await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
if (await p.locator("text=Who's playing on this device?").count()) {
  await p.locator("button").filter({ hasText: /Bretonnia$/ }).first().click();
  await p.waitForTimeout(1300);
}
const body = async () => (await p.locator("body").innerText()).replace(/\s+/g, " ");
let t = await body();

ok("the draft is running", /to choose|is choosing/.test(t), (t.match(/\w+ (?:to choose|is choosing)/) || ["none"])[0]);
ok("the device says who it belongs to", /You are playing as|Who is on this device/.test(t));

/* The host may switch freely; that is how the laptop goes round. */
const seat = (name) => p.locator("button").filter({ hasText: new RegExp(`^${name}$`) });
ok("every general can be picked up", await seat(nameOf(G[1])).count() > 0, nameOf(G[1]));

stage = "handing it on";
await seat(nameOf(G[1])).first().click();
await p.waitForTimeout(1400);
t = await body();
ok("the laptop changes hands without leaving the draft",
   /to choose|is choosing/.test(t), (t.match(/\w+ (?:to choose|is choosing)/) || ["none"])[0]);
/* The label's own parent, not the first div whose text happens to
   begin with it — that was the whole draft panel. */
const who = await p.evaluate(() => {
  const lab = [...document.querySelectorAll("div")]
    .find((n) => n.children.length === 0 && /^You are playing as/.test((n.textContent || "").trim()));
  return lab && lab.parentElement ? lab.parentElement.innerText.replace(/\s+/g, " ") : "(no switcher)";
});
ok("...and says so", who.includes(nameOf(G[1])), who.slice(0, 70));

stage = "picking ground";
/* And the general now holding it is the one the app will let place. */
await seat(nameOf(G[0])).first().click();
await p.waitForTimeout(1200);
ok("handing it back works too", (await body()).includes(nameOf(G[0])));

/* ---- and the lock it relaxes is still there the rest of the time ----
   Orders are given in secret once the campaign proper starts, so a
   device that has picked a name keeps it. Relaxing that for the draft
   must not relax it here. */
stage = "after the draft";
await seat(nameOf(G[1])).first().click();          // the laptop is Josh's
await p.waitForTimeout(1200);
await seed({ draft: null });
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForTimeout(2800);
t = await body();
ok("a general who has picked keeps the seat", /not you\?/.test(t));
ok("...and is not offered the others", await seat(nameOf(G[3])).count() === 0, nameOf(G[3]));
ok("...with a way out that does not need the host", /not you\?/.test(t));

ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nthe draft: all good");
process.exit(bad ? 1 : 0);
