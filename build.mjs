/* ---------------------------------------------------------------------
   BUILD

   Turns src/app.jsx into app.js, which the browser runs directly.

   GitHub Pages serves files exactly as they are committed — it has no
   build step of its own. Compiling here rather than in the browser
   means no compiler is shipped to players and the map appears at once
   instead of after a pause.

       node build.mjs

   Run it after any change to src/, then commit both.
--------------------------------------------------------------------- */

import { readFileSync, writeFileSync } from "fs";
import { transformAsync } from "@babel/core";

const REACT = "https://esm.sh/react@18.3.1";
const REACT_DOM = "https://esm.sh/react-dom@18.3.1/client";

const src = readFileSync(new URL("./src/app.jsx", import.meta.url), "utf8");

/* The source reads naturally with a bare "react" import; the browser
   needs a real URL, so it is rewritten on the way through. */
const wired = src
  .replace(/from\s+["']react["']/, `from "${REACT}"`)
  /* app.js is written to the root, so its siblings move down a level. */
  .replace(/from\s+["']\.\/(sound|net|config)\.js["']/g, 'from "./src/$1.js"');

const { code } = await transformAsync(wired, {
  filename: "app.jsx",
  presets: [[
    "@babel/preset-react",
    {
      runtime: "automatic",
      importSource: "https://esm.sh/react@18.3.1",
      development: false, // the production runtime: smaller, and no dev-only checks
    },
  ]],
  compact: false,
  comments: true,
  sourceMaps: false,
});

const entry = `
/* ---- start ----
   Storage is wired up before the first render, so the campaign is
   already reading from the shared database when it paints. */
import { createRoot } from "${REACT_DOM}";
import { createElement } from "${REACT}";
/* isConfigured is already imported by the component above, so this
   entry only asks for what it does not already have. */
import { install, connect } from "./src/net.js";

install();
try {
  const ok = await connect();
  if (!ok && isConfigured()) console.warn("[oldworld] database configured but unreachable");
} catch (err) {
  console.warn("[oldworld] no shared campaign — playing on this screen only:", err?.message || err);
}
install(); // again, now that the connection is up

const boot = document.getElementById("boot");
if (boot) boot.classList.add("gone");
createRoot(document.getElementById("root")).render(createElement(OldWorldCampaignMap));
`;

/* The component is declared with export default; strip that so it is
   simply in scope for the entry below it. */
const body = code.replace(/export\s+default\s+function/, "function");

writeFileSync(new URL("./app.js", import.meta.url), body + entry);
console.log(`built app.js — ${(body.length / 1024).toFixed(0)} KB`);
