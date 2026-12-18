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
import { createHash } from "crypto";
import { transformAsync } from "@babel/core";

const REACT = "https://esm.sh/react@18.3.1";
const REACT_DOM = "https://esm.sh/react-dom@18.3.1/client";
const REACT_DOM_ROOT = "https://esm.sh/react-dom@18.3.1";

const src = readFileSync(new URL("./src/app.jsx", import.meta.url), "utf8");

/* The source reads naturally with a bare "react" import; the browser
   needs a real URL, so it is rewritten on the way through. */
const wired = src
  .replace(/from\s+["']react["']/, `from "${REACT}"`)
  .replace(/from\s+["']react-dom["']/, `from "${REACT_DOM_ROOT}"`)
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

const out = body + entry;

/* --- make sure players actually get this build ---------------------
   GitHub Pages serves app.js with max-age=600, so for ten minutes a
   browser keeps using the copy it already has. Players then sit on an
   old build without knowing, which in a shared campaign means one
   person quietly out of step with everyone else.

   Stamping the script tag with a hash of the contents gives each build
   its own URL, so a changed build is always fetched and an unchanged
   one still comes from cache. index.html itself is small and revalidates
   quickly, so it picks up the new stamp. */
/* The artwork gets a stamp of its own, so replacing the map is not
   defeated by the ten-minute cache either. */
const assetHash = (name) =>
  createHash("sha256")
    .update(readFileSync(new URL(`./assets/${name}`, import.meta.url)))
    .digest("hex").slice(0, 8);
const mapv = assetHash("map.webp");
const maphiv = assetHash("map-hi.webp");

/* Hashed with the placeholders still in it, so the same source always
   gives the same stamp. */
/* The stamp has to cover index.html as well. A change to the page's
   own styles - the type scale on a phone, say - leaves app.js
   untouched, and a stamp taken from app.js alone would not move, so
   version.json would not move either and nobody holding a cached page
   would ever be told there was a newer one. The stamp is taken from
   the markup with any previous ?v= removed, so it does not chase its
   own tail. */
const shell = readFileSync(new URL("./index.html", import.meta.url), "utf8")
  .replace(/src="app\.js(?:\?v=[a-f0-9]+)?"/, 'src="app.js"');
const stamp = createHash("sha256").update(out).update(shell).digest("hex").slice(0, 10);
writeFileSync(
  new URL("./app.js", import.meta.url),
  out.replace("__BUILD__", stamp).replace("__MAPV__", mapv).replace("__MAPHIV__", maphiv)
);

const htmlPath = new URL("./index.html", import.meta.url);
const html = readFileSync(htmlPath, "utf8");
const stamped = html.replace(/src="app\.js(?:\?v=[a-f0-9]+)?"/, `src="app.js?v=${stamp}"`);
if (stamped !== html) writeFileSync(htmlPath, stamped);

/* index.html is cached for ten minutes too, so the stamp alone can take
   that long to reach anyone. The running app therefore checks this file
   — fetched past the cache — and says so when it is behind. */
writeFileSync(new URL("./version.json", import.meta.url), JSON.stringify({ build: stamp }) + "\n");

console.log(`built app.js — ${(out.length / 1024).toFixed(0)} KB, stamped ${stamp}`);

/* The scenario bench runs the app's own code, which it can only do if
   its engine is rebuilt from the same source. Left to a separate
   command that nobody remembers to run, it would quietly drift until
   it was testing last month's app and agreeing with itself. So it is
   rebuilt here, every time, and it is deliberately loud: the bench
   build throws if a helper it tests has been renamed away, which is
   precisely the moment somebody needs to know. app.js is already
   written by this point, so the app itself is fine either way. */
try {
  await import("./tools/bench/build.mjs");
} catch (err) {
  console.error("\n  the scenario bench did not rebuild:\n  " + err.message);
  console.error("  app.js is built and fine — but the bench is now stale.\n");
  process.exitCode = 1;
}
