/* No backslash-u escapes loose in JSX text.

   Inside a JavaScript string "·" is a middot. In JSX text it is
   six characters that the player reads on the page. The two look
   identical in the source and the build does not care, so the only
   way to keep them apart is to look. Three of these reached a live
   build before this check existed. */
import fs from "fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..");

const src = fs.readFileSync(resolve(REPO, "src/app.jsx"), "utf8");

let bad = 0;
const lines = src.split("\n");
/* Names of real regex literals, where a \uXXXX is an escape and not
   page text. Add a name here only after looking at the line. */
const allowed = /STAT_CLAUSE|RULEISH|const CHROME|\.replace\(/;

lines.forEach((line, i) => {
  let inStr = null, escaped = false;
  for (let c = 0; c < line.length; c++) {
    const ch = line[c];
    if (escaped) { escaped = false; continue; }
    if (ch === "\\" && inStr) {
      // a \uXXXX inside a string is fine; outside one it is page text
      escaped = true;
      continue;
    }
    if (inStr) { if (ch === inStr) inStr = null; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
    if (ch === "\\" && line.slice(c, c + 2) === "\\u" && !allowed.test(line)) {
      
console.log(`FAIL  line ${i + 1}: \\u escape outside a string — ${line.trim().slice(0, 90)}`);
      bad++;
    }
  }
});


/* ---- a typographic minus where SVG wants a number ------------------
   The campaign writes "−1 Leadership" with a real minus sign all over
   the rules text, which is right. Inside an SVG attribute it is not a
   number, so the browser throws the attribute away and the thing is
   silently not rotated, not moved, not scaled. One of these sat in a
   table-size label for months: the measurement simply never turned.

   Rules prose is fine; this looks only at code that becomes a number. */
const MINUS = "\u2212";
const numeric = [];
src.split("\n").forEach((line, i) => {
  const n = i + 1;
  /* transform values, and any JSX attribute holding a bare signed
     number — x={−3}, y="−3", strokeDashoffset={`${−2}`} */
  const hits = [
    ...line.matchAll(new RegExp(`(rotate|translate|scale|matrix|skew[XY])\\([^)]*${MINUS}`, "g")),
    ...line.matchAll(new RegExp(`\\b(x|y|x1|y1|x2|y2|cx|cy|dx|dy|r|rx|ry|width|height|offset)=\\{?["\`]?${MINUS}`, "g")),
  ];
  if (hits.length) numeric.push(`${n}: ${line.trim().slice(0, 90)}`);
});
if (numeric.length) {
  bad += numeric.length;
  console.log(`FAIL  a typographic minus where SVG wants a number`);
  numeric.slice(0, 6).forEach((l) => console.log("        " + l));
} else {
  console.log("ok    no typographic minus where SVG wants a number");
}

/* ---- a minus sign in prose is a minus sign --------------------------
   Rules text says −1 Leadership, not -1 Leadership, everywhere but the
   one place it did not. CSS lengths and SVG transforms keep the ASCII
   hyphen, because that is what they parse. */
{
  let loose = 0;
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === "/" && src[i + 1] === "/") { const j = src.indexOf("\n", i); i = j < 0 ? n : j; continue; }
    if (ch === "/" && src[i + 1] === "*") { const j = src.indexOf("*/", i); i = j < 0 ? n : j + 2; continue; }
    if (ch === '"' || ch === "'" || ch === "`") {
      const q = ch; let j = i + 1;
      while (j < n) { if (src[j] === "\\") { j += 2; continue; } if (src[j] === q) break; j++; }
      const lit = src.slice(i + 1, j);
      /* Only prose: a string with words in it, and not one the browser
         is going to parse as a length, a transform or a shadow. */
      const css = /px|%|rotate|translate|scale|matrix|rgba?\(|calc\(|\$\{/.test(lit);
      if (/ /.test(lit) && !css) {
        for (const m of lit.matchAll(/(?<![A-Za-z0-9])-(?=[0-9])/g)) {
          loose++;
          console.log(`FAIL  a hyphen where a minus belongs  → ${lit.slice(Math.max(0, m.index - 44), m.index + 20).trim()}`);
        }
      }
      i = j + 1; continue;
    }
    i++;
  }
  if (loose) bad += loose;
  else console.log("ok    every minus in the rules text is a minus sign");
}

console.log(bad ? `\n${bad} FAILED` : "escapes: none loose in JSX text");
process.exit(bad ? 1 : 0);
