/* ---------------------------------------------------------------------
   SHARED CAMPAIGN STATE

   The app talks to storage through window.storage.get / .set, exactly as
   it did before. This file decides where that storage actually lives:

     shared = true   the campaign itself, in Firebase, seen by everyone
     shared = false  this player's own choice of general, in this
                     browser only — it should never reach anyone else

   With no Firebase details in config.js everything falls back to this
   browser's own storage, so the campaign still runs on one screen.
--------------------------------------------------------------------- */

import { FIREBASE, DEFAULT_CAMPAIGN_CODE } from "./config.js";

const CODE_KEY = "oldworld-campaign-code";

/* A code in the link wins, then one chosen earlier, then the default. */
export function campaignCode() {
  const fromUrl = decodeURIComponent(location.hash.replace(/^#/, "")).trim();
  if (fromUrl) {
    try { localStorage.setItem(CODE_KEY, fromUrl); } catch {}
    return fromUrl.toLowerCase();
  }
  try {
    const saved = localStorage.getItem(CODE_KEY);
    if (saved) return saved.toLowerCase();
  } catch {}
  return DEFAULT_CAMPAIGN_CODE;
}

export function setCampaignCode(code) {
  const c = String(code || "").trim().toLowerCase();
  if (!c) return;
  try { localStorage.setItem(CODE_KEY, c); } catch {}
  location.hash = encodeURIComponent(c);
  location.reload();
}

/* The Realtime Database needs only its URL. */
const configured = !!FIREBASE.databaseURL;

/* ---- this browser only ---- */
const localGet = (key) => {
  const v = localStorage.getItem(key);
  return v === null ? null : { value: v };
};
const localSet = (key, value) => localStorage.setItem(key, value);

/* ---- everyone ---- */
let db = null;
let ref = null, onValue = null, runTransaction = null, get = null;
let connected = false;
const listeners = new Map();

export async function connect() {
  if (!configured) return false;
  const [{ initializeApp }, rtdb] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js"),
  ]);
  ({ ref, onValue, runTransaction, get } = rtdb);
  db = rtdb.getDatabase(initializeApp(FIREBASE));
  connected = true;
  return true;
}

export const isShared = () => connected;
export const isConfigured = () => configured;

const path = (key) => `campaigns/${campaignCode()}/${key}`;

/* Tell me the moment anyone changes this key. This is what makes a
   reveal land on all four screens at once instead of up to eight
   seconds later. */
export function subscribe(key, cb) {
  if (!connected) return () => {};
  const existing = listeners.get(key);
  if (existing) existing();
  const stop = onValue(ref(db, path(key)), (snap) => {
    const v = snap.val();
    if (v !== null && v !== undefined) cb(v);
  });
  listeners.set(key, stop);
  return stop;
}

/* A write that refuses to overwrite a copy it has not seen.

   This started as a guard against the slower of two simultaneous
   writes replacing the faster one, and compared timestamps: stand
   down if theirs is NEWER than mine. That only caught half of it. Two
   players both read state A and both append; whoever stamps himself a
   millisecond later has the newer time, so the guard waves him
   through and he writes A-plus-his-own over A-plus-theirs. The other
   player's claim is gone and nothing anywhere said so.

   Which of them is newer was never the question. The question is
   whether the stored copy is still the one we built on — so that is
   what is compared, and any change since we read makes us stand down
   and work from theirs instead. */
/* Has the stored copy changed since the one we built on?

   Exported so it can be tried on its own. The whole of the fix is in
   this one comparison, it is three lines, and three lines inside a
   Firebase transaction inside a running campaign is not somewhere a
   rule can be checked. A write that passes no baseStamp — a restore —
   is saying it means to overwrite whatever is there. */
export function movedUnderUs(current, baseStamp) {
  if (!current || baseStamp === undefined) return false;
  let theirs = 0;
  try { theirs = JSON.parse(current).updatedAt || 0; } catch { return false; }
  return theirs !== baseStamp;
}

