import { chromium } from "playwright";
const b=await chromium.launch(); const p=await b.newPage();
const bad=[];
p.on("response",r=>{ if(r.status()>=400) bad.push(`${r.status()} ${r.url().split("/").pop()}`); });
await p.goto("http://localhost:8903/#resp",{waitUntil:"networkidle"}); await p.waitForTimeout(2500);
const m=await p.evaluate(async ()=>{
  const link=document.querySelector('link[rel="manifest"]');
  if(!link) return {error:"no manifest link"};
  const res=await fetch(link.href); const j=await res.json();
  const checks={};
  for (const i of j.icons) { const r=await fetch(new URL(i.src, link.href)); checks[i.src]=r.status; }
  return { href:link.href, name:j.name, display:j.display, icons:checks,
           appleCapable: !!document.querySelector('meta[name="apple-mobile-web-app-capable"]'),
           themeColor: (document.querySelector('meta[name="theme-color"]')||{}).content,
           viewportFit: /viewport-fit=cover/.test((document.querySelector('meta[name="viewport"]')||{}).content||"") };
});
console.log(JSON.stringify(m,null,1));
console.log("failed requests:", bad.length?bad.join(", "):"none");
await b.close();
