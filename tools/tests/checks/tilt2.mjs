import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const isBretonnian =");
const b = Math.min(...['/* The rules of the campaign','/* The deployment map, drawn to scale'].map(m=>src.indexOf(m,a)).filter(i=>i>0));
fs.writeFileSync("./_t2.mjs", src.slice(a,b) +
  "\nexport { newTourney, resolvePass, ploysFor, HONOURS, DISGRACES, HONOUR_CAP, DISGRACE_CAP, ensureRetinue };");
const T = await import("./_t2.mjs");

const ride = (retinue) => {
  let t = T.newTourney("oli","t-lyonesse",retinue), guard=0;
  while(!t.done && ++guard<200){
    const open = T.ploysFor(t.mine[t.j], t.jousts[t.j].crestGone.mine);
    t = T.resolvePass(t, open[Math.floor(Math.random()*open.length)].n);
  }
  return t;
};
// apply outcome the way endTourney does
const apply = (roster, o) => roster.map((k,i)=>{
  if(o.knight!==i) return k;
  if(o.kind==="honour") return {...k, honours:[...(k.honours||[]), o.mark]};
  if(o.kind==="disgrace") return {...k, disgraces:[...(k.disgraces||[]), o.mark]};
  if(o.kind==="redeem") return {...k, disgraces:(k.disgraces||[]).filter((d,j,arr)=>j!==arr.lastIndexOf(o.mark))};
  return k;
});

// run a long campaign on one persistent retinue
let roster = [
  { id: "k1", name: "Calard",  honours: [], disgraces: [], unitId: "u1" },
  { id: "k2", name: "Girard",  honours: [], disgraces: [], unitId: "u2" },
  { id: "k3", name: "Foucaud", honours: [], disgraces: [], unitId: "u3" },
];
const kinds = {honour:0,disgrace:0,redeem:0,none:0};
let bad=[];
for(let i=0;i<300;i++){
  const t = ride(roster);
  const o = t.outcome;
  kinds[o.kind]++;
  if(o.kind==="redeem" && !(roster[o.knight].disgraces||[]).includes(o.mark)) bad.push("redeemed a mark not held");
  if(o.kind==="honour" && (roster[o.knight].honours||[]).length>=T.HONOUR_CAP) bad.push("honoured past the cap");
  roster = apply(roster, o);
  for(const k of roster){
    if((k.honours||[]).length>T.HONOUR_CAP) bad.push("over cap");
    if((k.honours||[]).some(h=>h<1||h>T.HONOURS.length)) bad.push("bad honour id");
    if((k.disgraces||[]).some(d=>d<1||d>T.DISGRACES.length)) bad.push("bad disgrace id");
    if((k.disgraces||[]).length>T.DISGRACE_CAP) bad.push("over disgrace cap");
  }
  // names must survive
  if(roster.length!==3) bad.push("roster size changed");
}
console.log("outcomes over 300 tourneys:", kinds);
console.log("final retinue:");
for(const k of roster) console.log(`  ${k.name} — ${(k.honours||[]).length} honours, ${(k.disgraces||[]).length} disgraces`);
console.log("problems:", bad.length ? [...new Set(bad)] : "none");
// redemption actually clears
let r2 = [{id:"a",name:"A",honours:[],disgraces:[3],unitId:"u1"},{id:"b",name:"B",honours:[],disgraces:[],unitId:"u2"},{id:"c",name:"C",honours:[],disgraces:[],unitId:"u3"}];
let cleared=false;
for(let i=0;i<400 && !cleared;i++){
  const t = ride(r2);
  if(t.outcome.kind==="redeem"){ const n=apply(r2,t.outcome); cleared = n[t.outcome.knight].disgraces.length===0; }
}
console.log("a win can clear a disgrace:", cleared);
process.exit(bad.length?1:0);
