/* The turn of the season: the sweep, the cartouche and the cue.

   Audio cannot be heard from here, so the context is replaced before
   the app loads with one that records what was asked of it. That is
   enough to prove the cue is built, is built only on a change, and is
   silent when the sound is off. */
import { chromium } from "playwright";
const CODE = process.env.QA_CODE || "qawipe";
const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const U = `${DB}/${CODE}/oldworld-campaign-v3.json`;
let bad = 0;
const ok = (w, c, x = "") => { if (!c) bad++; console.log(`${c ? "ok  " : "FAIL"}  ${w}${x ? "  \u2192 " + x : ""}`); };
const setRound = async (n) => {
  const r = await (await fetch(U)).json();
  const c = typeof r === "string" ? JSON.parse(r) : r;
  c.round = n; c.updatedAt = Date.now();
  /* This file is about the turn of the season and nothing else, and
     what it mostly asserts is silence. A copy of a campaign that is
     actually being played arrives with a reveal waiting and battles
     to settle, and the map announces those the moment it opens — so
     "does not sound" failed on a campaign in perfect health. Start
     every round from a quiet board. */
  c.turn = { running: false, index: 0, orders: {}, reveal: null, battles: [], claims: {} };
  await fetch(U, { method: "PUT", headers: { "Content-Type": "application/json" },
                   body: JSON.stringify(JSON.stringify(c)) });
};

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1100, height: 1180 }, deviceScaleFactor: 1 });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));

await p.addInitScript(() => {
  window.__audio = { contexts: 0, osc: 0, gains: 0, wave: 0, periodic: 0, room: 0, scrape: 0, started: [] };
  class FakeCtx {
    constructor() { window.__audio.contexts++; this.state = "running"; this.currentTime = 0;
                    this.destination = { connect() {} }; }
    resume() { this.state = "running"; return Promise.resolve(); }
    createOscillator() {
      window.__audio.osc++;
      const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {},
                             linearRampToValueAtTime() {} });
      const node = {
        type: "",
        frequency: { setValueAtTime(v) { node._f = v; },
                     exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
        detune: param(),
        setPeriodicWave(w) { window.__audio.wave++; node._w = w; },
        connect: (d) => d,
        start: (t) => window.__audio.started.push([node._f, t]),
        stop() {},
      };
      return node;
    }
    createGain() {
      window.__audio.gains++;
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {},
                       linearRampToValueAtTime() {} },
               connect: (d) => d };
    }
    createBiquadFilter() {
      /* a real one has gain too, for the peaking shapes */
      const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {},
                             linearRampToValueAtTime() {} });
      return { type: "", frequency: param(), Q: param(), detune: param(), gain: param(),
               connect: (d) => d };
    }
    createPeriodicWave() { window.__audio.periodic++; return { periodic: true }; }
    createConvolver() { window.__audio.room++; return { buffer: null, connect: (d) => d }; }
    createBuffer(ch, n, rate) {
      const data = new Float32Array(n);
      return { length: n, sampleRate: rate, numberOfChannels: ch,
               getChannelData: () => data };
    }
    createBufferSource() {
      window.__audio.scrape++;
      return { buffer: null, connect: (d) => d, start() {}, stop() {} };
    }
    get sampleRate() { return 44100; }
  }
  window.AudioContext = FakeCtx;
  window.webkitAudioContext = FakeCtx;
});

const load = async () => {
  await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(3000);
  const skip = p.locator("text=Not playing").first();
  if (await skip.count()) { await skip.click(); await p.waitForTimeout(1200); }
  else await p.mouse.click(8, 8);         // a gesture, so the audio may wake
};

// --- arrive in autumn: no change, so nothing should happen ----------
await setRound(8);
await load();
await p.waitForTimeout(1600);
ok("opening the map does not sweep", (await p.locator(".season-wipe-wash").count()) === 0);
ok("…and does not sound", await p.evaluate(() => window.__audio.osc === 0),
   await p.evaluate(() => String(window.__audio.osc)));

// --- a round inside the same season --------------------------------
await setRound(9);
await p.waitForTimeout(2200);
ok("a round inside a season does not sweep", (await p.locator(".season-wipe-wash").count()) === 0);
ok("…and does not sound", await p.evaluate(() => window.__audio.osc === 0));

// --- the season turns ------------------------------------------------
await setRound(11);
/* Wait for the sweep rather than sampling at a guessed moment: the
   write has to reach the client before anything can happen, and how
   long that takes is not ours to decide. */
const swept = await p.locator(".season-wipe-edge").first()
  .waitFor({ state: "attached", timeout: 12000 }).then(() => true).catch(() => false);
/* Read everything about the sweep in one go. It is on screen for well
   under a second, so a second round trip to the page is a second
   chance for it to have gone. */
