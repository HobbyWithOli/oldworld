import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const T = await import("./_t2.mjs");
const ride = (r) => { let t=T.newTourney("oli","x",r),g=0;
  while(!t.done && ++g<200){ const o=T.ploysFor(t.mine[t.j],t.jousts[t.j].crestGone.mine);
    t=T.resolvePass(t,o[Math.floor(Math.random()*o.length)].n);} return t; };
const apply=(r,o)=>r.map((k,i)=>{ if(o.knight!==i) return k;
  if(o.kind==="honour") return {...k,honours:[...(k.honours||[]),o.mark]};
  if(o.kind==="disgrace") return {...k,disgraces:[...(k.disgraces||[]),o.mark]};
  if(o.kind==="redeem") return {...k,disgraces:(k.disgraces||[]).filter((d,j,a)=>j!==a.lastIndexOf(o.mark))};
  return k;});
for (const N of [5, 8, 12]) {
  let H=0,D=0,net=[],clean=0,heavy=0;
  const RUNS=3000;
  for(let s=0;s<RUNS;s++){
    let r=[
  { id: "k1", name: "Calard",  honours: [], disgraces: [], unitId: "u1" },
  { id: "k2", name: "Girard",  honours: [], disgraces: [], unitId: "u2" },
  { id: "k3", name: "Foucaud", honours: [], disgraces: [], unitId: "u3" },
];
    for(let i=0;i<N;i++) r=apply(r,ride(r).outcome);
    const h=r.reduce((a,k)=>a+(k.honours||[]).length,0);
    const d=r.reduce((a,k)=>a+(k.disgraces||[]).length,0);
    H+=h; D+=d; net.push(h-d);
    if(d===0) clean++;
    if(d>=6) heavy++;
  }
  net.sort((a,b)=>a-b);
  const q=(p)=>net[Math.floor(p*net.length)];
  console.log(`after ${N} tourneys — avg honours ${(H/RUNS).toFixed(2)}, avg disgraces ${(D/RUNS).toFixed(2)}`);
  console.log(`   net honours-minus-disgraces: worst ${net[0]}, 25th ${q(.25)}, median ${q(.5)}, 75th ${q(.75)}, best ${net[net.length-1]}`);
  console.log(`   came away unmarked ${(100*clean/RUNS).toFixed(0)}% · six or more marks ${(100*heavy/RUNS).toFixed(0)}%`);
}
