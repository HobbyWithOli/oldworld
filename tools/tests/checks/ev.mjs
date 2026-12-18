import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const W = await import("./_w.mjs");
const SEND=W.SEND_OFF_COST, DEP=W.DEPOSED_SIZE, MAX=W.WAAAGH_MAX;
const ev=(s,r)=>{let t=0;const N=40000;for(let i=0;i<N;i++)t+=W.settleChallenge(s,r,true).size;return t/N;};
console.log("expected size after the scrap vs. just sending him off:\n");
console.log("size  idle   fight   send off   better");
for (const s of [3,6,9,12]) for (const r of [2,3,4,5,6]) {
  const f=ev(s,r), o=Math.max(0,s-SEND);
  console.log(`${String(s).padStart(4)}${String(r).padStart(6)}${f.toFixed(2).padStart(8)}${String(o).padStart(11)}   ${f>o+0.15?"fight":o>f+0.15?"send off":"line ball"}`);
}
