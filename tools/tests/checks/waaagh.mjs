import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const isGreenskin =");
const b = Math.min(...['/* The rules of the campaign','/* The deployment map, drawn to scale'].map(m=>src.indexOf(m,a)).filter(i=>i>0));
// d6/pick live further up
const pre = "const d6=()=>1+Math.floor(Math.random()*6);const pick=xs=>xs[Math.floor(Math.random()*xs.length)];\n";
fs.writeFileSync("./_w.mjs", pre + src.slice(a,b) +
  "\nexport { isGreenskin, WAAAGH_TIERS, WAAAGH_MAX, tierIndex, settleChallenge, CHALLENGE_AFTER, CHALLENGE_FROM_SIZE, DEPOSED_SIZE, SEND_OFF_COST, orcName };");
const W = await import("./_w.mjs");

console.log("faction match:", ["Orcs & Goblins","Orc and Goblin Tribes","Greenskins","High Elves"].map(f=>`${f}=${W.isGreenskin({faction:f})}`).join("  "));
console.log("tiers:");
for (const s of [0,2,3,5,6,8,9,11,12,14]) console.log(`  size ${String(s).padStart(2)} → ${W.WAAAGH_TIERS[W.tierIndex(s)].name}`);

// odds of keeping the job at each size, restless 2
console.log("\nkeeping the job when you let him have a go (restless 2):");
for (const s of [3,6,9,12]) {
  let kept=0; for(let i=0;i<20000;i++) if(W.settleChallenge(s,2,true).kept) kept++;
  console.log(`  size ${String(s).padStart(2)} (${W.WAAAGH_TIERS[W.tierIndex(s)].name}): ${(100*kept/20000).toFixed(0)}%`);
}
console.log("\nand when the lads have been idle longer (size 9):");
for (const r of [2,3,4,5]) {
  let kept=0; for(let i=0;i<20000;i++) if(W.settleChallenge(9,r,true).kept) kept++;
  console.log(`  ${r} rounds idle: ${(100*kept/20000).toFixed(0)}%`);
}
// invariants
let bad=[];
for(let i=0;i<20000;i++){
  const s=Math.floor(Math.random()*15), r=2+Math.floor(Math.random()*4);
  for (const f of [true,false]) {
    const o=W.settleChallenge(s,r,f);
    if(o.size<0||o.size>W.WAAAGH_MAX) bad.push("size out of range");
    if(!f && !o.kept) bad.push("sending him off lost the job");
    if(!f && o.size !== Math.max(0,s-W.SEND_OFF_COST)) bad.push("send-off cost wrong");
    if(f && !o.kept && o.size!==W.DEPOSED_SIZE) bad.push("deposed size wrong");
    if(f && o.kept && o.size!==Math.min(W.WAAAGH_MAX,s+1)) bad.push("win growth wrong");
  }
}
console.log("\nproblems:", bad.length?[...new Set(bad)]:"none");
process.exit(bad.length?1:0);