async function sharedSet(key, value, baseStamp) {
  const res = await runTransaction(ref(db, path(key)), (current) => {
    if (movedUnderUs(current, baseStamp)) return current; // leave theirs
    return value;
  });
  const committed = res.snapshot.val();
  if (committed !== value) {
    const e = new Error("overtaken");
    e.overtaken = true;
    e.current = committed;
    throw e;
  }
}

async function sharedGet(key) {
  const snap = await get(ref(db, path(key)));
  const v = snap.val();
  return v === null || v === undefined ? null : { value: v };
}

/* --- the host's passphrase ------------------------------------------
   What is stored in the campaign is a salted SHA-256 of the
   passphrase, never the passphrase itself, so reading the database or
   the page source does not hand it over. Each device keeps only the
   same digest, so it is not sitting in local storage in the clear
   either.

   Be clear about the limit: checking happens in the browser, and the
   database is open to anyone holding the campaign code. Someone
   willing to edit JavaScript can still get past it. It stops a player
   picking Oli's name and running the campaign, which is what it is
   for; it is not a vault. A real barrier needs sign-in on a server.
--------------------------------------------------------------------- */

export async function hashPassphrase(salt, phrase) {
  const data = new TextEncoder().encode(`${salt}:${String(phrase)}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newSalt() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const HOSTKEY = "oldworld-hostkey";
export const readHostKey = () => {
  try { return localStorage.getItem(HOSTKEY) || null; } catch { return null; }
};
export const writeHostKey = (v) => {
  try { v ? localStorage.setItem(HOSTKEY, v) : localStorage.removeItem(HOSTKEY); } catch {}
};

/* --- is this screen running the current build? ----------------------
   Pages caches index.html as well as app.js, so a player can sit on an
   old build for a while without knowing. In a shared campaign that
   means one person quietly out of step. version.json is tiny and
   fetched past the cache, so the app can notice and say so. */
const TRIED = "oldworld-reloaded-for";

export function watchForNewBuild(current, onStale) {
  if (!current) return () => {};
  let stopped = false;
  const check = async () => {
    if (stopped || document.hidden) return;
    try {
      const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;
      const { build } = await r.json();
      if (!build || build === current) return;
      /* Only ask once per build. index.html is cached for ten minutes,
         so a reload can land on the same old app.js — and without this
         the banner comes straight back and the page reloads forever. */
      let tried = null;
      try { tried = sessionStorage.getItem(TRIED); } catch {}
      if (tried === build) { stopped = true; return; }
      onStale(build);
      stopped = true;
    } catch {
      // offline, or the file isn't deployed — nothing worth saying
    }
  };
  const t = setInterval(check, 120000);
  setTimeout(check, 4000);
  return () => { stopped = true; clearInterval(t); };
}

/* Reloading normally re-reads index.html from cache, which still points
   at the build we are trying to leave. A one-off query defeats that,
   and is tidied out of the address bar once the new page is up. */
export function reloadForBuild(build) {
  try { if (build) sessionStorage.setItem(TRIED, build); } catch {}
  const u = new URL(location.href);
  u.searchParams.set("b", Date.now().toString(36));
  location.replace(u.toString());
}

export function tidyReloadMarker() {
  const u = new URL(location.href);
  if (!u.searchParams.has("b")) return;
  u.searchParams.delete("b");
  history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
}

/* The interface the app already expects. */
export function install() {
  window.storage = {
    async get(key, shared) {
      if (shared && connected) {
        try { return await sharedGet(key); } catch { return localGet(key); }
      }
      return localGet(key);
    },
    /* baseStamp is the updatedAt of the copy this value was built
       from. Without it a shared write cannot tell "nobody has touched
       this since I read it" from "somebody has", and the two need
       telling apart. */
    async set(key, value, shared, baseStamp) {
      if (shared && connected) {
        await sharedSet(key, value, baseStamp);
        try { localSet(key, value); } catch {} // a copy to fall back on
        return;
      }
      localSet(key, value);
    },
    subscribe,
  };
}
