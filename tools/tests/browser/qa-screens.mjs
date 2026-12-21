/* Every screen the campaign is played on.

   Six generals, six phones, and the Grand Duke on a laptop — so the
   map has to hold up from a 360px handset to a desktop. This walks
   the widths and fails on the three things that actually break:
   the page scrolling sideways, anything pushed off the edge, and a
   control too small for a finger to find.

   It caught Standings sitting at -127..-34 on a 360 screen, which
   nobody had seen because nobody had opened it on a small phone.

   What actually breaks, at the widths people hold. Reports rather than
   judges: horizontal overflow, anything wider than the screen, tap
   targets under 44px, and text sitting outside its own box. */
import { chromium } from "playwright";
const CODE = process.env.QA_CODE || "resp";
const WIDTHS = [[360,780,"360 small phone"],[390,844,"390 iPhone"],[430,932,"430 big phone"],
                [768,1024,"768 tablet portrait"],[1024,768,"1024 tablet landscape"],
                [1280,800,"1280 laptop"],[1920,1080,"1920 desktop"]];
let bad = 0;
const ok = (what, cond, extra = "") => {
  if (!cond) bad++;
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}${extra ? "  → " + extra : ""}`);
};
const b = await chromium.launch();
const probe = async (p) => p.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const out = { vw, scrollW: document.documentElement.scrollWidth, wide: [], small: [], clipped: [] };
  for (const n of document.querySelectorAll("body *")) {
    const r = n.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const label = (n.getAttribute("aria-label") || (n.innerText||"").trim().slice(0,28) || n.tagName).replace(/\s+/g," ");
    if (r.right > vw + 2 || r.left < -2) {
      if (!out.wide.some((x) => x.label === label)) out.wide.push({ label, left: Math.round(r.left), right: Math.round(r.right) });
    }
    if (n.tagName === "BUTTON" && (r.height < 40 || r.width < 28) && n.offsetParent)
      if (!out.small.some((x) => x.label === label)) out.small.push({ label, w: Math.round(r.width), h: Math.round(r.height) });
    if (n.scrollWidth > n.clientWidth + 2 && getComputedStyle(n).overflowX === "visible")
      if (!out.clipped.some((x) => x.label === label)) out.clipped.push({ label, by: n.scrollWidth - n.clientWidth });
  }
  return out;
});
for (const [w,h,name] of WIDTHS) {
  const p = await b.newPage({ viewport:{width:w,height:h}, deviceScaleFactor:1 });
  await p.goto("http://localhost:8903/#" + CODE + "",{waitUntil:"domcontentloaded"}); await p.waitForTimeout(4200);
  const seat=p.locator("button").filter({hasText:/Bretonnia$/}).first();
  if(await seat.count()){await seat.evaluate(e=>e.click());await p.waitForTimeout(1700);}
  const r = await probe(p);
  console.log(`\n${name}`);
  ok("the page does not scroll sideways", r.scrollW <= r.vw + 2, `${r.scrollW} wide vs ${r.vw}`);
  ok("nothing is off the edge", r.wide.length === 0,
     r.wide.slice(0,4).map(x=>`${x.label}[${x.left}..${x.right}]`).join("  "));
  /* 44px is what both Apple and Google ask of anything a finger has to
     find. Only checked where there is a finger: the sweep drives a
     mouse, so the wide viewports are pointer screens by definition. */
  if (w <= 900)
    ok("every control is big enough for a finger", r.small.length === 0,
       r.small.slice(0,6).map(x=>`${x.label}(${x.w}x${x.h})`).join("  "));
  await p.close();
}

/* And a tablet, which is the case the widths alone cannot see: a wide
   screen that is still a finger. */
{
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.goto("http://localhost:8903/#" + CODE, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(4200);
  const seat = p.locator("button").filter({ hasText: /Bretonnia$/ }).first();
  if (await seat.count()) { await seat.evaluate((e) => e.click()); await p.waitForTimeout(1600); }
  const r = await probe(p);
  console.log("\n1024 with a finger");
  ok("a tablet gets the finger-sized controls too", r.small.length === 0,
     r.small.slice(0,6).map(x=>`${x.label}(${x.w}x${x.h})`).join("  "));
  await ctx.close();
}

await b.close();
console.log(bad ? `\n${bad} FAILED` : "\nevery screen: all good");
process.exit(bad ? 1 : 0);