const style = await p.evaluate(() => {
  const w = document.querySelector(".season-wipe-wash");
  const e = document.querySelector(".season-wipe-edge");
  if (!w || !e) return { gone: true, wash: 0, edge: 0 };
  const cw = getComputedStyle(w), ce = getComputedStyle(e);
  return {
    wash: document.querySelectorAll(".season-wipe-wash").length,
    edge: document.querySelectorAll(".season-wipe-edge").length,
    colour: w.style.getPropertyValue("--a"), anim: cw.animationName,
    blend: ce.mixBlendMode, clicks: getComputedStyle(w.parentElement).pointerEvents,
    dir: cw.backgroundImage.includes("135deg"),
    /* how much of the diagonal the light covers */
    band: (() => {
      const m = [...ce.backgroundImage.matchAll(/([\d.]+)%/g)].map((x) => +x[1]);
      return m.length >= 2 ? Math.max(...m) - Math.min(...m) : null;
    })(),
  };
});
ok("the season turning sweeps the map", swept && style.wash === 1 && style.edge === 1,
   `${style.wash} wash, ${style.edge} edge`);
ok("…and the light is a light, not a bar", style.band !== null && style.band <= 10,
   `${style.band}% of the diagonal`);
ok("the sweep is in winter's colour", style.colour === "#6f9ec4", style.colour);
ok("…and is actually animating", style.anim === "wipe-sweep", style.anim);
ok("…travels on the diagonal from the north west", style.dir);
ok("…the light burns rather than paints", style.blend === "screen", style.blend);
ok("…and nothing of it can be clicked", style.clicks === "none", style.clicks);

// the cue
const heard = await p.evaluate(() => window.__audio.osc);
ok("the season turning sounds its cue", heard > 0, `${heard} voices`);
const voices = await p.evaluate(() => window.__audio.started.map((x) => Math.round(x[0])));
ok("…built from a figure, not one note", new Set(voices).size >= 4, voices.join(" "));
const made = await p.evaluate(() => ({ p: window.__audio.periodic, w: window.__audio.wave }));
ok("…on instruments built from harmonic recipes", made.p >= 3 && made.w > 0,
   `${made.p} waveshapes, ${made.w} voices set to one`);
const real = await p.evaluate(() => ({ room: window.__audio.room, scrape: window.__audio.scrape }));
ok("…sounded in a room rather than a vacuum", real.room > 0, `${real.room} convolvers`);
ok("…and every note begins with the pluck, not out of silence",
   real.scrape >= 4, `${real.scrape} attacks`);
ok("…over a drone a fifth apart",
   (() => { const v = [...new Set(voices)].sort((a, b) => a - b);
            return v.some((x) => v.some((y) => Math.abs(y / x - 1.5) < 0.02)); })(),
   voices.join(" "));

// a filmstrip of the sweep crossing
const shots = [];
for (let i = 0; i < 5; i++) {
  shots.push(`/tmp/wipe-${i}.png`);
  await p.screenshot({ path: shots[i] });
  await p.waitForTimeout(260);
}
// the cartouche follows the light
await p.waitForTimeout(400);
ok("the cartouche follows the light", (await p.locator(".season-herald").count()) === 1);
await p.screenshot({ path: "/tmp/wipe-5.png" });
await p.waitForTimeout(1200);
ok("…and the sweep has gone by then", (await p.locator(".season-wipe-wash").count()) === 0);
await p.waitForTimeout(4200);
ok("and the cartouche goes too", (await p.locator(".season-herald").count()) === 0);

// --- silenced -------------------------------------------------------
await p.evaluate(() => { window.localStorage.setItem("oldworld-sound", "off");
                         window.__audio.osc = 0; });
await setRound(2);                                  // spring: a change
await p.waitForTimeout(2600);
ok("with the sound off the season still sweeps",
   (await p.locator(".season-herald").count()) + (await p.locator(".season-wipe-wash").count()) > 0);
ok("…but says nothing", await p.evaluate(() => window.__audio.osc === 0),
   await p.evaluate(() => String(window.__audio.osc)));

// --- the toggle is reachable on a phone too --------------------------
const ph = await b.newPage({ viewport: { width: 390, height: 844 } });
await ph.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
await ph.waitForTimeout(3000);
const sk = ph.locator("text=Not playing").first();
if (await sk.count()) {
  await sk.evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await ph.waitForTimeout(1200);
}
/* open the season fold, which is where the phone's toggle lives */
const fold = ph.locator("button").filter({ hasText: /Plough-Tide|Fore-Mystery|Brew-Month|Fore-Witching/ }).first();
if (await fold.count()) {
  await fold.evaluate((n) => n.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await ph.waitForTimeout(700);
}
const phoneToggle = await ph.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => /Sound (on|off)/.test(x.innerText));
  if (!b) return { found: false };
  const r = b.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + 6, r.top + r.height / 2);
  return { found: true, inView: r.left >= 0 && r.right <= window.innerWidth && r.width > 0,
           reachable: !!hit && (hit === b || b.contains(hit)), text: b.innerText.slice(0, 30) };
});
ok("a phone can reach the sound toggle", phoneToggle.found && phoneToggle.inView &&
   phoneToggle.reachable, JSON.stringify(phoneToggle));
await ph.close();

await b.close();
if (errs.length) { console.log("\npage errors:"); errs.forEach((e) => console.log("  " + e)); }
console.log(bad || errs.length ? `\n${bad + errs.length} FAILED` : "\nthe turn of the season: all good");
process.exit(bad || errs.length ? 1 : 0);
