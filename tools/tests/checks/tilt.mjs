import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");
const a = src.indexOf("const isBretonnian =");
const b = Math.min(...['/* The rules of the campaign','/* The deployment map, drawn to scale'].map(m=>src.indexOf(m,a)).filter(i=>i>0));
fs.writeFileSync("./_t.mjs", src.slice(a,b) +
  "\nexport { newTourney, resolvePass, ploysFor, PLOYS, VIRTUES, makeKnight, strike };");
const T = await import("./_t.mjs");

const THREE = [
  { id: "k1", name: "Calard", honours: [], disgraces: [], unitId: "u1" },
  { id: "k2", name: "Girard", honours: [], disgraces: [], unitId: "u2" },
  { id: "k3", name: "Foucaud", honours: [], disgraces: [], unitId: "u3" },
];


// 1) play 2000 tourneys to completion, checking invariants
let res = { win:0, draw:0, loss:0 }, passes=[], bad=[];
for (let i=0;i<2000;i++){
  let t = T.newTourney("oli","t-lyonesse",THREE);
  let guard=0;
  while(!t.done){
    if(++guard>200){ bad.push("runaway"); break; }
    const k = t.mine[t.j];
    const open = T.ploysFor(k, t.jousts[t.j].crestGone.mine);
    if(!open.length){ bad.push("no ploys available"); break; }
    t = T.resolvePass(t, open[Math.floor(Math.random()*open.length)].n);
  }
  if(!t.done) continue;
  res[t.result]++;
  passes.push(t.log.filter(l=>l.startsWith("Pass ")).length);
  if(t.jousts.some(j=>!j.done)) bad.push("joust left unfinished");
  /* favours belong to each knight, not to the tourney — the earlier
     assertion here read t.favours, which never existed, so it failed
     on every run regardless of the app. Starting favours are checked
     against makeKnight below. */
  for(const k of [...t.mine,...t.theirs]) if(k.favours<0 || k.favours>4) bad.push("favours out of range "+k.favours);
  for(const j of t.jousts){
    const {mine,theirs}=j.lances;
    if(j.winner==="mine" && mine<theirs && !t.theirs.some(x=>x.out)) bad.push("won on fewer lances without an unhorsing");
  }
}
console.log("results over 2000 tourneys:", res);
console.log("avg passes per tourney:", (passes.reduce((a,b)=>a+b,0)/passes.length).toFixed(1),
            " min", Math.min(...passes), " max", Math.max(...passes));
console.log("problems:", bad.length ? [...new Set(bad)] : "none");

// 2) Purity may never swipe or dodge
let purityOk = true;
for(let i=0;i<200;i++){
  const k = T.makeKnight("X",6);
  if(T.ploysFor(k,false).some(p=>p.n===4||p.n===5)) purityOk=false;
}
console.log("purity never swipes or dodges:", purityOk);
// 3) crest can't be chosen twice
console.log("crest withdrawn once struck:", !T.ploysFor(T.makeKnight("X",1), true).some(p=>p.n===3));
// 4) virtue favour counts
const f = n => T.makeKnight("X",n).favours;
console.log("devotion always 3:", [...Array(50)].every(()=>f(1)===3));
console.log("valour 2-4:", [...Array(200)].every(()=>f(7)>=2&&f(7)<=4));
console.log("others 1-3:", [...Array(200)].every(()=>{const v=f(3);return v>=1&&v<=3;}));
process.exit(bad.length?1:0);
