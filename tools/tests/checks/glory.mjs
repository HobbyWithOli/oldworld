import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const isChaos =");
const b = Math.min(...['/* The rules of the campaign','/* The deployment map, drawn to scale'].map(m=>src.indexOf(m,a)).filter(i=>i>0));
fs.writeFileSync("./_g.mjs",
  "const d6=()=>1+Math.floor(Math.random()*6);const pick=xs=>xs[Math.floor(Math.random()*xs.length)];\n"
  + src.slice(a,b) + "\nexport { isChaos, PATRONS, patronOf, takeGift, gloryOf, chaosName };");
const G = await import("./_g.mjs");

console.log("faction match:", ["Chaos (Slaanesh)","Chaos (Khorne)","Warriors of Chaos","High Elves","Orcs & Goblins"].map(f=>`${f}=${G.isChaos({faction:f})}`).join("  "));
console.log("patrons:", ["Chaos (Slaanesh)","Chaos (Khorne)","Chaos (Nurgle)","Warriors of Chaos"].map(f=>`${f} → ${G.patronOf({faction:f}).path}`).join(" | "));
console.log();
// risk curve
for (let held=0; held<=5; held++){
  let doom=0; const N=60000;
  for(let i=0;i<N;i++) if(G.takeGift(held).doomed) doom++;
  console.log(`  bearing ${held}: taken ${(100*doom/N).toFixed(1)}% of the time`);
}
// how far a greedy champion gets vs one who stops at 3
const run = (stopAt) => {
  let held=0, husks=0;
  for(let offer=0; offer<12; offer++){
    if(held>=stopAt) continue;
    const r=G.takeGift(held);
    if(r.doomed){ held=0; husks++; } else held++;
  }
  return {held, husks};
};
for (const stop of [1,2,3,4,99]) {
  let h=0, k=0; const N=20000;
  for(let i=0;i<N;i++){ const r=run(stop); h+=r.held; k+=r.husks; }
  console.log(`  stopping at ${stop===99?"never":stop}: after 12 offers, ${(h/N).toFixed(2)} borne on average, ${(k/N).toFixed(2)} champions lost`);
}
