/* The seasonal surround.

   A frame, a wash, an engraving in the sea, and a herald when the
   season turns. There is deliberately no drifting weather: snow
   falling over a map somebody is reading moves in the corner of the
   eye all evening and never looked like an engraving.

   The herald is the part worth testing hardest. It must not fire
   when somebody merely opens the page — the map shows round one for
   a moment before the saved campaign arrives, and heralding that
   would announce a change of season to everyone who happened to
   load in the middle of winter. */
import { chromium } from "playwright";
import { isBrowserNoise } from "./_noise.mjs";

const DB = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns";
const CODE = process.env.QA_CODE || "qaseason";

const read = async () => {
  const r = await (await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`)).json();
  return typeof r === "string" ? JSON.parse(r) : r;
};
const setRound = async (round) => {
  const c = await read();
  const g = c.generals.map((x) => x.id);
  Object.assign(c, {
    round,
    capitals: { [g[0]]: "t-lyonesse" }, ownership: { "t-lyonesse": g[0] },
    armies: { [g[0]]: "t-lyonesse" },
    turn: { running: false, reveal: null, orders: {}, battles: [], claims: {} },
    effects: {}, idle: {}, updatedAt: Date.now(),
  });
  await fetch(`${DB}/${CODE}/oldworld-campaign-v3.json`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(JSON.stringify(c)),
  });
};

let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};

const SEASONS = [
  /* art: the engraving in the sea beside the compass. Summer has none
     — its sun went into the frame, and two suns on one chart is one
     sun too many. frame: the border the season carries. */
  { round: 2,  name: "Spring", edge: "#5f8c49", art: "ships",    frame: "frame-spring" },
  { round: 5,  name: "Summer", edge: "#b8891a", art: null,       frame: "frame-summer" },
  { round: 8,  name: "Autumn", edge: "#9c4f14", art: "serpent",  frame: "frame-autumn" },
  { round: 11, name: "Winter", edge: "#6f9ec4", art: "icebound", frame: "frame-winter" },
];

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 980, height: 1250 } });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => { if (m.type() === "error" && !isBrowserNoise(m.text())) errs.push(m.text()); });

const look = () => p.evaluate(() => {
  const fr = document.querySelector('mask#season-frame image');
  const paint = document.querySelector("rect[mask='url(#season-frame)']");
  const wash = [...document.querySelectorAll("div")]
    .find((d) => /rgba\(/.test(d.style.backgroundColor || "") &&
                 d.className.includes("absolute inset-0"));
  return {
    weather: document.querySelectorAll(".wx-fall, .wx-rise").length,
    /* The season's border: which plate, what colour it is painted,
       whether it is inside the map's own svg so it belongs to the
       chart rather than to the window, and that it covers the board. */
    frame: fr ? (fr.getAttribute("href") || "").replace(/^art\//, "").replace(/\.png$/, "") : null,
    frameFill: paint ? paint.getAttribute("fill") : null,
    frameInMap: fr ? !!fr.closest('svg[viewBox="0 0 677 765"]') : false,
    frameBox: paint ? `${paint.getAttribute("width")}x${paint.getAttribute("height")}` : null,
    /* The old surround: a rule, a glow and four corner marks. All of
       it went when the borders came in; only the wash should remain. */
    insetShadows: [...document.querySelectorAll("div")]
      .filter((d) => (d.style.boxShadow || "").includes("inset")).length,
    washColour: wash ? wash.style.backgroundColor : "",
    surroundClickThrough: wash ? getComputedStyle(wash.parentElement).pointerEvents === "none" : false,
    paper: (() => {
      const layers = [...document.querySelectorAll(
        ".paper-grain, .paper-mottle, .paper-folds, .paper-vignette")];
      const blends = layers.map((n) => getComputedStyle(n).mixBlendMode);
      const svg = document.querySelector('svg[viewBox="0 0 677 765"]');
      const makesContext = (n) => {
        const c = getComputedStyle(n);
        return c.zIndex !== "auto" || c.isolation === "isolate" ||
               c.mixBlendMode !== "normal" || +c.opacity < 1 ||
               c.transform !== "none" || c.filter !== "none" ||
               c.perspective !== "none" || c.contain.includes("paint");
      };
      let trappedBy = null, reaches = false;
      if (layers.length && svg) {
        let n = layers[0].parentElement;
        while (n && n !== document.body) {
          if (makesContext(n)) {
            reaches = n.contains(svg);
            if (!reaches) trappedBy = `${n.tagName.toLowerCase()}.${n.className}`.slice(0, 50);
            break;
          }
          n = n.parentElement;
        }
        if (!n || n === document.body) reaches = true;   // no context at all
      }
      return { layers: layers.length, blends: blends.join(","),
               allMultiply: blends.length > 0 && blends.every((b) => b === "multiply"),
               reaches, trappedBy };
    })(),
    /* The engravings in the sea: which are drawn, and whether they
       are inside the map's own svg so they pan with the country. */
    chart: [...document.querySelectorAll('mask[id^="chart-"] image')]
      .map((n) => (n.getAttribute("href") || "").replace(/^art\//, "").replace(/\.png$/, "")),
    chartInMap: [...document.querySelectorAll('mask[id^="chart-"]')]
      .every((n) => !!n.closest("svg")),
    painted: [...document.querySelectorAll("rect[mask^='url(#chart-']")].length,
  };
});

for (const s of SEASONS) {
  await setRound(s.round);
  if (!p.url().includes(CODE)) await p.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
  else await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForTimeout(2600);
  const skip = p.locator("text=Not playing").first();
  if (await skip.count()) { await skip.click(); await p.waitForTimeout(800); }

  const t = await p.innerText("body");
  ok(`${s.name}: the round reads as ${s.name.toLowerCase()}`,
     new RegExp(s.name.toLowerCase()).test(t));

  const a = await look();
  ok(`${s.name}: no weather drifts over the map`, a.weather === 0, `${a.weather} grains`);
  ok(`${s.name}: carries its own border`, a.frame === s.frame, String(a.frame));
  ok(`${s.name}: painted in the season's colour`, a.frameFill === s.edge, String(a.frameFill));
  ok(`${s.name}: the border belongs to the chart, not the window`, a.frameInMap);
  ok(`${s.name}: and is laid over the whole board`, a.frameBox === "677x765", String(a.frameBox));
  ok(`${s.name}: the old rule, glow and corner marks are gone`, a.insetShadows === 0,
     `${a.insetShadows} inset shadows`);
  ok(`${s.name}: the wash remains`, /rgba\(/.test(a.washColour), a.washColour);
  ok(`${s.name}: the map is printed on paper`, a.paper.layers === 4, `${a.paper.layers} layers`);
  ok(`${s.name}: …every layer of which takes light away`, a.paper.allMultiply, a.paper.blends);
  /* The one that matters, and the one that cannot be seen by reading
     the markup: multiply only reaches what is painted beneath it in
     the SAME stacking context. Put these inside anything with a
     z-index and they blend with that thing's empty backdrop instead,
     and four near-white images quietly paint over the whole country.
     So: the nearest ancestor that makes a stacking context must be
     one that holds the map as well. */
  ok(`${s.name}: …and the paper reaches the map it is under`, a.paper.reaches,
     a.paper.trappedBy || "");
  ok(`${s.name}: the surround cannot be clicked`, a.surroundClickThrough);

  /* The chart's furniture: a compass always, and the season's own
     engraving beside it, both painted through their masks. */
  ok(`${s.name}: the chart carries a compass rose`, a.chart.includes("compass"), a.chart.join(", "));
  if (s.art) {
    ok(`${s.name}: and the season's own engraving`, a.chart.includes(s.art), a.chart.join(", "));
  } else {
    ok(`${s.name}: and nothing in the sea but the compass`, a.chart.length === 1, a.chart.join(", "));
  }
  ok(`${s.name}: and no other season's`,
     a.chart.filter((x) => ["ships", "sun", "serpent", "icebound"].includes(x)).length ===
       (s.art ? 1 : 0),
     a.chart.join(", "));
  /* Engravings belong at sea. The border is allowed to run over
     them — that is what a chart looks like — but a sea serpent lying
     across Tilea is not, and that is exactly what happened when they
     were nudged inward to dodge a frame. */
  const aground = await p.evaluate(() => {
    const svg = document.querySelector('svg[viewBox="0 0 677 765"]');
    if (!svg) return ["no map"];
    const land = [...svg.querySelectorAll("path")].filter((n) => {
      const f = n.getAttribute("fill");
      return f && f !== "none" && typeof n.isPointInFill === "function";
    });
    const onLand = (x, y) => {
      const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
      return land.some((n) => { try { return n.isPointInFill(pt); } catch { return false; } });
    };
    const bad = [];
    for (const r of svg.querySelectorAll("rect[mask^='url(#chart-']")) {
      const x = +r.getAttribute("x"), y = +r.getAttribute("y");
      const w = +r.getAttribute("width"), h = +r.getAttribute("height");
      /* The whole plate, not just its middle: the placements that put
         the serpent across Tilea all had their centres safely at sea
         and ran aground with everything else. */
      let on = 0, n = 0;
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
        n++;
        if (onLand(x + (w * i) / 6, y + (h * j) / 6)) on++;
      }
      const frac = on / n;
      if (frac > 0.05) {
        bad.push(`${Math.round(x + w / 2)},${Math.round(y + h / 2)} is ${Math.round(frac * 100)}% aground`);
      }
    }
    return bad;
  });
  ok(`${s.name}: no engraving has run aground`, aground.length === 0, aground.join("; "));
  ok(`${s.name}: every engraving is painted`, a.painted === a.chart.length,
     `${a.painted} painted of ${a.chart.length}`);
  ok(`${s.name}: the engravings live in the map, so they pan with it`, a.chartInMap);

}

// --- the herald ------------------------------------------------------
// It must stay quiet on arrival and speak exactly once when the
// season turns under somebody who is already looking.
const quiet = await b.newPage({ viewport: { width: 980, height: 1250 } });
await setRound(8);                                   // autumn
await quiet.goto(`http://localhost:8903/#${CODE}`, { waitUntil: "domcontentloaded" });
await quiet.waitForTimeout(3200);
const sk = quiet.locator("text=Not playing").first();
if (await sk.count()) { await sk.click(); await quiet.waitForTimeout(1200); }
ok("the herald stays quiet when you merely open the map",
   (await quiet.locator(".season-herald").count()) === 0);

await setRound(9);                                   // still autumn
await quiet.waitForTimeout(2200);
ok("…and when the round turns inside a season",
   (await quiet.locator(".season-herald").count()) === 0);

await setRound(11);                                  // winter
/* Wait for it rather than sample at a guessed moment. The write has
   to reach the client, and the cartouche now follows the sweep rather
   than arriving with it, so there is no fixed time at which to look. */
const up = await quiet.locator(".season-herald").first()
  .waitFor({ state: "attached", timeout: 15000 }).then(() => true).catch(() => false);
ok("it speaks when the season turns", up);
if (up) {
  const said = (await quiet.locator(".season-herald").innerText()).replace(/\n/g, " ");
  ok("…naming the season and the month", /Winter/.test(said) && /Vorhexen/.test(said), said);
  ok("…and cannot be clicked",
     await quiet.evaluate(() =>
       getComputedStyle(document.querySelector(".season-herald")).pointerEvents === "none"));
}
const gone = await quiet.locator(".season-herald").first()
  .waitFor({ state: "detached", timeout: 12000 }).then(() => true).catch(() => false);
ok("and then it goes away", gone);

const frameStill = await quiet.evaluate(() =>
  !!document.querySelector("rect[mask='url(#season-frame)']"));
ok("the border stays after the herald has gone", frameStill);
await quiet.close();

await b.close();
if (errs.length) { console.log("\npage errors:\n" + errs.join("\n")); bad += errs.length; }
console.log(bad ? `\n${bad} FAILED` : "\nseasonal surround: all good");
process.exit(bad ? 1 : 0);
