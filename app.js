import { useState, useEffect, useRef, useMemo, useCallback, Fragment } from "https://esm.sh/react@18.3.1";
import { createPortal } from "https://esm.sh/react-dom@18.3.1";
import sfx from "./src/sound.js";
import { campaignCode, setCampaignCode, isShared, isConfigured, watchForNewBuild, hashPassphrase, newSalt, readHostKey, writeHostKey, reloadForBuild, tidyReloadMarker } from "./src/net.js";

/* Replaced by build.mjs with a hash of the built file. Kept here rather
   than in a file of its own, because a separate file has its own cache
   lifetime: a stale copy of it beside a fresh app.js would report a new
   version that is already running. */
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "https://esm.sh/react@18.3.1/jsx-runtime";
const BUILD = "992ecd1a67";

/* ------------------------------------------------------------------
   Starting provinces. These are only a seed — once you draw your own
   in the border editor, the campaign carries your shapes instead.
   Coordinates match the proportions of the official Old World map
   (1500 x 1440).
------------------------------------------------------------------ */

const SEED = [
// --- The North ---
{
  id: "norsca",
  name: "Norsca",
  realm: "The North",
  d: "M 400 470 L 400 400 L 470 320 L 590 232 L 730 145 L 860 78 L 965 62 L 1060 100 L 1105 175 L 1080 265 L 1000 330 L 890 400 L 770 455 L 640 490 L 505 495 L 428 490 Z"
}, {
  id: "troll-country",
  name: "Troll Country",
  realm: "The North",
  d: "M 990 335 L 1070 300 L 1160 308 L 1235 345 L 1242 425 L 1185 472 L 1090 490 L 1012 458 L 980 400 Z"
}, {
  id: "kislev",
  name: "Kislev",
  realm: "The North",
  d: "M 1235 345 L 1300 292 L 1400 288 L 1468 332 L 1474 452 L 1432 520 L 1330 552 L 1232 540 L 1185 472 L 1242 425 Z"
},
// --- The Empire ---
{
  id: "wasteland",
  name: "The Wasteland",
  realm: "The Empire",
  d: "M 786 596 L 838 592 L 854 640 L 838 692 L 792 686 L 776 640 Z",
  fs: 17
}, {
  id: "nordland",
  name: "Nordland",
  realm: "The Empire",
  d: "M 840 592 L 900 552 L 990 540 L 1050 556 L 1040 610 L 950 630 L 866 634 Z"
}, {
  id: "ostland",
  name: "Ostland",
  realm: "The Empire",
  d: "M 1050 556 L 1140 546 L 1200 578 L 1180 634 L 1096 640 L 1040 610 Z"
}, {
  id: "hochland",
  name: "Hochland",
  realm: "The Empire",
  d: "M 1040 610 L 1096 640 L 1104 692 L 1030 702 L 998 662 Z",
  fs: 18
}, {
  id: "middenland",
  name: "Middenland",
  realm: "The Empire",
  d: "M 866 634 L 950 630 L 998 662 L 1030 702 L 990 754 L 908 748 L 858 700 Z"
}, {
  id: "talabecland",
  name: "Talabecland",
  realm: "The Empire",
  d: "M 1030 702 L 1104 692 L 1176 712 L 1186 768 L 1112 804 L 1034 784 L 990 754 Z"
}, {
  id: "ostermark",
  name: "Ostermark",
  realm: "The Empire",
  d: "M 1180 634 L 1260 620 L 1322 654 L 1312 710 L 1240 730 L 1176 712 L 1104 692 Z"
}, {
  id: "sylvania",
  name: "Sylvania",
  realm: "The Empire",
  d: "M 1240 730 L 1312 710 L 1360 750 L 1340 812 L 1258 822 L 1206 786 Z"
}, {
  id: "stirland",
  name: "Stirland",
  realm: "The Empire",
  d: "M 1112 804 L 1186 768 L 1206 786 L 1258 822 L 1226 872 L 1136 878 L 1084 844 Z"
}, {
  id: "averland",
  name: "Averland",
  realm: "The Empire",
  d: "M 1034 784 L 1112 804 L 1084 844 L 1062 894 L 992 888 L 966 834 Z"
}, {
  id: "wissenland",
  name: "Wissenland",
  realm: "The Empire",
  d: "M 908 748 L 990 754 L 966 834 L 992 888 L 922 904 L 878 852 L 872 792 Z"
}, {
  id: "reikland",
  name: "Reikland",
  realm: "The Empire",
  d: "M 858 700 L 908 748 L 872 792 L 878 852 L 848 862 L 830 782 L 838 722 Z",
  fs: 17
},
// --- Bretonnia ---
{
  id: "l-anguille",
  name: "L'Anguille",
  realm: "Bretonnia",
  d: "M 478 660 L 530 618 L 592 604 L 596 668 L 570 712 L 500 706 Z",
  fs: 17
}, {
  id: "couronne",
  name: "Couronne",
  realm: "Bretonnia",
  d: "M 592 604 L 668 592 L 706 618 L 700 674 L 630 690 L 596 668 Z",
  fs: 17
}, {
  id: "gisoreux",
  name: "Gisoreux",
  realm: "Bretonnia",
  d: "M 706 618 L 762 636 L 774 692 L 722 714 L 700 674 Z",
  fs: 17
}, {
  id: "lyonesse",
  name: "Lyonesse",
  realm: "Bretonnia",
  d: "M 500 706 L 570 712 L 588 764 L 560 806 L 502 792 L 482 742 Z",
  fs: 17
}, {
  id: "bastonne",
  name: "Bastonne",
  realm: "Bretonnia",
  d: "M 596 668 L 630 690 L 700 674 L 722 714 L 700 772 L 622 780 L 588 764 L 570 712 Z",
  fs: 17
}, {
  id: "montfort",
  name: "Montfort",
  realm: "Bretonnia",
  d: "M 722 714 L 774 692 L 786 754 L 744 786 L 700 772 Z",
  fs: 17
}, {
  id: "bordeleaux",
  name: "Bordeleaux",
  realm: "Bretonnia",
  d: "M 502 792 L 560 806 L 622 780 L 640 838 L 592 878 L 526 862 Z",
  fs: 17
}, {
  id: "quenelles",
  name: "Quenelles",
  realm: "Bretonnia",
  d: "M 622 780 L 700 772 L 744 786 L 752 848 L 690 880 L 640 838 Z",
  fs: 17
}, {
  id: "aquitaine",
  name: "Aquitaine",
  realm: "Bretonnia",
  d: "M 526 862 L 592 878 L 588 934 L 528 950 L 496 906 Z",
  fs: 17
}, {
  id: "carcassonne",
  name: "Carcassonne",
  realm: "Bretonnia",
  d: "M 592 878 L 640 838 L 690 880 L 694 944 L 630 978 L 572 962 L 588 934 Z",
  fs: 17
},
// --- Wilds & Mountains ---
{
  id: "grey-mountains",
  name: "Grey Mountains",
  realm: "Wilds & Mountains",
  d: "M 772 690 L 812 698 L 836 800 L 840 900 L 806 948 L 780 880 L 768 780 Z",
  fs: 16
}, {
  id: "athel-loren",
  name: "Athel Loren",
  realm: "Wilds & Mountains",
  d: "M 838 902 L 892 872 L 958 898 L 968 958 L 908 998 L 846 972 Z",
  fs: 18
}, {
  id: "black-mountains",
  name: "Black Mountains",
  realm: "Wilds & Mountains",
  d: "M 850 1010 L 980 988 L 1120 1000 L 1250 1030 L 1290 1075 L 1140 1090 L 990 1080 L 880 1070 Z"
}, {
  id: "worlds-edge",
  name: "Worlds Edge",
  realm: "Wilds & Mountains",
  d: "M 1330 560 L 1420 545 L 1478 604 L 1472 800 L 1428 950 L 1352 962 L 1322 800 L 1312 660 Z"
},
// --- The South ---
{
  id: "border-princes",
  name: "Border Princes",
  realm: "The South",
  d: "M 1060 1080 L 1200 1080 L 1330 1055 L 1390 1110 L 1300 1170 L 1150 1170 L 1055 1130 Z"
}, {
  id: "badlands",
  name: "The Badlands",
  realm: "The South",
  d: "M 1150 1170 L 1300 1170 L 1390 1110 L 1430 1200 L 1350 1300 L 1190 1310 L 1090 1245 Z"
}, {
  id: "tilea",
  name: "Tilea",
  realm: "The South",
  d: "M 800 1140 L 920 1130 L 1050 1160 L 1080 1250 L 985 1320 L 880 1300 L 812 1230 Z"
}, {
  id: "estalia",
  name: "Estalia",
  realm: "The South",
  d: "M 400 1150 L 420 1060 L 520 1010 L 660 1000 L 770 1040 L 790 1130 L 700 1200 L 560 1250 L 430 1240 Z"
}];
const VB_W = 677;
const VB_H = 994;

/* Everything drawn on top of the map — plaques, labels, shields, roads —
   lives in map units, so it scales with the canvas. The sizes below were
   tuned when the canvas was 979 units wide; UI keeps them the same number
   of screen pixels whatever the map gets cropped to next. */
const UI = VB_W / 979;
const u = n => Math.round(n * UI * 10) / 10;
const SHIELD_W = u(46);

/* Territories are stored as point lists so they can be reshaped by dragging. */
const parsePath = d => {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const pts = [];
  for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
  return pts;
};
const toPath = pts => pts.length ? `M ${pts.map(p => `${p[0]} ${p[1]}`).join(" L ")} Z` : "";
const centroid = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

/* Cut a polygon with the infinite line through a and b, returning both halves.
   Half-plane clip: keep every vertex on one side, plus the crossing points. */
const splitPolygon = (pts, a, b) => {
  const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const clip = keepPositive => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      const nxt = pts[(i + 1) % pts.length];
      const sc = side(cur);
      const sn = side(nxt);
      const inC = keepPositive ? sc >= 0 : sc <= 0;
      const inN = keepPositive ? sn >= 0 : sn <= 0;
      if (inC) out.push(cur);
      if (inC !== inN && sc !== sn) {
        const t = sc / (sc - sn);
        out.push([Math.round(cur[0] + t * (nxt[0] - cur[0])), Math.round(cur[1] + t * (nxt[1] - cur[1]))]);
      }
    }
    // drop duplicate neighbours
    return out.filter((p, i) => {
      const q = out[(i + 1) % out.length];
      return Math.abs(p[0] - q[0]) > 1 || Math.abs(p[1] - q[1]) > 1;
    });
  };
  return [clip(true), clip(false)];
};
const BUILTIN = SEED.map(t => ({
  id: t.id,
  name: t.name,
  realm: t.realm,
  fs: t.fs,
  points: parsePath(t.d)
}));

/* --- Route types --- */
const ROUTE_STYLES = {
  land: {
    label: "Road",
    color: "#d8c9a3",
    dash: "16 12",
    glyph: null
  },
  mountain: {
    label: "Mountain pass",
    color: "#c3aed6",
    dash: "3 14",
    glyph: "mountain"
  },
  sea: {
    label: "Sea crossing",
    color: "#79b0c9",
    dash: "28 14",
    glyph: "sea"
  }
};

/* --- Route curve fitting ---------------------------------------------
   A route should only pass over the two regions it joins. We try a range
   of bows to either side and keep the gentlest curve that clears every
   other polygon, falling back to the least intrusive one if none is. */

const pointInPoly = (x, y, pts) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const bboxOf = pts => {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
};
const SAMPLES = 56;
const CLEARANCE = 9; // keep the line's own width off the border
const MARGIN = 20;
const lerp = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const cubicAt = ([P0, P1, P2, P3], t) => {
  const u = 1 - t;
  const a = u * u * u,
    b = 3 * u * u * t,
    c = 3 * u * t * t,
    d = t * t * t;
  return [a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1]];
};

/* de Casteljau splits — used to cut the curve back to each region's border
   without altering the shape of the part that remains. */
const splitRight = ([P0, P1, P2, P3], t) => {
  const A = lerp(P0, P1, t),
    B = lerp(P1, P2, t),
    C = lerp(P2, P3, t);
  const D = lerp(A, B, t),
    E = lerp(B, C, t);
  return [lerp(D, E, t), E, C, P3];
};
const splitLeft = ([P0, P1, P2, P3], t) => {
  const A = lerp(P0, P1, t),
    B = lerp(P1, P2, t),
    C = lerp(P2, P3, t);
  const D = lerp(A, B, t),
    E = lerp(B, C, t);
  return [P0, A, D, lerp(D, E, t)];
};

/* Candidate control-point offsets at the third points, as fractions of the
   route's length. Two independent offsets allow asymmetric bulges and
   S-curves, so a route can hug one coast and swing round an obstacle.
   Ordered gentlest first so the search stops at the mildest clean curve. */
const OFFSETS = [0.06, -0.06, 0.14, -0.14, 0.24, -0.24, 0.36, -0.36, 0.5, -0.5, 0.68, -0.68];
const CANDIDATES = (() => {
  const out = [];
  for (const a of OFFSETS) for (const b of OFFSETS) out.push([a, b]);
  const cost = ([a, b]) => Math.abs(a) + Math.abs(b) + Math.abs(a - b) * 0.6;
  return out.sort((p, q) => cost(p) - cost(q));
})();
const routeCurve = (A, B, obstacles, polyA, polyB, mode = "border", manual = null) => {
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len,
    uy = dy / len;
  const nx = -uy,
    ny = ux;
  const controls = (o1, o2) => [A, [clamp(A[0] + ux * len * 0.33 + nx * o1, MARGIN, VB_W - MARGIN), clamp(A[1] + uy * len * 0.33 + ny * o1, MARGIN, VB_H - MARGIN)], [clamp(A[0] + ux * len * 0.67 + nx * o2, MARGIN, VB_W - MARGIN), clamp(A[1] + uy * len * 0.67 + ny * o2, MARGIN, VB_H - MARGIN)], B];
  const hitsFor = P => {
    let hits = 0;
    for (let i = 1; i < SAMPLES; i++) {
      const [px, py] = cubicAt(P, i / SAMPLES);
      let blocked = false;
      for (let k = -1; k <= 1 && !blocked; k++) {
        const qx = px + nx * CLEARANCE * k;
        const qy = py + ny * CLEARANCE * k;
        for (const o of obstacles) {
          const bb = o.bbox;
          if (qx < bb[0] || qx > bb[2] || qy < bb[1] || qy > bb[3]) continue;
          if (pointInPoly(qx, qy, o.points)) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) hits++;
    }
    return hits;
  };
  let P;
  let clean;
  if (manual !== null && manual !== undefined) {
    P = controls(manual, manual);
    clean = hitsFor(P) === 0;
  } else {
    let best = null;
    for (const [a, b] of CANDIDATES) {
      const cand = controls(a * len, b * len);
      const hits = hitsFor(cand);
      if (!best || hits < best.hits) best = {
        P: cand,
        hits
      };
      if (hits === 0) break; // gentlest clean curve wins
    }
    P = best.P;
    clean = best.hits === 0;
  }

  // Cut the ends back to each region's border.
  let t0 = 0;
  let t1 = 1;
  if (mode === "centre") {
    const e = Math.min(0.12, 26 / len);
    t0 = e;
    t1 = 1 - e;
  } else {
    const STEP = 1 / 240;
    const gap = Math.min(0.05, 10 / len);
    for (let t = 0; t <= 1; t += STEP) {
      const [px, py] = cubicAt(P, t);
      if (!polyA || !pointInPoly(px, py, polyA)) {
        t0 = Math.min(t + gap, 0.48);
        break;
      }
    }
    for (let t = 1; t >= 0; t -= STEP) {
      const [px, py] = cubicAt(P, t);
      if (!polyB || !pointInPoly(px, py, polyB)) {
        t1 = Math.max(t - gap, 0.52);
        break;
      }
    }
    // Neighbouring regions share a border, which would leave an invisible stub.
    const target = Math.min(len * 0.6, 130);
    for (let guard = 0; guard < 80; guard++) {
      const p0 = cubicAt(P, t0);
      const p1 = cubicAt(P, t1);
      if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) >= target) break;
      if (t0 <= 0 && t1 >= 1) break;
      t0 = Math.max(0, t0 - 0.015);
      t1 = Math.min(1, t1 + 0.015);
    }
  }
  if (t1 <= t0) {
    t0 = 0.4;
    t1 = 0.6;
  }
  const right = splitRight(P, t0);
  const Q = splitLeft(right, t1 === 1 ? 1 : (t1 - t0) / (1 - t0));
  const f = n => n.toFixed(1);
  return {
    d: `M ${f(Q[0][0])} ${f(Q[0][1])} C ${f(Q[1][0])} ${f(Q[1][1])} ${f(Q[2][0])} ${f(Q[2][1])} ${f(Q[3][0])} ${f(Q[3][1])}`,
    apex: cubicAt(Q, 0.5),
    normal: [nx, ny],
    mid: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
    clean
  };
};

/* closest approach between two polygons, used when suggesting routes */
const polyDist = (A, B) => {
  let m = Infinity;
  for (const p of A) for (const q of B) {
    const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    if (d < m) m = d;
  }
  return Math.sqrt(m);
};

/* --- d100 on the road -------------------------------------------------
   Rolled when an army completes a march. The result applies to any battle
   it fights in the region it has just entered, and lasts until it marches
   again. 1–40 are setbacks, 41–60 are quiet or mixed, 61–100 are boons.
   Terrain shifts the roll: a mountain pass is -10, a sea crossing -5. */

const ROAD_MODIFIER = {
  land: 0,
  mountain: -10,
  sea: -5
};

/* An army is fed down a line of its own general's regions running back
   to the capital. The longer that line, the better the march goes —
   capped, so a large empire still has to fight its battles rather than
   win them on the road. Cut the line and the army is stranded: no
   bonus at all, and a heavy penalty for setting out without one. */
const SUPPLY_CAP = 10;
const STRANDED_PENALTY = -10;
const supplyBonus = line => line && line.connected ? Math.min(SUPPLY_CAP, line.length) : STRANDED_PENALTY;
const D100 = [[1, "The Wagon Cracked a Wheel", "Your baggage is a day behind. No unit may use its standard's re-roll in the first battle round."], [2, "Fever in the Ranks", "Choose one Core unit; it fights the battle one model short."], [3, "Powder Soaked Through", "Black powder weapons misfire on a 1 or a 2 for the first two turns."], [4, "The Guide Was Paid Twice", "Your opponent chooses which table edge you deploy from."], [5, "Sleepless Nights", "-1 Leadership for every unit in the first battle round."], [6, "A Mired Column", "Your army may not march in its first turn."], [7, "Bowstrings Slack with Damp", "-1 to hit with all missile fire in your first turn."], [8, "The Ford Ran High", "One unit of your opponent's choice begins the battle disordered."], [9, "Bad Water", "Your General is -1 Leadership for the battle."], [10, "The Scouts Never Returned", "You may make no scouting or vanguard deployments this battle."], [11, "Horses Lamed", "All cavalry are -1 Movement for the battle."], [12, "Rust and Rot", "Armour saves in your Core units are one worse in the first battle round."], [13, "Two Days Lost", "Your opponent adds +1 to the roll for first turn."], [14, "Quarrelling Officers", "Your battle standard grants no re-roll in the first battle round."], [15, "A Toll Too High", "You begin the first magic phase with one fewer power dice."], [16, "Ravens Followed the Column", "One unit of your choice takes a panic test at the start of the battle."], [17, "Provisions Spoiled", "-1 to every Leadership test you take in your first turn."], [18, "The Wrong Valley", "Deploy one unit of your opponent's choosing after all other units."], [19, "Blistered Feet", "Infantry are -1 to charge distance in the first turn."], [20, "Whispers of Desertion", "Your army's first panic test is taken at -1 Leadership."], [21, "Snapped Lance Shafts", "Cavalry are -1 to wound in the first round of combat."], [22, "Cracked Shields", "One unit of your choice loses the benefit of its shields for the battle."], [23, "A Fog That Would Not Lift", "An extra -1 to hit at long range for the first two turns."], [24, "Restless Beasts", "Monsters and chariots may not charge in your first turn."], [25, "Bandits Took the Standard", "One unit begins the battle without its standard."], [26, "Sour Omens", "Your wizards suffer -1 on their first casting attempt."], [27, "Rain-Rotted Fletchings", "Bows and crossbows are -1 Strength for the first turn."], [28, "A Missed Muster", "One unit arrives late, entering from your table edge at the start of turn two."], [29, "Broken Wheel Ruts", "War machines may not fire in your first turn."], [30, "Grumbling in the Ranks", "Your General's inspiring presence has half its usual range in the first turn."], [31, "Nightmares of the Pass", "-1 to your first break test."], [32, "Thin Rations", "Units of yours that flee add +1\" to their flee distance."], [33, "The Sergeant Never Woke", "One unit counts one rank fewer in the first round of combat."], [34, "Salt-Stiffened Rope", "War machines take -1 on their first to-hit or artillery roll."], [35, "Cursed Milestones", "Your opponent may re-roll the roll for first turn."], [36, "A Long Way Round", "You must deploy first this battle."], [37, "Bruised and Footsore", "Infantry are -1 to hit in the first round of combat."], [38, "A Sullen Camp", "One unit of your opponent's choice is -1 Leadership for the battle."], [39, "The Map Was Lost", "You may make no pre-battle moves or redeployments."], [40, "A Trail of Ravens", "Your opponent may swap the positions of two of their units after deployment."], [41, "An Uneventful March", "No effect."], [42, "A Quiet Road", "No effect."], [43, "Nothing but Rain", "No effect."], [44, "Old Ruins Passed at Dusk", "No effect, though the sentries will talk about it for weeks."], [45, "A Pedlar's Company", "No effect, but you carry the local gossip into the territory."], [46, "A Wayside Shrine", "You may re-roll this result once. The second stands."], [47, "Songs Traded with a Caravan", "No effect."], [48, "A Cold Camp", "No effect."], [49, "Fair Weather", "No effect."], [50, "The Road Was Kind", "No effect."], [51, "A Broken Cart, Repaired", "No effect."], [52, "A Stray Dog Adopted", "No effect. Name it; it marches with you until you roll on this table again."], [53, "Mixed Fortune", "+1 to hit in the first round of combat, but -1 Leadership for the first turn."], [54, "A Costly Shortcut", "You may choose your deployment edge, but you deploy first."], [55, "Fresh Horses Bought", "Cavalry gain +1\" Movement, but no standard re-rolls in your first turn."], [56, "Recruits from the Villages", "One unit gains a model, but is -1 Leadership for the battle."], [57, "A Hard Pace Set", "+1 to the roll for first turn, but infantry are -1 to charge distance in turn one."], [58, "Plunder on the Way", "You gain a re-roll for one break test. So does your opponent."], [59, "Rumours Ahead", "Your opponent declares one unit's position before deployment, then deploys after you."], [60, "A Toll Paid in Blood", "One unit is a model down, but gains +1 Leadership on its first break test."], [61, "Dry Roads", "Your army may march in its first turn even close to the enemy."], [62, "Well Fed", "+1 Leadership for your first panic test."], [63, "A Local Guide", "You may redeploy one unit once deployment is complete."], [64, "Sharpened on the March", "One unit of your choice is +1 to wound in the first round of combat."], [65, "Fresh Fletchings", "+1 to hit with missile fire in your first turn."], [66, "A Following Wind", "+1\" Movement for all units in the first turn."], [67, "The Old Road Found", "+1 to the roll for first turn."], [68, "Scouts Ranged Wide", "You choose your deployment edge."], [69, "Rested Horses", "Cavalry add +1\" to charge distance in the first turn."], [70, "Repaired on the Road", "One war machine may re-roll its first misfire."], [71, "Camp Followers with Needles", "One unit of your choice has +1 to its armour save in the first battle round."], [72, "The Column Was Blessed", "Re-roll one failed panic test this battle."], [73, "First to the Field", "Your opponent deploys first."], [74, "Good Omens in the Sky", "Your wizards add +1 to their first casting attempt."], [75, "The Spoils Sold Well", "One character gains a single re-roll of any one dice roll this battle."], [76, "Drilled on the March", "One unit is +1 to hit in the first round of combat."], [77, "Word Ran Ahead of You", "One enemy unit of your choice takes a panic test at the start of the battle."], [78, "A Warm Billet", "+1 Leadership for all units in the first battle round."], [79, "A March Stolen", "One unit may move up to 6\" before the first turn."], [80, "The Standard Restitched", "Your battle standard's re-roll may be used twice in your first turn."], [81, "A Bridge Held Open", "Your army ignores the first dangerous terrain test it is called on to take."], [82, "Powder from a Dwarf Trader", "Black powder weapons cannot misfire on their first shot."], [83, "Veterans Rejoined", "One Core unit gains two models."], [84, "Shod Anew", "All cavalry gain +1\" Movement for the battle."], [85, "Bright Steel", "+1 to wound in the first round of combat, army-wide."], [86, "The Enemy's Courier Taken", "You may read your opponent's army list before deployment."], [87, "A Legend Marches With You", "One character gains +1 Attack in the first round of combat."], [88, "The Sky Cleared", "Ignore long range penalties for shooting in your first turn."], [89, "Loot Enough for All", "+1 Leadership for every unit on its first break test."], [90, "The Ambush Turned", "One enemy unit begins the battle disordered."], [91, "Perfect Order", "You choose whether to deploy first or second."], [92, "A Prince's Welcome", "Add one power dice to your first magic phase."], [93, "A Fortified Camp", "One unit of your choice begins the battle in cover."], [94, "Old Rivals Reconciled", "Re-roll all failed Leadership tests in the first battle round."], [95, "A Gift of Horses", "One infantry unit gains +2\" Movement for the battle."], [96, "The Road Sang", "+1 to hit in the first round of combat, army-wide."], [97, "Blessed at the Shrine", "Re-roll one failed save at any point this battle."], [98, "The Enemy Marched Worse", "Your opponent takes -1 on the roll for first turn."], [99, "A Hero's Return", "One character gains a re-roll of any one dice roll and +1 Leadership for the battle."], [100, "Everything Went Right", "Choose any result from 61 to 99 and apply that instead."]].map(([n, title, effect]) => ({
  n,
  title,
  effect
}));
const bandOf = n => n <= 40 ? "ill" : n <= 60 ? "even" : "fair";
const BAND_COLOR = {
  ill: "#c9683f",
  even: "#9aa7ad",
  fair: "#6f9f6a"
};

/* Flavour shown when an army sets out. A region can carry its own list
   (set in the border editor); otherwise these stand in by route type. */
const PERILS = {
  land: ["Bandits work the hedgerows along this stretch. Keep the baggage close.", "Autumn rain has churned the road to mud. Expect broken wheels and slow going.", "A toll bridge stands halfway, and the keeper's price rises with the size of your column.", "The villages along the way have been stripped bare. Your foragers will come back empty.", "Deserters from some broken army haunt these lanes, and they have nothing left to lose.", "The milestones have been turned to face the wrong way. Someone wanted you lost."],
  mountain: ["The pass is narrow enough that three men abreast is a crowd. One rockfall could hold you for days.", "Snow came early to the high ground. Some of your baggage will not come down the far side.", "Drums echo off the walls of the gorge, and they are not keeping time for you.", "The old dwarf road has fallen in at three places. Your engineers will earn their pay.", "Thin air and thinner rations. Men will straggle, and stragglers do not catch up.", "Something dens in the scree above the track. It hunts at dusk."],
  sea: ["The captain swears the weather will hold. The captain has said this before.", "Reaver sails have been sighted off this coast all season.", "Horses fare badly at sea. You will land with fewer than you boarded with.", "The fog off the headland has wrecked better fleets than yours.", "The tide serves only at dawn. Miss it and you wait another day on open water.", "Half your men have never seen the sea. They will be no use for a day after landing."],
  none: ["The way ahead is unfamiliar, and the maps are older than anyone will admit.", "Word of your march will arrive before you do.", "Your scouts report nothing — right up until the day they don't return.", "Supply lines stretch thinner with every mile.", "The country between here and there answers to no one."]
};

/* A heater shield. The colour is the general's banner; if they've uploaded
   heraldry it fills the shield, clipped to its outline. */
const shieldPath = (w, h) => `M 0 0 L ${w} 0 L ${w} ${h * 0.54} C ${w} ${h * 0.84} ${w * 0.72} ${h * 0.96} ${w / 2} ${h} C ${w * 0.28} ${h * 0.96} 0 ${h * 0.84} 0 ${h * 0.54} Z`;

/* A general's seat: a small keep with their colours on the banner.
   Drawn at the capital so the road home is never in doubt. */
function Keep({
  x,
  y,
  w = 26,
  color,
  heraldry,
  initial,
  uid
}) {
  const t = w / 26; // the shapes below are drawn at w = 26
  const bodyW = 16 * t,
    bodyH = 13 * t;
  const bx = -bodyW / 2,
    by = -bodyH / 2 + 2 * t;
  const merlon = 3 * t;
  const flagW = 13 * t,
    flagH = 9 * t;
  const poleY = by - 17 * t;
  return _jsxs("g", {
    transform: `translate(${x} ${y})`,
    pointerEvents: "none",
    children: [_jsx("defs", {
      children: _jsx("clipPath", {
        id: `keep-${uid}`,
        children: _jsx("rect", {
          x: 0,
          y: 0,
          width: flagW,
          height: flagH
        })
      })
    }), _jsxs("g", {
      stroke: INK.night,
      strokeWidth: 1.1 * t,
      strokeLinejoin: "round",
      children: [_jsx("rect", {
        x: bx,
        y: by,
        width: bodyW,
        height: bodyH,
        fill: "#cfc4ad"
      }), [0, 1, 2, 3].map(i => _jsx("rect", {
        x: bx + i * (merlon + 1.3 * t),
        y: by - merlon,
        width: merlon,
        height: merlon,
        fill: "#cfc4ad"
      }, i)), _jsx("rect", {
        x: -2.2 * t,
        y: by + bodyH - 6 * t,
        width: 4.4 * t,
        height: 6 * t,
        fill: INK.night,
        fillOpacity: "0.65",
        stroke: "none"
      })]
    }), _jsx("line", {
      x1: bx + 1.5 * t,
      y1: by - merlon,
      x2: bx + 1.5 * t,
      y2: poleY,
      stroke: INK.night,
      strokeWidth: 1.4 * t,
      strokeLinecap: "round"
    }), _jsxs("g", {
      transform: `translate(${bx + 1.5 * t} ${poleY})`,
      children: [_jsx("rect", {
        x: 0,
        y: 0,
        width: flagW,
        height: flagH,
        fill: color,
        stroke: INK.night,
        strokeWidth: 1.1 * t
      }), heraldry ? _jsx("image", {
        href: heraldry,
        x: 0,
        y: 0,
        width: flagW,
        height: flagH,
        preserveAspectRatio: "xMidYMid slice",
        clipPath: `url(#keep-${uid})`
      }) : initial && _jsx("text", {
        x: flagW / 2,
        y: flagH * 0.78,
        textAnchor: "middle",
        fill: INK.paper,
        style: {
          ...serif,
          fontSize: flagH * 0.86
        },
        children: initial
      }), _jsx("rect", {
        x: 0,
        y: 0,
        width: flagW,
        height: flagH,
        fill: "none",
        stroke: INK.night,
        strokeWidth: 1.1 * t
      })]
    })]
  });
}
function Shield({
  x,
  y,
  w = 46,
  color,
  heraldry,
  initial,
  uid,
  dim = false
}) {
  const h = w * 1.22;
  const d = shieldPath(w, h);
  return _jsxs("g", {
    transform: `translate(${x - w / 2} ${y - h / 2})`,
    pointerEvents: "none",
    opacity: dim ? 0.45 : 1,
    children: [_jsx("defs", {
      children: _jsx("clipPath", {
        id: `shield-${uid}`,
        children: _jsx("path", {
          d: d
        })
      })
    }), _jsx("path", {
      d: d,
      fill: color
    }), heraldry && _jsx("image", {
      href: heraldry,
      x: "0",
      y: "0",
      width: w,
      height: h,
      preserveAspectRatio: "xMidYMid slice",
      clipPath: `url(#shield-${uid})`
    }), !heraldry && initial && _jsx("text", {
      x: w / 2,
      y: h * 0.66,
      textAnchor: "middle",
      fill: INK.paper,
      style: {
        ...serif,
        fontSize: w * 0.62
      },
      children: initial
    }), _jsx("path", {
      d: d,
      fill: "none",
      stroke: INK.night,
      strokeWidth: w * 0.09
    }), _jsx("path", {
      d: d,
      fill: "none",
      stroke: INK.paper,
      strokeOpacity: "0.5",
      strokeWidth: w * 0.035
    })]
  });
}

/* --- The generals a fresh campaign starts with. Not a fixed list:
   generals are added and removed in the Generals panel, and every name,
   faction and colour can be edited there. --- */
/* ---- the idle camp -------------------------------------------------
   An army that sits still rots. The first round of holding is free —
   you need it to claim the ground you have marched onto — but from
   the second consecutive round an army rolls here, and the longer it
   sits the further down the table it goes. The last results cost land
   outright: a province left under an idle garrison stops obeying. */
const STAGNATION = [[1, "Rations Short", "One Core unit of your choice fights the battle one model short."], [2, "Idle Hands", "Your army may not march in its first turn."], [3, "Rust in the Scabbards", "-1 to hit in the first round of combat, army-wide."], [4, "Boredom and Drink", "-1 Leadership on your first break test, and your opponent adds +1 to the roll for first turn."], [5, "Horses Gone Soft", "All cavalry are -1 Movement for the battle."], [6, "The Quartermaster Fled", "Your Wizards suffer -1 to all Casting rolls for the first two battle rounds."], [7, "Sickness in the Lines", "Choose one Core unit; it fights the battle two models short."], [8, "Rumour Among the Followers", "Your army's first two panic tests are taken at -1 Leadership."], [9, "The Wells Ran Foul", "-1 Leadership army-wide for the first two battle rounds."], [10, "Nothing Left to Burn", "Your opponent chooses which table edge you deploy on, and you must place the first unit."], [11, "Desertion by Night", "Your opponent picks one Core unit; it does not fight this battle."], [12, "The Flux Takes Hold", "One unit of your opponent's choice fights at half strength, rounding down."], [13, "Pay Long Overdue", "No unit may be given a re-roll from any source in the first two battle rounds."], [14, "Beastmen in the Treeline", "One Core unit of your opponent's choice is caught on the road. It is not deployed, and instead arrives as reinforcements at the start of your second turn."], [15, "Warpstone in the Water", "Your General fights at -1 Leadership and -1 Attack for the battle."], [16, "The Camp Burns", "Your battle standard grants no re-roll this battle, and the army is -1 Leadership throughout."], [17, "Mutiny in the Ranks", "Your General may not use Inspiring Presence this battle, and one Core unit of your opponent's choice will not move in your first turn."], [18, "Plague Pits", "Two Core units each fight the battle two models short."], [19, "The Land Rises", "The territory your army sits in throws off your banner. It is lost, and you fight your next battle at -1 Leadership army-wide."], [20, "A Chaos Incursion", "Something came down out of the north while you sat. The territory is lost, and your next battle is fought at -1 to hit and -1 Leadership, army-wide."]].map(([n, title, effect]) => ({
  n,
  title,
  effect,
  revolt: n >= 19
}));

/* ---- battlefield terrain -------------------------------------------
   What the table should look like when a battle is fought in a region.
   Held in code rather than on the campaign: it is a property of the
   map, not of a game in progress, so it needs no migrating and cannot
   be edited away by accident. */
const BIOMES = {
  "chaos-waste": {
    name: "Chaos waste",
    setup: "Warped, trackless ground. Dangerous ground across the table and a few impassable spires; almost nothing that counts as cover."
  },
  tundra: {
    name: "Frozen tundra",
    setup: "Hard, open and nearly featureless. A hill or two and little else — long fire lanes, nowhere to hide."
  },
  mountain: {
    name: "Mountain",
    setup: "Steep hills and scree, with impassable peaks at the edges. Rough going throughout; the high ground decides it."
  },
  pass: {
    name: "Mountain pass",
    setup: "A corridor between impassable flanks. Short frontage, no room to outflank, and whoever holds the narrow part holds the field."
  },
  forest: {
    name: "Forest",
    setup: "Dense woods and tracks between them. Sight lines short, shooting of limited use, movement slow."
  },
  marsh: {
    name: "Marsh",
    setup: "Bogs, tarns and sucking ground. Difficult and dangerous terrain over most of the table, with firm ground worth fighting for."
  },
  farmland: {
    name: "Farmland",
    setup: "Fields, hedges, walls and a building or two. Obstacles around the edges and an open middle — ground that suits a charge."
  },
  "arid-hills": {
    name: "Arid hills",
    setup: "Rocky scrub, dry gullies and broken rises. Rough going with cover in the folds, and high ground that commands the field."
  }
};

/* A few regions are not just their biome. */
const TERRAIN_NOTES = {
  "t-the-plain-of-illusion": "Shifting ground: nothing is where it appears. Place terrain hidden, or move a piece between battle rounds.",
  "t-athel-loren": "Shifting trees: the wood itself takes a hand. Woods may move between battle rounds."
};
const BIOME_OF = {
  "t-the-blasted-wastes": "chaos-waste",
  "t-the-plains-of-bone": "chaos-waste",
  "t-the-withered-wastes": "chaos-waste",
  "t-the-plains-of-ash": "chaos-waste",
  "t-the-plain-of-illusion": "chaos-waste",
  "t-the-frozen-shore": "tundra",
  "t-norsca-north": "tundra",
  "t-the-norscan-wastes": "tundra",
  "t-praag": "tundra",
  "t-the-goromadny": "mountain",
  "t-world-s-edge-mountains-north": "mountain",
  "t-crooked-moon-territory": "mountain",
  "t-dragonback-mountains": "mountain",
  "t-peak-pass": "pass",
  "t-black-fire-pass": "pass",
  "t-mad-dog-pass": "pass",
  "t-westerland": "forest",
  "t-middenland-talabecland": "forest",
  "t-athel-loren": "forest",
  "t-troll-country": "marsh",
  "t-miragliano": "marsh",
  "t-couronne-gisoreux": "farmland",
  "t-lyonesse": "farmland",
  "t-averland-stirland": "farmland",
  "t-bretonnia-south": "farmland",
  "t-the-border-princes": "farmland",
  "t-bilbali-novareno": "arid-hills",
  "t-estalia": "arid-hills",
  "t-the-badlands": "arid-hills",
  "t-tilea": "arid-hills"
};
const biomeOf = territoryId => BIOMES[BIOME_OF[territoryId]] || null;

/* ---- why the battle is being fought ---------------------------------
   The rulebook has you roll a D6 for this. We don't have to: a battle
   here is the end of somebody's orders on a map, so the reason for it
   is a fact about the position rather than a draw. The campaign knows
   whose ground it is, who marched in, whose seat of power is at stake
   and whose line home has been cut, and that is the whole of the story.

   The wording below is ours; the idea of giving a battle a motive, and
   the six motives, are the rulebook's. */
const MOTIVES = {
  "property-damage": {
    name: "Property Damage",
    table: "A seat of power stands here — a keep, a shrine, a gatehouse — and one of you has come to pull it down. The strategic landmark, or if there is none the objective nearest the centre of the table, is that seat. Whoever already holds this ground controls it from the first turn and the other must wrest it from them. It is worth double victory points to whoever controls it at the end of each of their turns."
  },
  "nowhere-to-run": {
    name: "Nowhere to Run",
    table: "The cut-off army has nothing behind it. It may not voluntarily leave the battlefield and may not Give Ground, and it scores nothing for any unit that ends the game fleeing."
  },
  "access-rights": {
    name: "Access Rights",
    table: "The way through runs the length of the table. At the end of the game, whoever has more units wholly within 6 inches of the centre line holds the passage and wins 50 victory points."
  },
  "conquer-new-lands": {
    name: "Conquer New Lands",
    table: "Their ground, and you have come to take it. Quarter the table. A quarter belongs to whichever player has the most units wholly within it at the end of the game, and the player holding the most quarters has taken the land. Each quarter you hold is worth 25 victory points."
  },
  "border-dispute": {
    name: "Border Dispute",
    table: "No prize here but the field itself, and the only way to settle it is to drive them off it. At the end of the game, whichever player has more units left on the battlefield has held the ground; units that have fled the field do not count. Every one of your units wholly within the enemy's half is worth a further 10 victory points."
  },
  "lost-riches": {
    name: "Lost Riches",
    table: "There is more here than either of you came for. Whichever player controls the most objectives at the end of the game carries the riches away. Treasure troves are worth 20 victory points rather than 10, and a strategic landmark 50 rather than 25."
  }
};

/* The order is the point. More than one of these is usually true at
   once, and the most specific reading of the position wins: an army
   cut off from home while defending its own capital is defending its
   capital, because the keep on the table is the more urgent fact than
   the broken line behind it.

   Nowhere to Run sits low deliberately. Being cut off is a lasting
   condition rather than a single round's event — a general whose
   capital has fallen is cut off in every battle until they take it
   back — so put it above the motives and it becomes the only one
   that general ever plays, and a hard scenario turns into a
   punishment. Below the ground-holding motives it keeps its force:
   it comes up when the fight is out in open country with no line
   home, which is where a last stand belongs. */
const motiveKeyFor = f => {
  if (f.capitalOf) return "property-damage";
  if (f.road || f.pass) return "access-rights";
  if (f.owner) return "conquer-new-lands";
  if (f.cornered.length) return "nowhere-to-run";
  if (f.disputed) return "border-dispute";
  return "lost-riches";
};

/* The one line of why, written from the facts rather than stored as a
   sentence, so it still reads correctly if a general is renamed. */
const motiveWhy = (m, nameOf, placeOf) => {
  if (!m) return null;
  const list = ids => ids.map(nameOf).filter(Boolean).join(" and ");
  const them = list(m.attackers && m.attackers.length ? m.attackers : m.generals || []);
  switch (m.key) {
    case "property-damage":
      {
        const seat = nameOf(m.capitalOf);
        return (m.generals || []).includes(m.capitalOf) ? `${seat}’s seat of power, and ${seat} is here to hold it.` : `${seat}’s seat of power — and ${seat} is not here to hold it.`;
      }
    case "nowhere-to-run":
      {
        if (m.cornered.length > 1) return m.cornered.length === (m.generals || []).length ? "Not one of these armies has a line home. They all fight with their backs to the wall." : `${list(m.cornered)} are both cut off from home, and both fight with their backs to the wall.`;
        return `${list(m.cornered)} set out with no line home. There is no supply, and no road out of this one.`;
      }
    case "access-rights":
      return m.road ? "Two columns met head-on, and neither can go on until the other is driven off." : "The pass is the only way through, and whoever holds it closes it.";
    case "conquer-new-lands":
      {
        const held = nameOf(m.owner);
        return (m.generals || []).includes(m.owner) ? `${held} holds this ground. ${them} came to take it.` : `This is ${held}’s ground, and ${held} is not here to defend it.`;
      }
    case "border-dispute":
      return `${nameOf(m.claimant)} laid claim to ${placeOf(m.region)} this round. The claim did not go unchallenged.`;
    default:
      return "Nobody’s ground, and two armies have found each other on it.";
  }
};

/* ---- the scenario ---------------------------------------------------
   Motive and terrain say how a battle is won and what the table looks
   like. A scenario is the rest of what two people need before they can
   play: how big the armies are, how they deploy, who goes first, how
   long it runs, and what else is loose on the field.

   Nothing here is stored. Every part of it falls out of the motive and
   the region, both of which are already settled, so the scenario is
   worked out fresh each time it is looked at and there is nothing to
   migrate or to go stale. */

/* What everyone musters to. It climbs as the campaign does: the early
   rounds are Battle March skirmishes between vanguards, and the late
   ones are the armies behind them arriving. The Grand Duke decides
   when the war escalates. */
const MUSTER_LADDER = [500, 750, 1000, 1250, 1500, 1750, 2000];
const DEFAULT_MUSTER = 500;
const musterOf = c => MUSTER_LADDER.includes(c && c.muster) ? c.muster : DEFAULT_MUSTER;

/* Battle March is written for 400-750 points on a small table. Past
   that it is simply a game of Warhammer, so say so rather than
   pretending a 2,000 point battle fits on 30 by 44 inches. */
/* One size for every game, whatever the muster: the deployment maps
   are held as proportions of the table, so they fit it either way and
   nobody has to own two boards. */
/* Battle March is not played on a six by four. The Companion gives a
   range — no less than 30 by 44 inches and no more than 36 by 48 —
   with the smaller end meant for 400 to 600 points and the larger for
   anything above that (p24). Past the Battle March ceiling it is an
   ordinary game again, and an ordinary game wants an ordinary table. */
const tableFor = pts => pts > 750 ? "6′ × 4′" : pts <= 600 ? "30″ × 44″" : "36″ × 48″";
const formatFor = pts => pts <= 750 ? "Battle March" : "Standard game";

/* ---- Muster lists ------------------------------------------------
   A general keeps one standing list all campaign. It is the same
   army between battles, which is the whole reason the faction tracks
   work: the knight who was disgraced last month is still on it, and
   the champion carrying four gifts is the one who earned them.

   What a list may contain changes shape at 750 points, and not just
   by degree. Below that the Generals' Companion's Battle March rules
   apply (p25): a smaller minimum, and a ceiling on any ONE unit of
   each kind. From 750 up the Core Rulebook's ordinary percentages
   apply (p278), which cap each CATEGORY's total instead and put a
   floor under Core. So the panel has to show whichever set is in
   force rather than one list of numbers. */
const UNIT_CATS = [{
  key: "character",
  name: "Characters",
  one: "character"
}, {
  key: "core",
  name: "Core",
  one: "Core unit"
}, {
  key: "special",
  name: "Special",
  one: "Special unit"
}, {
  key: "rare",
  name: "Rare",
  one: "Rare unit"
}, {
  key: "mercenary",
  name: "Mercenaries",
  one: "Mercenary unit"
}];
const CAT_NAME = Object.fromEntries(UNIT_CATS.map(c => [c.key, c.name]));
const CAT_ONE = Object.fromEntries(UNIT_CATS.map(c => [c.key, c.one]));

/* Both sets of rules apply below 750, which is easy to read the wrong
   way round. The faction's Grand Army percentages are part of the army
   list and hold at every size. Battle March does not replace them: it
   adds a cap on how much may go into any ONE unit, and lowers the
   minimum from three non-character units to two. Old World Builder
   reads it the same way — at 500 it still shows Characters capped at
   250 and Core needing 125. */
const BM_SINGLE = {
  character: 0.25,
  core: 0.35,
  special: 0.3,
  rare: 0.25,
  mercenary: 0.25
};
const BM_MIN_UNITS = 2;
const STD_MIN_UNITS = 3;
const BATTLE_MARCH_MAX = 750;

/* The Grand Army percentages: Core a floor, the rest ceilings. Allies
   are not modelled — nobody here is fielding an allied contingent. */
const STD_CAT = {
  character: {
    max: 0.5
  },
  core: {
    min: 0.25
  },
  special: {
    max: 0.5
  },
  rare: {
    max: 0.25
  },
  mercenary: {
    max: 0.2
  }
};

/* Which army book a general draws on. Both Chaos generals field
   Warriors of Chaos and pick a different Mark off the same list, so
   "Chaos (Khorne)" and "Chaos (Slaanesh)" share one catalogue rather
   than each starting from nothing. Anything with a parenthetical
   qualifier is reduced to the army it qualifies. */
const factionKey = faction => {
  const f = (faction || "").trim();
  if (!f) return "";
  if (/chaos|khorne|slaanesh|nurgle|tzeentch/i.test(f)) return "Chaos";
  return f.replace(/\s*\([^)]*\)\s*$/, "").trim();
};
const rosterOf = (c, gid) => {
  const r = (c && c.rosters || {})[gid] || {};
  return {
    units: Array.isArray(r.units) ? r.units : [],
    notes: r.notes || "",
    updatedAt: r.updatedAt || 0
  };
};

/* Every unit anyone types is kept per faction and shared, so the next
   person to field it picks it off a list. The catalogue is the
   campaign's own, built by the people playing it. */
const catalogueOf = (c, faction) => {
  const all = c && c.catalogue || {};
  const e = all[factionKey(faction)];
  if (Array.isArray(e)) return e; // the first catalogue format
  return e && Array.isArray(e.units) ? e.units : [];
};

/* The magic items, virtues and vows a faction may buy. Separate from
   the units because any character can reach the same list. */
const itemsOf = (c, faction) => {
  const e = (c && c.catalogue || {})[factionKey(faction)];
  return e && Array.isArray(e.items) ? e.items : [];
};

/* Points in the army lists are per model, so a row is a cost each and
   a number of models. Rows written before the count existed carry a
   flat `pts` and no `per`; they are read as one model at that cost. */
const num = v => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};
const unitPer = u => u && u.per !== undefined && u.per !== "" ? num(u.per) : num(u && u.pts);
const unitN = u => u && u.per !== undefined && u.per !== "" ? Math.max(1, num(u.n) || 1) : 1;

/* What the upgrades on a row come to. An option priced per model is
   bought for the whole unit, so it multiplies by the number of models;
   one priced per unit is a flat cost however big the unit is. A budget
   — the magic item allowance — is not a cost at all until the player
   says how much of it they have spent, and it is capped at the
   allowance so a slip of the keyboard cannot invent points.

   `u.opts` maps an option's index in the catalogue entry to either
   true (taken) or, for a budget, the points spent. */
const optionCost = u => {
  const taken = u && u.opts || {};
  const list = u && u.options || [];
  let n = 0;
  for (const [k, v] of Object.entries(taken)) {
    const o = list[Number(k)];
    if (!o || !v) continue;
    if (o.kind === "budget") continue; // budgets are priced from their picks
    if (o.locked) continue; // included in the unit's own cost
    n += o.per === "unit" ? num(o.pts) : num(o.pts) * unitN(u);
  }
  /* What has been chosen against each allowance. Overspending is not
     silently clipped: it is counted, and the muster check says so, or
     a slip would quietly vanish instead of being put right. */
  for (const picks of Object.values(u && u.picks || {})) for (const it of Array.isArray(picks) ? picks : []) n += num(it && it.pts);
  return n;
};
const unitPts = u => unitPer(u) * unitN(u) + optionCost(u);
const spentOn = (u, i) => {
  const picks = (u && u.picks || {})[i];
  return (Array.isArray(picks) ? picks : []).reduce((n, it) => n + num(it && it.pts), 0);
};

/* Every allowance on a row that has been overspent. */
const overspends = u => (u && u.options || []).map((o, i) => ({
  o,
  i,
  spent: spentOn(u, i)
})).filter(x => x.o.kind === "budget" && x.spent > num(x.o.pts));

/* Totals, and every limit the muster puts on them. Nothing here
   blocks a list — a warning is a warning, and six friends at a table
   can decide for themselves. */
const musterCheck = (units, muster) => {
  const rows = (Array.isArray(units) ? units : []).filter(u => u && u.name);
  const total = rows.reduce((n, u) => n + unitPts(u), 0);
  const byCat = {};
  for (const c of UNIT_CATS) byCat[c.key] = 0;
  for (const u of rows) {
    const k = byCat[u.cat] === undefined ? "core" : u.cat;
    byCat[k] += unitPts(u);
  }
  const nonChar = rows.filter(u => u.cat !== "character").length;
  const bm = muster <= BATTLE_MARCH_MAX;
  const notes = [];
  const pc = f => Math.round(f * 100);
  if (total > muster) notes.push({
    bad: true,
    text: `${total - muster} points over the muster.`
  });
  if (rows.length && muster > 0) {
    /* An army needs somebody to lead it. */
    if (byCat.character === 0) notes.push({
      bad: true,
      text: "No character to act as your General."
    });
    const minUnits = bm ? BM_MIN_UNITS : STD_MIN_UNITS;
    if (nonChar < minUnits) notes.push({
      bad: true,
      text: `${minUnits} non-character units needed; this list has ${nonChar}.`
    });

    /* The Grand Army percentages, which hold at every muster. */
    for (const c of UNIT_CATS) {
      const lim = STD_CAT[c.key] || {};
      const p = byCat[c.key];
      if (lim.max !== undefined && p > lim.max * muster) notes.push({
        bad: true,
        text: `${c.name} at ${p} points, over the ${pc(lim.max)}% ceiling (${Math.floor(lim.max * muster)}).`
      });
      if (lim.min !== undefined && p < lim.min * muster) notes.push({
        bad: true,
        text: `${c.name} at ${p} points, under the ${pc(lim.min)}% floor (${Math.ceil(lim.min * muster)}).`
      });
    }

    /* A unit fielded below its minimum size, or above its maximum.
       The catalogue carries both, so there is nothing to look up. */
    for (const u of rows) {
      const n = unitN(u);
      if (num(u.min) > 1 && n < num(u.min)) notes.push({
        bad: true,
        text: `${u.name} is ${n} models, below the ${num(u.min)} the unit may not go under.`
      });
      if (num(u.max) > 0 && n > num(u.max)) notes.push({
        bad: true,
        text: `${u.name} is ${n} models, above the ${num(u.max)} the unit may not exceed.`
      });
    }

    /* An allowance spent past its limit. */
    for (const u of rows) for (const x of overspends(u)) notes.push({
      bad: true,
      text: `${u.name}: ${x.spent} points of ${x.o.label.replace(/\s*up to\s*$/i, "").toLowerCase()} against an allowance of ${num(x.o.pts)}.`
    });

    /* And below 750, Battle March's extra ceiling on any one unit. */
    if (bm) {
      for (const u of rows) {
        const cap = BM_SINGLE[u.cat] || BM_SINGLE.core;
        const p = unitPts(u);
        if (p > cap * muster) notes.push({
          bad: true,
          text: `${u.name} is ${p} points, over the ${pc(cap)}% a single ${CAT_ONE[u.cat] || "Core unit"} may take (${Math.floor(cap * muster)}).`
        });
      }
    }
  }
  return {
    total,
    left: muster - total,
    byCat,
    nonChar,
    units: rows.length,
    battleMarch: bm,
    notes
  };
};

/* The six deployment maps. The book rolls a D6 for these; we let the
   ground choose, so a region keeps its character every time it is
   fought over. The notes are ours — the maps themselves are drawn in
   the Generals Companion, and the page is there to be looked up. */
const DEPLOYMENTS = {
  "pitched-battle": {
    name: "Pitched Battle",
    note: "A zone along each long edge, 12 inches deep. Nothing clever: a straight fight across open ground.",
    page: 26
  },
  "close-encounter": {
    name: "Close Encounter",
    note: "Opposed quarters with a 24 inch circle of open ground at the centre. You begin almost on top of one another.",
    page: 26
  },
  "opposed-flanks": {
    name: "Opposed Flanks",
    note: "Two long diagonal wedges, 29 inches at the deep end. One of your flanks starts in the enemy's lap and the other a long way from the fighting.",
    page: 26
  },
  "meeting-engagement": {
    name: "Meeting Engagement",
    note: "Two offset blocks, each 18 inches in from one end and 12 inches off the centre line. Two columns running into each other at an angle.",
    page: 27
  },
  "mountain-pass": {
    name: "Mountain Pass",
    note: "Upright zones 18 inches either side of the centre. A short frontage and no way round.",
    page: 27
  },
  outflank: {
    name: "Outflank",
    note: "A 36 inch diagonal band across the table. Everything arrives at a slant and the corners decide it.",
    page: 27
  }
};

/* Every game is played on six by four, so the maps are held as
   fractions of the table rather than as inches. The Generals
   Companion draws them on its own smaller board; the proportions are
   the book's and the inches below are what those proportions come to
   here, which is why Pitched Battle lands on the familiar 12".

   The dimension labels are worked out from the drawing itself, so a
   figure on the diagram can never drift away from the shape it
   measures. Maps: Generals Companion pp26-27. */
const TBL = {
  w: 72,
  h: 48
};
const DEPLOY_GEOM = {
  "pitched-battle": {
    zones: [[[0, 0], [1, 0], [1, 0.25], [0, 0.25]], [[0, 0.75], [1, 0.75], [1, 1], [0, 1]]],
    dims: [{
      x1: 0.18,
      y1: 0,
      x2: 0.18,
      y2: 0.25
    }, {
      x1: 0.82,
      y1: 0.75,
      x2: 0.82,
      y2: 1
    }]
  },
  "close-encounter": {
    zones: [[[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1]]],
    circle: {
      cx: 0.5,
      cy: 0.5,
      r: 0.25
    },
    dims: []
  },
  "opposed-flanks": {
    zones: [[[0, 0], [1, 0], [1, 0.6]], [[0, 0.4], [1, 1], [0, 1]]],
    dims: [{
      x1: 0.94,
      y1: 0,
      x2: 0.94,
      y2: 0.6
    }, {
      x1: 0.06,
      y1: 0.4,
      x2: 0.06,
      y2: 1
    }]
  },
  "meeting-engagement": {
    zones: [[[0, 0], [0.75, 0], [0.75, 0.25], [0, 0.25]], [[0.25, 0.75], [1, 0.75], [1, 1], [0.25, 1]]],
    dims: [{
      x1: 0.75,
      y1: 0.06,
      x2: 1,
      y2: 0.06
    }, {
      x1: 0,
      y1: 0.94,
      x2: 0.25,
      y2: 0.94
    }, {
      x1: 0.5,
      y1: 0.25,
      x2: 0.5,
      y2: 0.5
    }, {
      x1: 0.5,
      y1: 0.5,
      x2: 0.5,
      y2: 0.75
    }]
  },
  "mountain-pass": {
    zones: [[[0, 0], [0.25, 0], [0.25, 1], [0, 1]], [[0.75, 0], [1, 0], [1, 1], [0.75, 1]]],
    dims: [{
      x1: 0.25,
      y1: 0.5,
      x2: 0.5,
      y2: 0.5
    }, {
      x1: 0.5,
      y1: 0.5,
      x2: 0.75,
      y2: 0.5
    }]
  },
  outflank: {
    zones: [[[0.5, 0], [1, 0], [1, 1]], [[0, 0], [0.5, 1], [0, 1]]],
    dims: [{
      x1: 0,
      y1: 0.06,
      x2: 0.5,
      y2: 0.06
    }, {
      x1: 0,
      y1: 0.94,
      x2: 0.5,
      y2: 0.94
    }]
  }
};

/* What the country puts on the table. Placed from the region's own
   name so a province always plays over the same ground, and kept out
   of the deployment zones so neither side starts inside a wood.

   A pass is the exception: the terrain is the whole point of it, so
   impassable ground is laid along both long edges to make the
   corridor the deployment map assumes is there. */
const TERRAIN_KIT = {
  forest: [["wood", 4], ["hill", 1]],
  marsh: [["marsh", 3], ["wood", 1]],
  mountain: [["rocks", 3], ["hill", 2]],
  pass: [["rocks", 2]],
  "arid-hills": [["hill", 3], ["rocks", 1]],
  tundra: [["rocks", 2], ["wood", 1]],
  "chaos-waste": [["rocks", 2], ["ruin", 1]],
  farmland: [["field", 2], ["wood", 1], ["hill", 1]]
};
const TERRAIN_LOOK = {
  wood: {
    label: "Wood",
    fill: "#6f8f5f"
  },
  hill: {
    label: "Hill",
    fill: "#c2a86a"
  },
  rocks: {
    label: "Rocky ground",
    fill: "#8c8276"
  },
  marsh: {
    label: "Marsh",
    fill: "#7d8f86"
  },
  field: {
    label: "Field or farmstead",
    fill: "#c6b183"
  },
  ruin: {
    label: "Ruin",
    fill: "#9a8e86"
  },
  ridge: {
    label: "Impassable",
    fill: "#5f5a53"
  }
};
/* Candidate spots, in fractions. The centre is left for a landmark. */
const TERRAIN_SLOTS = [[0.2, 0.3], [0.2, 0.7], [0.5, 0.18], [0.5, 0.82], [0.8, 0.3], [0.8, 0.7], [0.35, 0.5], [0.65, 0.5], [0.1, 0.5], [0.9, 0.5], [0.35, 0.22], [0.65, 0.78]];
const inPoly = (x, y, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const terrainFor = (regionId, biome, deployKey) => {
  const g = DEPLOY_GEOM[deployKey];
  const out = [];
  if (biome === "pass") {
    /* The walls of the pass: impassable along both long edges, leaving
       the corridor the Mountain Pass map is drawn for. */
    out.push({
      type: "ridge",
      shape: "band",
      x: 0.5,
      y: 0.09,
      w: 0.5,
      h: 0.18
    });
    out.push({
      type: "ridge",
      shape: "band",
      x: 0.5,
      y: 0.91,
      w: 0.5,
      h: 0.18
    });
  }
  const want = [];
  for (const [type, n] of TERRAIN_KIT[biome] || []) for (let i = 0; i < n; i++) want.push(type);
  const h = hashOf(regionId || "road");
  const free = TERRAIN_SLOTS.filter(([x, y]) => !(g || {
    zones: []
  }).zones.some(z => inPoly(x, y, z)) && !(biome === "pass" && (y < 0.2 || y > 0.8)));
  const pool = free.length ? free : TERRAIN_SLOTS;
  const used = new Set();
  want.forEach((type, i) => {
    let k = (h >> i * 2) % pool.length;
    for (let t = 0; t < pool.length && used.has(k); t++) k = (k + 1) % pool.length;
    used.add(k);
    const [x, y] = pool[k];
    const size = 0.09 + (h >> i * 3) % 4 * 0.012;
    out.push({
      type,
      shape: "blob",
      x,
      y,
      w: size * (type === "field" ? 1.5 : 1.15),
      h: size * 1.25
    });
  });
  return out;
};
const DEPLOYMENT_OF_BIOME = {
  pass: "mountain-pass",
  forest: "close-encounter",
  marsh: "close-encounter",
  mountain: "opposed-flanks",
  "arid-hills": "opposed-flanks",
  "chaos-waste": "outflank",
  tundra: "outflank",
  farmland: "pitched-battle"
};

/* One of the Companion's three Random Happenings tables, chosen by
   the country rather than rolled. The effects are summarised in our
   own words so that a sheet taken to the table is usable without the
   book open beside it; the book is still the authority, and the page
   is given every time. */
const HAPPENINGS = {
  weather: {
    name: "Disruptive Weather",
    page: 39,
    /* The only one of the three rolled once, before anything else
       happens, and then fixed for the game — so the app can roll it
       and hand both players the answer. The other two are rolled at
       the table as play throws them up: the Chaos of War from the
       second turn onwards and only when the D6 beats the turn number,
       Wilderness Terrain whenever a unit ends its move in a feature.
       Neither can be settled in advance, so both keep their table. */
    once: true,
    when: "Rolled before deployment. Whatever comes up stays for the whole game.",
    rolls: [["Heavy Downpour", "Every unit is -1 Movement, to a minimum of 1, and Swiftstride cannot be used. Fly does not get you out of it."], ["Fierce Gale", "Missile weapons of Strength 5 or less lose 6\" of range, to a minimum of 3\"."], ["Scorching Heat", "At the start of each of your turns roll a D6 for each of your units. On a 1, D3 of its models must pass a Toughness test or lose a Wound — on a 1 or 2 if they wear heavy armour, full plate or barding."], ["Lightning Strikes", "At the start of each of your turns roll a D6. On a 1 or 2 one of your units, chosen at random, takes D6 Strength 4 hits at AP -1."], ["Dust Devil", "A 3\" blast in the centre of the table scatters D6\" every Start of Turn. Anything it moves over or that moves through it is at -1 Weapon Skill and Ballistic Skill, minimum 1, until the next Start of Turn."], ["Freezing Winds", "At the start of each of your turns roll a D6 for each of your units. On a 1 it must pass a Leadership test or do nothing that turn but compulsory moves."]]
  },
  wilderness: {
    name: "Wilderness Terrain",
    page: 40,
    when: "Roll a D6 when a unit ends its move in a natural terrain feature, or deploys in one, to find out what is in there.",
    rolls: [["Briar Patch", "Difficult terrain — but dangerous terrain to anything that marches, charges, flees or pursues through it."], ["Defensive Position", "A unit in it counts as defending a linear obstacle, and anything that charges a unit in it becomes Disrupted."], ["Toxic Spores", "Every model ending its move wholly inside must pass a Toughness test or lose a Wound."], ["Lingering Magic", "Units within it have Magic Resistance (1)."], ["Healing Herbs", "One model in the feature — not in combat, not fleeing, not Stupid — regains a lost Wound, now and at each Start of Turn."], ["Troll's Lair", "An Enraged Troll is in there, and it has effectively charged the unit that disturbed it. Fight a round at once. If the unit wins the Troll is removed; if the Troll wins it stays and guards the place."]]
  },
  chaos: {
    name: "The Chaos of War",
    page: 41,
    when: "From their second turn, whoever took the first turn rolls a D6 at the start of each of their turns. If it is equal to or under the turn number, their opponent rolls on the table — re-rolling anything that has come up already.",
    rolls: [["Aetheric Instability", "Any natural double 1, 2 or 3 on a Casting roll is a miscast; any natural double 4, 5 or 6 is a perfect invocation."], ["Misplaced Resources", "A lost baggage cart arrives: scatter from the centre of the table to the edge. Roll off — the winner owns it and must get it away, the loser must destroy it."], ["Dwindling Ammunition", "Missile weapons can only be fired every other turn. Shoot on your first turn and that weapon is silent until your third."], ["Treasures of the Backcountry", "For the rest of the game treasure troves are worth 20 victory points and strategic landmarks 50."], ["Drawn-out Conflict", "A prolonged battle of attrition: the game runs six rounds rather than the usual five — unless one side concedes first, or you reach the time limit you agreed."], ["Wandering Mercenaries", "Ten Wandering Mercenaries offer their services. Roll off; the winner gains the unit, arriving from any table edge outside a deployment zone. On a tie both players get one. Worth 50 points for victory points."]]
  }
};
const HAPPENING_OF_BIOME = {
  forest: "wilderness",
  marsh: "wilderness",
  mountain: "wilderness",
  pass: "wilderness",
  tundra: "weather",
  "chaos-waste": "weather",
  "arid-hills": "weather",
  farmland: "chaos"
};

/* Who moves first. The book rolls off for this; the Companion's own
   scenarios override it whenever the story says who was ready and who
   was caught, which is what we do here. The motive already knows. */
const FIRST_TURN = {
  "property-damage": {
    who: "attackers",
    why: "they chose the moment"
  },
  "conquer-new-lands": {
    who: "attackers",
    why: "the march was theirs to time"
  },
  "nowhere-to-run": {
    who: "cornered",
    why: "desperate men do not wait"
  },
  "border-dispute": {
    who: "claimant",
    why: "they were standing on it first"
  },
  "access-rights": {
    who: "roll",
    why: "neither of you expected the other"
  },
  "lost-riches": {
    who: "roll",
    why: "neither of you expected the other"
  }
};

/* "All games of Battle March last for five rounds, until one side
   concedes, or until the agreed time limit is reached" — Companion
   p27. Every game, whatever is being fought over. Six rounds happens
   only when Drawn-out Conflict comes up on the Chaos of War table. */
const BATTLE_MARCH_ROUNDS = 5;
const roundsFor = () => BATTLE_MARCH_ROUNDS;

/* What is actually being fought over. The book rolls a D6 for this
   before deployment; we take it from the region instead, so a place
   always has the same prize in it and Black Fire Pass is still Black
   Fire Pass the fourth time somebody marches into it. */
const hashOf = s => {
  let h = 2166136261;
  for (let i = 0; i < (s || "").length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};
const LANDMARK_PROPS = [{
  name: "Magic in the Air",
  effect: "The landmark and everything within 6\" of it has Magic Resistance (-2)."
}, {
  name: "Righteous Zeal",
  effect: "Units wholly within 6\" of the landmark have Frenzy."
}, {
  name: "We're Not Leaving",
  effect: "Units wholly within 6\" of the landmark are Stubborn."
}];
const objectiveFor = regionId => {
  const h = hashOf(regionId || "road");
  const r = h % 6; // stands in for the D6
  if (r < 2) return {
    kind: "troves",
    n: 2,
    name: "Two treasure troves",
    note: "Worth 10 victory points each, to whoever holds them at the end of their turn."
  };
  if (r < 4) return {
    kind: "troves",
    n: 3,
    name: "Three treasure troves",
    note: "Worth 10 victory points each, to whoever holds them at the end of their turn."
  };
  const prop = LANDMARK_PROPS[Math.floor(h / 6) % 3];
  return {
    kind: "landmark",
    n: 1,
    name: "One strategic landmark",
    prop,
    note: "Worth 25 victory points at the end of each turn to whoever holds it."
  };
};

/* A table the book rolls once before the battle, rolled here instead.
   The seed is the battle itself, so every player's screen and every
   reload show the same weather — the alternative is two people
   reading different rules off the same briefing. */
const rolledOnce = (table, seed) => {
  if (!table || !table.once) return null;
  const n = hashOf(`weather:${seed}`) % 6 + 1;
  const [name, effect] = table.rolls[n - 1];
  return {
    n,
    name,
    effect
  };
};
const scenarioFor = (b, muster) => {
  if (!b || !b.motive || !MOTIVES[b.motive.key]) return null;
  const m = b.motive;
  const biome = b.region ? BIOME_OF[b.region] : null;
  const dep = m.road ? "meeting-engagement" : DEPLOYMENT_OF_BIOME[biome] || "pitched-battle";
  const hap = m.road ? "chaos" : HAPPENING_OF_BIOME[biome] || "chaos";
  const ft = FIRST_TURN[m.key] || FIRST_TURN["lost-riches"];
  /* Whoever the motive points at, if they are actually in this fight. */
  const pick = ft.who === "attackers" ? m.attackers || [] : ft.who === "cornered" ? m.cornered || [] : ft.who === "claimant" ? [m.claimant].filter(Boolean) : [];
  /* Only a distinction if it picks out some and not all of them: two
     armies that both marched in have no claim on the first turn over
     each other, so that falls back to a roll like any other surprise. */
  const first = pick.filter(id => (m.generals || []).includes(id));
  const decisive = first.length > 0 && first.length < (m.generals || []).length;
  return {
    motive: MOTIVES[m.key],
    deployKey: dep,
    objective: objectiveFor(b.region),
    deployment: DEPLOYMENTS[dep],
    happening: HAPPENINGS[hap],
    rolled: rolledOnce(HAPPENINGS[hap], b.region || `road:${b.road}`),
    rounds: roundsFor(),
    points: muster,
    table: tableFor(muster),
    format: formatFor(muster),
    first: decisive ? first : null,
    // null means roll for it
    firstWhy: decisive ? ft.why : ft.who === "roll" ? ft.why : "neither of you came on the other unawares"
  };
};

/* ---- the favour of Athel Loren --------------------------------------
   The Wood Elves' own track. Athel Loren tolerates its elves rather
   than belongs to them, and what it watches is not whether they win
   but what kind of country they are taking. Hold the wild places and
   the forest stirs and sends its own to fight beside you; go
   conquering across tilled fields and it withdraws, until there is
   nothing in your army but elves.

   Every other faction's track will reward a thing a player does in a
   battle. This one rewards where they choose to stand, which makes a
   Wood Elf the only general on the board with a wrong kind of ground. */
const isWoodElf = g => !!g && /wood\s*el[fv]/i.test(g.faction || "");

/* What the forest makes of a province. It loves the wild places —
   wood, mire and the dry hills nothing has ever ploughed — has no use
   for tilled fields or blighted ones, and no opinion at all about
   rock and ice. */
const FAVOUR_GROUND = {
  forest: 1,
  marsh: 1,
  "arid-hills": 1,
  farmland: -1,
  "chaos-waste": -1
};

/* Two of the dry-hill provinces are too wide, too far south and too
   bare for Athel Loren to have a view on them. They are named here
   rather than given a ground of their own, which would change the
   terrain their battles are fought over. */
const FAVOUR_LAND = {
  "t-the-badlands": 0,
  "t-estalia": 0
};

/* Seven moods, and the forest changes its mind by one step a round, so
   a Wood Elf can feel it turning and has time to answer. */
const FAVOUR_STEPS = [{
  n: 3,
  name: "The Hunt Rides",
  table: "The forest sends its own. Field tree spirits up to a tenth of the muster, free and over and above your points."
}, {
  n: 2,
  name: "The Groves Stir",
  table: "Field tree spirits up to a twentieth of the muster, free and over and above your points."
}, {
  n: 1,
  name: "Watched Kindly",
  table: "Once terrain is placed, add one more wood anywhere outside a deployment zone."
}, {
  n: 0,
  name: "The Forest Is Silent",
  table: "Athel Loren is neither with you nor against you. Nothing changes."
}, {
  n: -1,
  name: "Branches Turn",
  table: "You place no woods when terrain is set. What grows here does not grow for you."
}, {
  n: -2,
  name: "The Wood Withdraws",
  table: "No tree spirits may be mustered. You fight with elves alone."
}, {
  n: -3,
  name: "Forsaken",
  table: "No tree spirits, and every wood on the table is dangerous terrain to your units as well as to theirs."
}];
const FAVOUR_MIN = -3;
const FAVOUR_MAX = 3;
const favourStep = n => FAVOUR_STEPS.find(s => s.n === n) || FAVOUR_STEPS[3];
const favourOf = (c, gid) => {
  const v = (c && c.favour || {})[gid];
  return Number.isFinite(v) ? Math.max(FAVOUR_MIN, Math.min(FAVOUR_MAX, v)) : 0;
};

/* Which way the forest leans this round, from the ground held. The
   sign is all that matters: the mood moves a step, not a number, so a
   sprawling empire of fields is no worse than a small one — it is the
   kind of ground that counts, not the acreage. */
/* What the forest counts a single province as, by name, so a player
   can look at any territory and know which way it pulls without
   working it out from the ground type. */
const favourValue = tid => {
  const named = FAVOUR_LAND[tid];
  return Number.isFinite(named) ? named : FAVOUR_GROUND[BIOME_OF[tid]] || 0;
};
const landClass = tid => {
  const v = favourValue(tid);
  if (v > 0) return "The Wild";
  if (v < 0) return BIOME_OF[tid] === "chaos-waste" ? "Blighted Land" : "Tilled Land";
  return null;
};
const favourLean = (ownership, gid) => {
  let n = 0;
  for (const [tid, owner] of Object.entries(ownership || {})) {
    if (owner !== gid) continue;
    n += favourValue(tid);
  }
  return n === 0 ? 0 : n > 0 ? 1 : -1;
};

/* ---- Full Tilt ------------------------------------------------------
   The Bretonnian track. When there are no wars to keep them occupied,
   the knights of Bretonnia hold tourneys, so an army standing still in
   its own country holds one instead of letting the camp rot — and what
   its knights win or lose at the tilt stays with them for good.

   The jousting rules are Games Workshop's Full Tilt, a free download.
   What is here is the machinery to play it: the wording of the virtues
   and ploys is ours, and the numbers are theirs. */
const isBretonnian = g => !!g && /bretonn/i.test(g.faction || "");

/* Dealt one per knight from a deck of eight, in secret. */
const VIRTUES = [{
  n: 1,
  name: "Devotion",
  note: "Begins with three of the Lady's favours rather than rolling for them."
}, {
  n: 2,
  name: "Discipline",
  note: "Hours in the tiltyard: never has to test to stay in the saddle."
}, {
  n: 3,
  name: "Impetuous Knight",
  note: "Spurs on regardless of the ploy, and always strikes first."
}, {
  n: 4,
  name: "Knightly Ardour",
  note: "Enters the lists with such vigour that the first pass wounds on a 3+."
}, {
  n: 5,
  name: "Noble Disdain",
  note: "Shrugs off the first wound entirely, with a great show of indifference."
}, {
  n: 6,
  name: "Purity",
  note: "May never swipe or dodge, but such faith re-rolls a failed save."
}, {
  n: 7,
  name: "Valour",
  note: "A favourite of the crowd, and begins with D3+1 of the Lady's favours."
}, {
  n: 8,
  name: "Jousting Virtue",
  note: "The lance never misses. Only one knight in a team may carry it."
}];

/* Chosen in secret each pass and revealed together. The number is also
   the order of striking: lower goes first. */
const PLOYS = [{
  n: 1,
  name: "Aim for Shield",
  act: "aims for the shield",
  note: "Everything behind the strike. Hits on 4+, wounds on 4+."
}, {
  n: 2,
  name: "Aim for Helm",
  act: "aims for the helm",
  note: "Hard to find, but it tells. Hits on 4+, wounds on 3+."
}, {
  n: 3,
  name: "Aim for Crest",
  act: "levels at the crest",
  note: "Dishonour them. Hits on 5+, and a 4+ takes the crest off for two lances. Once a joust."
}, {
  n: 4,
  name: "Swipe",
  act: "winds up a swipe",
  note: "Not considered honourable. Hits on 3+, but slow with it."
}, {
  n: 5,
  name: "Dodge",
  act: "sits back to dodge",
  note: "No honour at all. You do not strike, and they hit you only on a 6+."
}];
const d6 = () => 1 + Math.floor(Math.random() * 6);
const d3 = () => 1 + Math.floor(Math.random() * 3);

/* Shuffle a deck of eight and deal three, so no team carries the same
   virtue twice and only one knight can hold the Jousting Virtue. */
const dealVirtues = () => {
  const deck = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3);
};
const makeKnight = (name, virtue) => ({
  name,
  virtue,
  favours: virtue === 1 ? 3 : virtue === 7 ? d3() + 1 : d3(),
  wounds: 0,
  out: false
});

/* One knight's strike in a pass. Returns what happened and what it
   cost, so the tilt yard can narrate it rather than just score it.

   Favours are the Lady's, and spent greedily: a failed roll that still
   matters is re-rolled while any remain, taking the second result
   whatever it is, as the rules require. The knight's own choice in all
   this is the ploy; the favours look after themselves. */
const strike = (me, them, ploy, firstPass, spend) => {
  const out = {
    lances: 0,
    wound: false,
    unhorsed: false,
    log: []
  };
  if (ploy === 5) {
    out.log.push(`${me.name} dodges, and does not strike.`);
    return out;
  }
  const theirDodge = them.ploy === 5;
  const auto = me.virtue === 8;
  /* A knight entitled to an automatic hit must still find a dodging
     opponent, and that is the one thing the lance cannot be sure of. */
  const need = theirDodge ? auto ? 3 : 6 : ploy === 3 ? 5 : ploy === 4 ? 3 : 4;
  let hit = auto && !theirDodge;
  if (!hit) {
    let r = d6();
    if (r < need && spend(me)) {
      out.log.push(`${me.name} calls upon the Lady.`);
      r = d6();
    }
    hit = r >= need;
    out.log.push(`${me.name} ${hit ? "finds the mark" : "misses"} (${r}, needing ${need}+).`);
  } else {
    out.log.push(`${me.name}'s lance cannot miss.`);
  }
  if (!hit) return out;

  /* Striking the crest is its own thing: no wound, but two lances. */
  if (ploy === 3) {
    let r = d6();
    if (r < 4 && spend(me)) {
      out.log.push(`${me.name} calls upon the Lady.`);
      r = d6();
    }
    if (r >= 4) {
      out.crest = true;
      out.lances = 2;
      out.log.push(`${me.name} takes the crest clean off — worth two lances.`);
    } else {
      out.log.push(`The crest holds (${r}, needing 4+).`);
    }
    return out;
  }
  const woundOn = ploy === 2 ? 3 : firstPass && me.virtue === 4 ? 3 : 4;
  let w = d6();
  if (w < woundOn && spend(me)) {
    out.log.push(`${me.name} calls upon the Lady.`);
    w = d6();
  }
  if (w < woundOn) {
    out.log.push(`The lance glances away (${w}, needing ${woundOn}+).`);
    return out;
  }

  /* A lance counts as broken on a hit that would wound, saved or not. */
  out.lances = 1;
  out.log.push(`A lance shatters on ${them.name} (${w}, needing ${woundOn}+).`);
  let s = d6();
  if (s < 4 && them.virtue === 6) {
    out.log.push(`${them.name}'s faith turns the point aside.`);
    s = d6();
  }
  if (s < 4 && spend(them)) {
    out.log.push(`${them.name} calls upon the Lady.`);
    s = d6();
  }
  if (s >= 4) {
    out.log.push(`${them.name} turns it aside (${s}).`);
    return out;
  }
  if (them.virtue === 5 && them.wounds === 0 && !them.disdained) {
    them.disdained = true;
    out.log.push(`${them.name} shrugs the blow off as though it were nothing.`);
    return out;
  }
  out.wound = true;
  out.log.push(`${them.name} is wounded.`);

  /* The first wound puts a knight in danger of the ground, and the
     ground at a gallop is worse than the lance. */
  if (them.wounds === 0) {
    if (them.virtue === 2) {
      out.log.push(`${them.name} keeps the saddle without needing to try.`);
    } else {
      let u = d6();
      if (u < 4 && spend(them)) {
        out.log.push(`${them.name} calls upon the Lady.`);
        u = d6();
      }
      if (u < 4) {
        out.unhorsed = true;
        out.log.push(`${them.name} goes down at full gallop and is carried from the field.`);
      } else {
        out.log.push(`${them.name} reels but holds on (${u}).`);
      }
    }
  }
  return out;
};

/* Which ploys a knight may choose. Purity forbids the two dishonest
   ones, and the crest can only be struck off once in a joust. */
const ploysFor = (k, crestGone) => PLOYS.filter(p => !(k.virtue === 6 && (p.n === 4 || p.n === 5)) && !(p.n === 3 && crestGone));

/* The rival dukedom picks honourably and without much cunning: mostly
   the shield and the helm, the crest when the chance is there, and
   rarely anything it would be ashamed of. */
const rivalPloy = (k, crestGone) => {
  const open = ploysFor(k, crestGone);
  const weight = n => n === 1 ? 4 : n === 2 ? 4 : n === 3 ? 3 : n === 4 ? 2 : 1;
  const total = open.reduce((s, p) => s + weight(p.n), 0);
  let r = Math.random() * total;
  for (const p of open) {
    r -= weight(p.n);
    if (r <= 0) return p.n;
  }
  return open[0].n;
};

/* One pass of a joust: both lances are levelled, the ploys are turned
   over, and whoever the ploys say goes first goes first. */
const resolvePass = (t, myPloy) => {
  const j = t.jousts[t.j];
  const me = {
    ...t.mine[t.j]
  };
  const them = {
    ...t.theirs[t.j]
  };
  const theirPloy = rivalPloy(them, j.crestGone.theirs);
  me.ploy = myPloy;
  them.ploy = theirPloy;
  const spend = k => k.favours > 0 ? (k.favours--, true) : false;
  const log = [`Pass ${t.pass + 1}. ${me.name} ${PLOYS[myPloy - 1].act}; ${them.name} ${PLOYS[theirPloy - 1].act}.`];

  /* Impetuous spurs on whatever the ploys say. If both are impetuous,
     or both chose alike, it comes down to a roll as it would. */
  const imp = k => k.virtue === 3;
  let mineFirst;
  if (imp(me) !== imp(them)) mineFirst = imp(me);else if (myPloy !== theirPloy) mineFirst = myPloy < theirPloy;else mineFirst = d6() >= 4;
  const order = mineFirst ? [[me, them, true], [them, me, false]] : [[them, me, false], [me, them, true]];
  const lances = {
    ...j.lances
  };
  for (const [a, b, isMine] of order) {
    if (a.out || b.out) continue;
    const r = strike(a, b, a.ploy, t.pass === 0, spend);
    log.push(...r.log);
    if (r.crest) isMine ? j.crestGone.mine = true : j.crestGone.theirs = true;
    if (r.lances) lances[isMine ? "mine" : "theirs"] += r.lances;
    if (r.wound) b.wounds += 1;
    if (r.unhorsed) {
      b.wounds = 2;
      b.out = true;
    }
    if (b.wounds >= 2) b.out = true;
  }
  const mine = [...t.mine];
  mine[t.j] = me;
  const theirs = [...t.theirs];
  theirs[t.j] = them;
  const jousts = [...t.jousts];

  /* An unhorsing takes the joust outright; otherwise three passes and
     the broken lances decide it. */
  let winner = null,
    done = false;
  if (me.out && them.out) {
    winner = "draw";
    done = true;
  } else if (them.out) {
    winner = "mine";
    done = true;
  } else if (me.out) {
    winner = "theirs";
    done = true;
  } else if (t.pass >= 2) {
    done = true;
    winner = lances.mine > lances.theirs ? "mine" : lances.theirs > lances.mine ? "theirs" : "draw";
  }
  if (done) {
    const hi = Math.max(lances.mine, lances.theirs),
      lo = Math.min(lances.mine, lances.theirs);
    const score = (a, b) => `${a} lance${a === 1 ? "" : "s"} to ${b}`;
    log.push(winner === "draw" ? `The joust is drawn, ${score(lances.mine, lances.theirs)}.` : `${winner === "mine" ? me.name : them.name} takes the joust, ${score(hi, lo)}.`);
  }
  jousts[t.j] = {
    ...j,
    lances,
    winner,
    done
  };
  const lastJoust = t.j >= 2;
  const next = {
    ...t,
    mine,
    theirs,
    jousts,
    j: done && !lastJoust ? t.j + 1 : t.j,
    pass: done ? 0 : t.pass + 1,
    log: [...t.log, ...log],
    done: done && lastJoust
  };
  if (next.done) {
    const won = jousts.filter(x => x.winner === "mine").length;
    const lost = jousts.filter(x => x.winner === "theirs").length;
    next.result = won > lost ? "win" : lost > won ? "loss" : "draw";
    next.outcome = tourneyOutcome(next);
  }
  return next;
};

/* What a knight carries away from the lists. Honour and disgrace are
   the same coin: a name, and one small permanent change to a character
   in the army. Nothing here is a re-roll — a thing you spend once and
   forget is not a reputation.

   They are rolled rather than chosen, so a tourney is a risk taken and
   not a shopping trip, and so that the same knight does not end the
   campaign with the same three honours every time. */
const HONOURS = [{
  n: 1,
  name: "Favoured of the Lady",
  effect: "+1 Leadership."
}, {
  n: 2,
  name: "Champion of the Lists",
  effect: "+1 Weapon Skill."
}, {
  n: 3,
  name: "Spurs of the Tourney Ground",
  effect: "+1 Initiative."
}, {
  n: 4,
  name: "The Gilded Harness",
  effect: "+1 to armour value. The duke's own armourers saw to it."
}, {
  n: 5,
  name: "Acclaim Across the Dukedoms",
  effect: "May carry 10 points of magic items beyond what the list allows."
}, {
  n: 6,
  name: "The Unbroken Lance",
  effect: "+1 Strength on any turn this character charges."
}];
const DISGRACES = [{
  n: 1,
  name: "Shamed in the Lists",
  effect: "-1 Leadership."
}, {
  n: 2,
  name: "Unhorsed Before the Court",
  effect: "-1 Weapon Skill."
}, {
  n: 3,
  name: "An Old Injury",
  effect: "-1 Initiative."
}, {
  n: 4,
  name: "A Cracked Harness",
  effect: "-1 to armour value, and no armourer will touch it."
}, {
  n: 5,
  name: "The Duke's Displeasure",
  effect: "May carry 10 points fewer of magic items than the list allows."
}, {
  n: 6,
  name: "Whispers at Court",
  effect: "May not be the army's General while any other character could be."
}];
const HONOUR_CAP = 3;
const RIVAL_HOUSES = ["Montfort", "Quenelles", "Bastonne", "Lyonesse", "Couronne", "Parravon", "Bordeleaux", "Artois", "Carcassonne", "Aquitaine", "Gisoreux", "Brionne"];
const KNIGHT_FIRST = ["Agravain", "Bohemond", "Calard", "Денис", "Edouard", "Foucaud", "Gaubert", "Huebald", "Jourdain", "Lambert", "Maldred", "Odo", "Perrin", "Raimond", "Sauvage", "Tancred", "Valmir", "Yvain", "Armand", "Girard", "Thierry", "Reynard"].filter(n => /^[A-Za-z]/.test(n));
const KNIGHT_OF = ["the Blue Vale", "Ash Ford", "Thornmere", "the Grey Marches", "Rosaile", "Beauclair", "the Silver Lake", "Hartwood", "Vellaine", "the Long Weir", "Sablemont", "the Nine Oaks", "Castelmaine", "the Fallow Reach"];
const pick = xs => xs[Math.floor(Math.random() * xs.length)];
const knightName = used => {
  for (let i = 0; i < 40; i++) {
    const n = `${pick(KNIGHT_FIRST)} of ${pick(KNIGHT_OF)}`;
    if (!used.has(n)) {
      used.add(n);
      return n;
    }
  }
  return `${pick(KNIGHT_FIRST)} the Younger`;
};

/* Three knights ride for you, and they are the same three every time:
   characters in your army rather than names drawn out of a hat, so a
   record follows them from one tourney to the next. Any seats not yet
   filled are filled with household knights, and every name can be
   changed to whatever is actually painted on the base. */
const ensureRetinue = list => {
  const used = new Set((list || []).map(k => k.name));
  const out = [...(list || [])].slice(0, 3);
  while (out.length < 3) {
    out.push({
      id: `k${Date.now().toString(36)}${out.length}${Math.floor(Math.random() * 1e4)}`,
      name: knightName(used),
      honours: [],
      disgraces: []
    });
  }
  return out;
};
const newTourney = (generalId, region, retinue) => {
  const used = new Set();
  const roster = ensureRetinue(retinue);
  const mine = dealVirtues().map((v, i) => ({
    ...makeKnight(roster[i].name, v),
    id: roster[i].id,
    honours: roster[i].honours || [],
    disgraces: roster[i].disgraces || []
  }));
  const team = () => dealVirtues().map(v => makeKnight(knightName(used), v));
  return {
    generalId,
    region,
    house: pick(RIVAL_HOUSES),
    roster,
    mine,
    theirs: team(),
    jousts: [0, 1, 2].map(() => ({
      lances: {
        mine: 0,
        theirs: 0
      },
      crestGone: {
        mine: false,
        theirs: false
      },
      winner: null,
      done: false
    })),
    j: 0,
    pass: 0,
    log: [],
    done: false,
    result: null,
    outcome: null
  };
};

/* How well a knight rode: the joust first, then lances, and a knight
   carried from the field below one who stayed up. Used only to pick
   which of the three the honour or the disgrace lands on. */
const knightScore = (t, i) => {
  const j = t.jousts[i];
  const w = j.winner === "mine" ? 2 : j.winner === "draw" ? 1 : 0;
  return w * 100 + j.lances.mine - (t.mine[i].out ? 10 : 0);
};

/* What the day comes to. It happens to one knight: the one who rode
   best on a win, the one who rode worst on a loss. A draw is a draw.

   The best knight sheds a mark if he is carrying one and is raised if
   he is not, so a disgrace is something you ride back from — but only
   the knight who earned the day gets the benefit of it, which keeps
   honours and disgraces in rough balance over a campaign rather than
   letting one bad knight soak up every win the army manages.

   Both are capped. A knight can only be raised so far, and the court
   can only think so little of him. */
const DISGRACE_CAP = 3;
const tourneyOutcome = t => {
  const order = [0, 1, 2].sort((a, b) => knightScore(t, b) - knightScore(t, a));
  if (t.result === "draw") return {
    kind: "none"
  };
  if (t.result === "win") {
    const best = order[0];
    const held = t.mine[best].disgraces || [];
    if (held.length) return {
      kind: "redeem",
      knight: best,
      mark: held[held.length - 1]
    };
    if ((t.mine[best].honours || []).length >= HONOUR_CAP) return {
      kind: "none",
      full: true
    };
    return {
      kind: "honour",
      knight: best,
      mark: 1 + Math.floor(Math.random() * HONOURS.length)
    };
  }

  /* The worst of the day wears it, unless the court has already said
     all it can about him, in which case it falls on the next worst. */
  const taker = [...order].reverse().find(i => (t.mine[i].disgraces || []).length < DISGRACE_CAP);
  if (taker === undefined) return {
    kind: "none",
    sunk: true
  };
  return {
    kind: "disgrace",
    knight: taker,
    mark: 1 + Math.floor(Math.random() * DISGRACES.length)
  };
};

/* ---- Da Biggest an' Da Best -----------------------------------------
   The Greenskin track, and the exact opposite of Bretonnia's. An Orc
   gets bigger by fighting, so a Warboss grows with every battle his
   army has, won or lost — a good scrap is a good scrap.

   The jeopardy is not the enemy, it is the tribe. A boss who stops
   fighting has lads with nothing to do and time to think about who is
   really in charge, and the bigger he has got the better a prize his
   job looks. So the growth and the danger run off the same thing: keep
   fighting and you keep growing, stop and somebody comes for you. */
const isGreenskin = g => !!g && /(orc|goblin|greenskin)/i.test(g.faction || "");

/* Cumulative: a boss at the top has everything below him as well. */
const WAAAGH_TIERS = [{
  at: 0,
  name: "Just Anuvver Boss",
  gain: null
}, {
  at: 3,
  name: "Gettin' a Reputation",
  gain: "+1 Leadership. The lads have started listening."
}, {
  at: 6,
  name: "Big an' Mean",
  gain: "+1 Strength."
}, {
  at: 9,
  name: "Dead 'Ard",
  gain: "+1 Wound."
}, {
  at: 12,
  name: "Da Biggest an' Da Best",
  gain: "+1 Attack."
}];
const WAAAGH_MAX = 14;
const tierIndex = size => {
  let i = 0;
  WAAAGH_TIERS.forEach((t, k) => {
    if (size >= t.at) i = k;
  });
  return i;
};
const waaaghOf = (c, gid) => {
  const w = (c && c.waaagh || {})[gid] || {};
  return {
    size: Math.max(0, Math.min(WAAAGH_MAX, Number.isFinite(w.size) ? w.size : 0)),
    boss: w.boss || null,
    unitId: w.unitId || null,
    restless: Number.isFinite(w.restless) ? w.restless : 0
  };
};
const ORC_NAMES = ["Gurzag", "Morglum", "Uzgob", "Grimgor", "Throgg", "Azhag", "Dregg", "Krusha", "Snagga", "Borgut", "Wazzok", "Ugrok", "Gnashrak", "Skabnoze", "Zarkrag", "Hakka"];
const ORC_EPITHETS = ["da Basher", "Skullsplitta", "Iron-Gob", "da Mangler", "Bonebreaka", "Three-Teef", "da Stomper", "Red-Eye", "Choppaface", "da Loud", "Git-Grinda", "Bigfist"];
const orcName = () => `${pick(ORC_NAMES)} ${pick(ORC_EPITHETS)}`;

/* A boss who stops fighting gets challenged. Two rounds without a
   scrap is long enough for the idea to occur to somebody, and a boss
   worth challenging has to be worth the trouble. */
const CHALLENGE_AFTER = 2;
const CHALLENGE_FROM_SIZE = 3;
/* Settling a challenge settles nothing: the lads are still bored, and
   the next one who fancies it is bolder than the last. Only an actual
   battle puts the counter back to nothing, which is the whole point —
   there is no way to hold the job except to keep finding fights. */
const RESTLESS_CAP = 6;
const DEPOSED_SIZE = 3;
const SEND_OFF_COST = 3;

/* The scrap. The boss brings what he has grown into; the challenger
   brings how long the lads have been standing about. Ties go to the
   boss, because he is already holding the stick. */
const settleChallenge = (size, restless, fight) => {
  if (!fight) {
    return {
      fought: false,
      kept: true,
      size: Math.max(0, size - SEND_OFF_COST),
      log: [`The boyz are sent off to find their own fights, and they take a good few of the lads with them.`]
    };
  }
  const bossRoll = d6(),
    bossBonus = tierIndex(size);
  const rivalRoll = d6(),
    rivalBonus = restless;
  const boss = bossRoll + bossBonus,
    rival = rivalRoll + rivalBonus;
  const kept = boss >= rival;
  return {
    fought: true,
    kept,
    size: kept ? Math.min(WAAAGH_MAX, size + 1) : DEPOSED_SIZE,
    log: [`The boss swings: ${bossRoll}${bossBonus ? ` and ${bossBonus} for being that big` : ""} — ${boss}.`, `The challenger swings: ${rivalRoll}${rivalBonus ? ` and ${rivalBonus} for how bored the lads are` : ""} — ${rival}.`, kept ? `The boss puts him down in front of everybody, and gets a bit bigger on the strength of it.` : `The boss goes down, and does not get up. There is a new boss.`]
  };
};

/* ---- the Roll of Honour ---------------------------------------------
   The High Elf track. Where a Chaos champion is given gifts at random
   and an Orc simply grows, a prince of Ulthuan says beforehand what he
   intends to do, in front of everybody, and is held to it. Nothing is
   rolled on the way in; the only question is whether he does it.

   Every deed is checked against the tally that gets filled in after
   the game anyway — units slain, units lost, the warlord felled,
   standards taken, who won — so nobody has to adjudicate anything and
   there is nothing new to write down.

   It mirrors the tourney deliberately. An achieved deed is inscribed
   and cannot be claimed twice; a broken word is a small permanent
   mark, rolled, capped, and struck off by a later deed if the prince
   declares it to that purpose instead of to his own glory. */
const isHighElf = g => !!g && /high elf|high elves/i.test(g.faction || "");

/* The tally's own num() lives inside the component; the deeds are
   checked out here, so they need their own. */
const tnum = v => v === "" || v === null || v === undefined ? 0 : Number(v) || 0;
const DEEDS = [{
  n: 1,
  name: "Cut off the head!",
  says: "I will bring down the one who leads them.",
  needs: "Fell the General.",
  gain: "+1 Weapon Skill.",
  met: l => !!l.warlord
}, {
  n: 2,
  name: "Burn their banners!",
  says: "I will take their standards from them.",
  needs: "Take two standards in a single game.",
  gain: "+1 Wound.",
  met: l => tnum(l.banners) >= 2
}, {
  n: 3,
  name: "Show them our skill!",
  says: "I will win this, and I will bring them home.",
  needs: "Win a game having lost no more than two units.",
  gain: "+1 Leadership.",
  met: (l, ctx) => ctx.won && tnum(l.lost) <= 2
}, {
  n: 4,
  name: "Drive them back!",
  says: "I will break five of their companies before the day is out.",
  needs: "Slay five units in a single game.",
  gain: "+1 Attack.",
  met: l => tnum(l.slain) >= 5
}, {
  n: 5,
  name: "Bring honour to Ulthuan!",
  says: "This one has beaten me before. Not again.",
  needs: "Beat someone who has beaten you before.",
  gain: "+1 Initiative.",
  met: (l, ctx) => ctx.won && ctx.repaid
}, {
  n: 6,
  name: "The Lion roars!",
  says: "Not one of mine will fall.",
  needs: "Win a game without losing any units.",
  gain: "+1 to armour value.",
  met: (l, ctx) => ctx.won && tnum(l.lost) === 0
}];
const BROKEN_WORDS = [{
  n: 1,
  name: "A Promise Unkept",
  effect: "-1 Leadership."
}, {
  n: 2,
  name: "The Court's Doubt",
  effect: "-1 Weapon Skill."
}, {
  n: 3,
  name: "A Name Diminished",
  effect: "-1 Initiative."
}, {
  n: 4,
  name: "The Ithilmar Reclaimed",
  effect: "-1 to armour value. The finer harness has gone to someone thought worthier of it."
}, {
  n: 5,
  name: "Spears Withheld",
  effect: "May carry 10 points fewer of magic items than the list allows."
}, {
  n: 6,
  name: "Passed Over",
  effect: "May not be the army's General while any other character could be."
}];
const BROKEN_CAP = 3;
const ELF_NAMES = ["Aenarion", "Caradryel", "Eltharion", "Finubar", "Imrik", "Korhandir", "Lathain", "Mentheus", "Nyandir", "Seraphon", "Thyriol", "Yrtle", "Aislinn", "Belannaer"];
const ELF_HOUSES = ["of Lothern", "of Chrace", "of Saphery", "of Eataine", "of Yvresse", "of Avelorn", "of Caledor", "of Tiranoc", "of Ellyrion", "of Cothique"];
const elfName = () => `${pick(ELF_NAMES)} ${pick(ELF_HOUSES)}`;

/* ------------------------------------------------------------------
   Who the four faction tracks are about.

   A Warboss, a champion of Chaos, a prince of Ulthuan and three
   Bretonnian knights each used to be a name and nothing else, made up
   on the spot and carried along beside the army. They are characters
   in somebody's roster, so now they are the characters in somebody's
   roster: the track holds the unit's id, the unit holds the name, and
   renaming one renames the other. A track with nobody bound to it
   still works on its own name, as it always did. */
/* The tests are wrapped rather than named directly: three of the four
   are declared further down, and a const object reads them the moment
   this file loads. */
const TRACK_ROLE = {
  warboss: {
    name: "Warboss",
    of: g => isGreenskin(g),
    one: true
  },
  champion: {
    name: "champion",
    of: g => isChaos(g),
    one: true
  },
  prince: {
    name: "prince",
    of: g => isHighElf(g),
    one: true
  },
  knight: {
    name: "knight",
    of: g => isBretonnian(g),
    one: false
  }
};
const roleFor = g => {
  for (const [key, r] of Object.entries(TRACK_ROLE)) if (r.of(g)) return {
    key,
    ...r
  };
  return null;
};
const charactersOf = (c, gid) => (rosterOf(c, gid).units || []).filter(u => u && u.cat === "character" && u.name);
const titleOf = u => u && String(u.title || "").trim() || "";
const callOf = u => titleOf(u) || u && u.name || "";
/* The name a track shows: the bound character's, if there is one. */
const boundName = (c, gid, unitId, fallback) => {
  const u = unitId && charactersOf(c, gid).find(x => x.id === unitId);
  return u ? callOf(u) : fallback;
};
const rollOf = (c, gid) => {
  const r = (c && c.roll || {})[gid] || {};
  return {
    name: r.name || null,
    unitId: r.unitId || null,
    inscribed: r.inscribed || [],
    broken: r.broken || [],
    declared: r.declared || null // { deed, purpose: "inscribe" | "redeem" }
  };
};

/* What a prince may still promise: anything not already written down
   as done. A broken word does not take a deed off the list — that is
   the difference between this and burning it. */
const deedsOpen = r => DEEDS.filter(d => !r.inscribed.includes(d.n));

/* Whether the promise was kept, read off the tally. */
const deedMet = (deedId, line, ctx) => {
  const d = DEEDS.find(x => x.n === deedId);
  return !!d && !!d.met(line || {}, ctx);
};

/* ---- the Path to Glory ----------------------------------------------
   The Chaos track. The rulebook already has the table — Gaze of the
   Gods, rolled at the table whenever a champion kills his opponent in
   a challenge — so nothing of it is reproduced here. What the campaign
   adds is that the boon does not end with the game. The champion keeps
   it, and keeps collecting.

   The jeopardy is in the collecting, and the March of Chaos says it
   plainly: a champion who becomes drunk on the gifts he has been given
   can swiftly find them taken away, leaving a once-mighty warrior as
   little more than an empty husk or a thoughtless mass of flesh. So
   every gift offered may be refused, and every gift taken is a roll
   against everything already won.

   Both Chaos generals play by the same rules. Only the words change,
   because Khorne and Slaanesh do not ask for the same things or give
   in the same way. */
const isChaos = g => !!g && /chaos|khorne|slaanesh|nurgle|tzeentch|undivided/i.test(g.faction || "");
const PATRONS = {
  khorne: {
    name: "Khorne",
    path: "The Skull Road",
    gift: "a blessing of the Blood God",
    gifts: "blessings",
    offered: "Blood has been spilled where the Blood God could see it.",
    take: "Take the blessing",
    refuse: "Spill blood and ask for nothing",
    refused: "He asks for nothing. The killing was its own reason, which is the only answer Khorne respects.",
    doom: "The Blood God has no use for a champion who stops to admire himself. He is unmade where he stands, and Khorne cares not from whence the blood flows."
  },
  slaanesh: {
    name: "Slaanesh",
    path: "The Path of Excess",
    gift: "an indulgence of the Dark Prince",
    gifts: "indulgences",
    offered: "Something exquisite was done in the Dark Prince's sight.",
    take: "Take the indulgence",
    refuse: "Refuse, this once",
    refused: "He turns it down, and savours the refusing. Slaanesh can wait.",
    doom: "There is a pleasure past bearing and he has found it. What rises from where he knelt is a shape that remembers being a man."
  },
  nurgle: {
    name: "Nurgle",
    path: "The Garden Path",
    gift: "a blessing of the Grandfather",
    gifts: "blessings",
    offered: "The Grandfather has noticed, and the Grandfather is generous.",
    take: "Take the blessing",
    refuse: "Decline, politely",
    refused: "He declines. The Grandfather is not offended; there is always next time, and the time after.",
    doom: "The gifts go on being given long after there is anywhere left to put them."
  },
  tzeentch: {
    name: "Tzeentch",
    path: "The Winding Way",
    gift: "a boon of the Changer of Ways",
    gifts: "boons",
    offered: "A thread has been pulled, and the Changer felt it move.",
    take: "Take the boon",
    refuse: "Leave the thread alone",
    refused: "He leaves it. Somewhere a plan adjusts itself around the refusal.",
    doom: "Change does not stop merely because a man has had enough of it."
  },
  undivided: {
    name: "the Ruinous Powers",
    path: "The Path to Glory",
    gift: "a gift of the gods",
    gifts: "gifts",
    offered: "The gods were watching, and they do not watch for nothing.",
    take: "Take the gift",
    refuse: "Turn your face away",
    refused: "He turns his face away. The gods are patient, and they do not forget being refused.",
    doom: "He is drunk on what he has been given, and the gods take back what they lent. What is left is a thoughtless mass of flesh."
  }
};
const patronOf = g => {
  const f = g && g.faction || "";
  for (const k of ["khorne", "slaanesh", "nurgle", "tzeentch"]) if (new RegExp(k, "i").test(f)) return PATRONS[k];
  return PATRONS.undivided;
};
const CHAOS_NAMES = ["Vaskar", "Hrothgar", "Sigvald", "Egil", "Thorgrim", "Valnir", "Bjorn", "Skarr", "Haldor", "Grimwald", "Ulfr", "Kolgrim", "Styrkaar", "Arbaal", "Feyd", "Draukar"];
const CHAOS_EPITHETS = ["the Unbowed", "Twice-Marked", "the Pale", "Iron-Crowned", "the Thrice-Blessed", "Hollow-Eye", "the Unquiet", "Bloodmarked", "the Riven", "Wolf-Sworn", "the Gilded"];
const chaosName = () => `${pick(CHAOS_NAMES)} ${pick(CHAOS_EPITHETS)}`;

/* ---- the battle as it is being played ------------------------------
   Victory points are recorded while the game is going on rather than
   totted up at the end, so the record is what actually happened turn
   by turn and nobody has to remember. It is kept as a list of events
   rather than as running totals: two people on two phones can both be
   adding to it, an event can be taken back without arithmetic, and
   the totals are always a sum of things that were really entered.

   One side destroying a unit is the other side losing one, so losses
   are not entered at all — they are read off the other side's kills. */
const liveOf = (c, key) => {
  const l = (c && c.live || {})[key] || {};
  return {
    round: Math.max(1, l.round || 1),
    events: l.events || []
  };
};
const liveTotals = (lv, gids) => {
  const t = {};
  for (const gid of gids) t[gid] = {
    vp: 0,
    slain: 0,
    lost: 0,
    banners: 0,
    warlord: false,
    challenges: 0
  };
  for (const e of lv.events) {
    const mine = t[e.gid];
    if (!mine) continue;
    mine.vp += e.vp || 0;
    mine.slain += e.slain || 0;
    mine.banners += e.banners || 0;
    mine.challenges += e.challenges || 0;
    if (e.warlord) mine.warlord = true;
    for (const other of gids) if (other !== e.gid) t[other].lost += e.slain || 0;
  }
  return t;
};
const gloryOf = (c, gid) => {
  const g = (c && c.glory || {})[gid] || {};
  return {
    champion: g.champion || null,
    unitId: g.unitId || null,
    gifts: g.gifts || [],
    // [{ note }]
    husks: g.husks || [],
    // names of those the gods took
    pending: Math.max(0, g.pending || 0)
  };
};

/* The nine columns, under every name the campaign's own tables and
   the players use for them. The tables say "Wound" and "Attack"
   where the books say "Wounds" and "Attacks", so both are here. */
const STAT_WORDS = {
  m: "M",
  movement: "M",
  ws: "WS",
  "weapon skill": "WS",
  bs: "BS",
  "ballistic skill": "BS",
  s: "S",
  strength: "S",
  t: "T",
  toughness: "T",
  w: "W",
  wound: "W",
  wounds: "W",
  i: "I",
  initiative: "I",
  a: "A",
  attack: "A",
  attacks: "A",
  ld: "Ld",
  leadership: "Ld"
};

/* A modifier moves the profile only where a clause says that and
   nothing else. "+1 Strength" moves the column; "+1 Strength on any
   turn this character charges" does not, because a number that is
   only sometimes true is worse on a card than no number at all; and
   "enemies in base contact take -1 Leadership" must not, because it
   is not about this model. Both are left as wording to read.

   Clauses are cut on the punctuation people actually write with, so
   a gift noted as "Serpentine limbs — +1 Attack" still lands, and
   "+1 to armour value" does not, there being no such column. */
const STAT_CLAUSE = /^([+-]\s*\d+)\s+(?:to\s+)?([a-z ]+)$/i;
const statDelta = text => {
  const out = {};
  for (const clause of String(text || "").split(/[.;,()–—·]|\s-\s/)) {
    const m = clause.trim().replace(/\s+/g, " ").match(STAT_CLAUSE);
    if (!m) continue;
    const key = STAT_WORDS[m[2].trim().toLowerCase()];
    if (!key) continue;
    out[key] = (out[key] || 0) + Number(m[1].replace(/\s+/g, ""));
  }
  return out;
};

/* A stat the books print as something other than a plain number —
   "-", "*", "4+", "2D6" — has no arithmetic to do to it, and is
   left exactly as the book has it. */
const shiftStat = (v, d) => {
  const s = String(v == null ? "" : v).trim();
  if (!/^\d+$/.test(s)) return null;
  return String(Math.max(0, Number(s) + d));
};

/* What a model carries that its army list knows nothing about: the
   marks of the lists, the gifts of the gods, what the Waaagh has made
   of a boss, the deeds on a prince's name. Every one of these changes
   a profile and every one is bound to a particular unit, so they
   belong on that unit's card rather than only on the briefing — the
   card is what is open on the table while the model is fighting.

   Returned keyed by unit id and worked out from the campaign here,
   so the card component goes on knowing nothing about tracks. */
const borneBy = (c, gid) => {
  const out = {};
  const g = (c && c.generals || []).find(x => x.id === gid);
  if (!g) return out;
  /* The label is the track's own phrasing, the same words the battle
     briefing uses, so the two read as one record rather than two. */
  const add = (unitId, who, label, lines) => {
    if (!unitId || !lines.length) return;
    const slot = out[unitId] || (out[unitId] = {
      who: who || null,
      label: label || null,
      lines: []
    });
    if (!slot.who) slot.who = who || null;
    if (!slot.label) slot.label = label || null;
    slot.lines.push(...lines);
  };

  /* The lists. A knight is bound to the character who rode as him,
     and more than one may ride, so this runs over the retinue. */
  if (isBretonnian(g)) {
    for (const k of (c.retinue || {})[gid] || []) {
      add(k.unitId, k.name, "in the lists", [...(k.honours || []).map(n => HONOURS[n - 1]).filter(Boolean).map(h => ({
        name: h.name,
        effect: h.effect,
        kind: "gain"
      })), ...(k.disgraces || []).map(n => DISGRACES[n - 1]).filter(Boolean).map(d => ({
        name: d.name,
        effect: d.effect,
        kind: "loss"
      }))]);
    }
  }

  /* The Gaze of the Gods. What each gift did is the player's own
     note, because the app never had that table. */
  if (isChaos(g)) {
    const gl = gloryOf(c, gid);
    const p = patronOf(g);
    add(gl.unitId, gl.champion, `${gl.gifts.length} ${p.gifts}`, gl.gifts.map(gf => ({
      name: null,
      effect: (gf.note || "").trim() || `${p.gift}, not yet written down`,
      kind: "gain"
    })));
  }

  /* Every tier the boss has grown through, not just the one he is
     standing on: they stack, and the card is where you add them up. */
  if (isGreenskin(g)) {
    const w = waaaghOf(c, gid);
    add(w.unitId, w.boss, WAAAGH_TIERS[tierIndex(w.size)].name, WAAAGH_TIERS.slice(1, tierIndex(w.size) + 1).map(t => ({
      name: t.name,
      effect: t.gain,
      kind: "gain"
    })));
  }

  /* The Roll of Honour: what he has made good on, what he has not,
     and what he has promised for the game about to be played. */
  if (isHighElf(g)) {
    const r = rollOf(c, gid);
    const d = r.declared && DEEDS.find(x => x.n === r.declared.deed);
    add(r.unitId, r.name, "the Roll of Honour", [...r.inscribed.map(n => DEEDS.find(x => x.n === n)).filter(Boolean).map(x => ({
      name: x.name,
      effect: x.gain,
      kind: "gain"
    })), ...r.broken.map(n => BROKEN_WORDS[n - 1]).filter(Boolean).map(x => ({
      name: x.name,
      effect: x.effect,
      kind: "loss"
    })), ...(d ? [{
      name: d.name,
      effect: `Declared — ${d.needs}`,
      kind: "vow"
    }] : [])]);
  }

  /* What all of it comes to on the profile. A vow is skipped whatever
     it reads like: it is a thing promised, not a thing carried. */
  for (const slot of Object.values(out)) {
    const delta = {};
    for (const l of slot.lines) {
      if (l.kind === "vow") continue;
      const d = statDelta(l.effect);
      l.moves = Object.keys(d).length > 0;
      for (const [k, v] of Object.entries(d)) delta[k] = (delta[k] || 0) + v;
    }
    /* A deed kept and the same word broken leave the column where it
       started, and a column that has not moved is not struck through
       and reprinted at the number it already was. */
    for (const k of Object.keys(delta)) if (!delta[k]) delete delta[k];
    slot.delta = Object.keys(delta).length ? delta : null;
  }
  return out;
};

/* Taking a gift is a roll against everything already won: a D6 that
   comes up at or under the number already carried and the gods take
   the champion instead. At nothing held it cannot fail; at three the
   odds are even, which is where the arithmetic says to stop and where
   the flavour says to keep going. */
const takeGift = held => {
  const r = d6();
  return {
    roll: r,
    doomed: r <= held
  };
};

/* The deployment map, drawn to scale on paper colours so it prints
   the same as it looks: zones shaded, terrain laid out, objectives
   marked, and every dimension worked out from the drawing itself. */
function DeployMap({
  which,
  regionId,
  biome,
  objective,
  a,
  b,
  width = 470
}) {
  const g = DEPLOY_GEOM[which];
  if (!g) return null;
  const {
    w: W,
    h: H
  } = TBL;
  const X = f => f * W,
    Y = f => f * H;
  const pad = 5;
  const pts = poly => poly.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ");
  const fills = [a || "#8a6a3a", b || "#4a6670"];
  const round = n => (Math.round(n * 2) / 2).toString().replace(/\.0$/, "");
  const Dim = ({
    x1,
    y1,
    x2,
    y2,
    label
  }) => {
    const ax = X(x1),
      ay = Y(y1),
      bx = X(x2),
      by = Y(y2);
    const mx = (ax + bx) / 2,
      my = (ay + by) / 2;
    const vertical = Math.abs(ax - bx) < 0.01;
    const text = label || `${round(vertical ? Math.abs(by - ay) : Math.abs(bx - ax))}\u2033`;
    return _jsxs("g", {
      children: [_jsx("line", {
        x1: ax,
        y1: ay,
        x2: bx,
        y2: by,
        stroke: "#2e2a24",
        strokeWidth: "0.32",
        markerStart: "url(#dstart)",
        markerEnd: "url(#dend)"
      }), _jsx("rect", {
        x: vertical ? mx + 0.6 : mx - 3.1,
        y: vertical ? my - 1.7 : my - 3.6,
        width: "6.2",
        height: "3.4",
        fill: "#efe6d2",
        opacity: "0.88"
      }), _jsx("text", {
        x: vertical ? mx + 1.4 : mx,
        y: vertical ? my + 0.9 : my - 1.1,
        fontSize: "2.7",
        fill: "#2e2a24",
        textAnchor: vertical ? "start" : "middle",
        style: {
          fontFamily: "'IM Fell English', Georgia, serif"
        },
        children: text
      })]
    });
  };
  const terrain = terrainFor(regionId, biome, which);
  /* Troves go out in the open ground, away from either zone; a
     landmark stands in the middle, which is the point of it. */
  const marks = [];
  if (objective) {
    if (objective.kind === "landmark") marks.push({
      kind: "landmark",
      x: 0.5,
      y: 0.5
    });else {
      const spots = objective.n === 2 ? [[0.3, 0.5], [0.7, 0.5]] : [[0.28, 0.32], [0.5, 0.68], [0.72, 0.32]];
      for (const [x, y] of spots) marks.push({
        kind: "trove",
        x,
        y
      });
    }
  }
  return _jsxs("svg", {
    viewBox: `${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`,
    width: width,
    style: {
      maxWidth: "100%",
      height: "auto",
      display: "block"
    },
    children: [_jsxs("defs", {
      children: [_jsx("marker", {
        id: "dstart",
        markerWidth: "5",
        markerHeight: "5",
        refX: "2.5",
        refY: "2.5",
        orient: "auto",
        children: _jsx("path", {
          d: "M5,0.6 L1.4,2.5 L5,4.4",
          fill: "none",
          stroke: "#2e2a24",
          strokeWidth: "0.8"
        })
      }), _jsx("marker", {
        id: "dend",
        markerWidth: "5",
        markerHeight: "5",
        refX: "2.5",
        refY: "2.5",
        orient: "auto",
        children: _jsx("path", {
          d: "M0,0.6 L3.6,2.5 L0,4.4",
          fill: "none",
          stroke: "#2e2a24",
          strokeWidth: "0.8"
        })
      }), _jsx("pattern", {
        id: "hatch",
        width: "2.4",
        height: "2.4",
        patternUnits: "userSpaceOnUse",
        patternTransform: "rotate(45)",
        children: _jsx("line", {
          x1: "0",
          y1: "0",
          x2: "0",
          y2: "2.4",
          stroke: "#2e2a24",
          strokeWidth: "0.5",
          opacity: "0.5"
        })
      })]
    }), _jsx("rect", {
      x: "0",
      y: "0",
      width: W,
      height: H,
      fill: "#efe6d2",
      stroke: "#2e2a24",
      strokeWidth: "0.45"
    }), g.zones.map((z, i) => _jsx("polygon", {
      points: pts(z),
      fill: fills[i],
      fillOpacity: "0.4",
      stroke: "#2e2a24",
      strokeWidth: "0.26"
    }, i)), g.circle && _jsxs(_Fragment, {
      children: [_jsx("circle", {
        cx: X(g.circle.cx),
        cy: Y(g.circle.cy),
        r: Y(g.circle.r),
        fill: "#efe6d2",
        fillOpacity: "0.92",
        stroke: "#2e2a24",
        strokeWidth: "0.35"
      }), _jsx(Dim, {
        x1: g.circle.cx - g.circle.r * 0.71 * (H / W),
        y1: g.circle.cy + g.circle.r * 0.71,
        x2: g.circle.cx + g.circle.r * 0.71 * (H / W),
        y2: g.circle.cy - g.circle.r * 0.71,
        label: `${round(Y(g.circle.r) * 2)}\u2033`
      })]
    }), terrain.map((t, i) => {
      const look = TERRAIN_LOOK[t.type];
      const cx = X(t.x),
        cy = Y(t.y),
        rw = X(t.w) / 2,
        rh = Y(t.h) / 2;
      if (t.shape === "band") return _jsx("rect", {
        x: cx - X(t.w) / 2,
        y: cy - Y(t.h) / 2,
        width: X(t.w),
        height: Y(t.h),
        fill: look.fill,
        fillOpacity: "0.55",
        stroke: "#2e2a24",
        strokeWidth: "0.26"
      }, i);
      if (t.type === "field" || t.type === "ruin") return _jsx("rect", {
        x: cx - rw,
        y: cy - rh,
        width: rw * 2,
        height: rh * 2,
        fill: look.fill,
        fillOpacity: "0.5",
        stroke: "#2e2a24",
        strokeWidth: "0.24",
        strokeDasharray: t.type === "ruin" ? "1.6 1.1" : undefined
      }, i);
      if (t.type === "rocks") {
        const p = `${cx - rw},${cy + rh * 0.4} ${cx - rw * 0.5},${cy - rh} ${cx + rw * 0.3},${cy - rh * 0.6} ${cx + rw},${cy + rh * 0.5} ${cx},${cy + rh}`;
        return _jsx("polygon", {
          points: p,
          fill: look.fill,
          fillOpacity: "0.6",
          stroke: "#2e2a24",
          strokeWidth: "0.24"
        }, i);
      }
      return _jsx("ellipse", {
        cx: cx,
        cy: cy,
        rx: rw,
        ry: rh,
        fill: look.fill,
        fillOpacity: "0.5",
        stroke: "#2e2a24",
        strokeWidth: "0.24",
        strokeDasharray: t.type === "marsh" ? "1.4 1" : undefined
      }, i);
    }), marks.map((m, i) => m.kind === "landmark" ? _jsxs("g", {
      children: [_jsx("rect", {
        x: X(m.x) - 2.6,
        y: Y(m.y) - 2.6,
        width: "5.2",
        height: "5.2",
        fill: "#efe6d2",
        stroke: "#2e2a24",
        strokeWidth: "0.5"
      }), _jsx("text", {
        x: X(m.x),
        y: Y(m.y) + 1.1,
        fontSize: "3",
        textAnchor: "middle",
        fill: "#2e2a24",
        style: {
          fontFamily: "'IM Fell English', Georgia, serif"
        },
        children: "L"
      })]
    }, i) : _jsxs("g", {
      children: [_jsx("circle", {
        cx: X(m.x),
        cy: Y(m.y),
        r: "2.3",
        fill: "#efe6d2",
        stroke: "#2e2a24",
        strokeWidth: "0.5"
      }), _jsx("text", {
        x: X(m.x),
        y: Y(m.y) + 1.05,
        fontSize: "2.9",
        textAnchor: "middle",
        fill: "#2e2a24",
        style: {
          fontFamily: "'IM Fell English', Georgia, serif"
        },
        children: "T"
      })]
    }, i)), (g.dims || []).map((d, i) => _jsx(Dim, {
      ...d
    }, i)), _jsxs("text", {
      x: W / 2,
      y: -1.6,
      fontSize: "2.7",
      fill: "#6b6050",
      textAnchor: "middle",
      style: {
        fontFamily: "'IM Fell English', Georgia, serif"
      },
      children: [W / 12, "′"]
    }), _jsxs("text", {
      x: -1.9,
      y: H / 2,
      fontSize: "2.7",
      fill: "#6b6050",
      textAnchor: "middle",
      transform: `rotate(-90 ${-1.9} ${H / 2})`,
      style: {
        fontFamily: "'IM Fell English', Georgia, serif"
      },
      children: [H / 12, "′"]
    })]
  });
}

/* The legend under the map, naming only what is actually on it. */
function TerrainKey({
  regionId,
  biome,
  deployKey,
  objective
}) {
  const kinds = [...new Set(terrainFor(regionId, biome, deployKey).map(t => t.type))];
  const bits = kinds.map(k => TERRAIN_LOOK[k].label);
  return _jsxs("p", {
    style: {
      fontSize: "0.74rem",
      lineHeight: 1.4,
      color: "#6b6050",
      margin: "2px 0 0"
    },
    children: [bits.length > 0 && _jsxs(_Fragment, {
      children: ["Suggested terrain: ", bits.join(", ").toLowerCase(), ". "]
    }), objective && (objective.kind === "landmark" ? "L is the strategic landmark. " : `T marks a treasure trove (${objective.n}). `), "Move it about as you like — the zones and the measurements are what matter."]
  });
}

/* A general's muster list. Module level, not nested in the render,
   because the add row keeps its own draft state and a component
   rebuilt every render would be a fresh component each keystroke and
   lose it.

   Two surfaces: the dark campaign panel and the battle sheet's paper,
   hence `tone`. */
/* How a unit's options divide up on screen. The catalogue tags every
   option with its section, so nothing here has to read prose. Each
   points allowance becomes a section of its own, named as the book
   names it. */
const SECTION_NAMES = {
  equipment: "Equipment",
  options: "Options",
  command: "Command",
  mount: "Mount"
};
const SECTION_ORDER = ["equipment", "options", "command", "mount"];
const sectionsFor = u => {
  const list = u && u.options || [];
  const by = {};
  const out = [];
  list.forEach((o, i) => {
    if (o.kind === "budget") return;
    const k = o.section && SECTION_NAMES[o.section] ? o.section : "options";
    by[k] = [...(by[k] || []), {
      o,
      i
    }];
  });
  for (const k of SECTION_ORDER) if (by[k]) out.push({
    key: k,
    name: SECTION_NAMES[k],
    entries: by[k]
  });
  list.forEach((o, i) => {
    if (o.kind !== "budget") return;
    out.push({
      key: `b${i}`,
      name: o.label,
      entries: [{
        o,
        i
      }],
      budget: true
    });
  });
  if ((u && u.lores || []).length) out.push({
    key: "magic",
    name: "Magic",
    entries: []
  });
  if ((u && u.rules || []).length) out.push({
    key: "rules",
    name: "Army rules",
    entries: []
  });
  return out;
};

/* An allowance can depend on something being bought first - a magic
   standard needs a standard bearer. */
const sectionLocked = (u, sec) => {
  const need = sec.budget && sec.entries[0].o.needs;
  if (!need) return null;
  const got = (u.options || []).some((o, i) => o.label === need && (u.opts || {})[i]);
  return got ? null : `needs a ${need.toLowerCase()}`;
};

/* One unit, as its own screen: its sections down the page, each
   showing what is taken against what is allowed, and each opening a
   list of choices. The shape is New Recruit's, because it is the
   right one for a unit with thirty options and a points allowance. */
function UnitEditor({
  u,
  items,
  lores,
  col,
  editable,
  onSet,
  onBack,
  role,
  bound,
  onBind
}) {
  const [section, setSection] = useState(null);
  const list = u.options || [];
  const taken = u.opts || {};
  const picks = u.picks || {};
  const n = unitN(u);
  const secs = sectionsFor(u);
  const setOpt = (i, v) => {
    const o = list[i];
    if (!o || o.locked) return; // included as standard
    const next = {
      ...taken
    };
    if (!v) delete next[i];else {
      next[i] = v;
      if (o.group !== null && o.group !== undefined) list.forEach((x, j) => {
        if (j !== i && x.group === o.group) delete next[j];
      });
      if (o.alt) list.forEach((x, j) => {
        if (j !== i && x.alt === o.alt && x.altSide !== o.altSide) delete next[j];
      });
    }
    onSet(u.id, {
      opts: next
    });
  };
  const togglePick = (i, item) => {
    const cur = Array.isArray(picks[i]) ? picks[i] : [];
    const on = cur.some(x => x.name === item.name);
    const next = on ? cur.filter(x => x.name !== item.name) : [...cur, {
      name: item.name,
      pts: num(item.pts)
    }];
    onSet(u.id, {
      picks: {
        ...picks,
        [i]: next
      }
    });
  };
  const lineCost = o => o.per === "unit" ? num(o.pts) : num(o.pts) * n;
  const row = {
    borderBottom: `1px solid ${col.rule}`,
    padding: "9px 2px"
  };
  const tally = sec => {
    if (sec.key === "magic") return u.lore ? "1" : `${(u.lores || []).length} to pick`;
    if (sec.key === "rules") return `${(u.rules || []).length}`;
    if (sec.budget) {
      const e = sec.entries[0];
      const cap = num(e.o.pts);
      return cap ? `${spentOn(u, e.i)}/${cap}pts` : `${(picks[e.i] || []).length}`;
    }
    return `${sec.entries.filter(e => taken[e.i] || e.o.locked).length}/${sec.entries.length}`;
  };
  const Head = ({
    name,
    right,
    onBackTo
  }) => _jsxs("div", {
    className: "flex items-baseline gap-2",
    style: {
      borderBottom: `1px solid ${col.rule}`,
      paddingBottom: 6,
      marginBottom: 4
    },
    children: [_jsx("button", {
      onClick: onBackTo,
      "aria-label": "Back",
      style: {
        ...serif,
        color: col.accent,
        fontSize: "1rem"
      },
      children: "‹ back"
    }), _jsx("span", {
      style: {
        ...serif,
        fontSize: "1.05rem",
        color: col.ink
      },
      children: name
    }), _jsx("span", {
      className: "flex-1"
    }), _jsx("span", {
      className: "tnum text-sm",
      style: {
        color: col.faint
      },
      children: right
    })]
  });
  if (section) {
    const sec = secs.find(x => x.key === section);
    if (!sec) return null;
    if (sec.key === "rules") return _jsxs("div", {
      children: [_jsx(Head, {
        name: "Army rules",
        right: tally(sec),
        onBackTo: () => setSection(null)
      }), (u.rules || []).map(r => _jsxs("div", {
        className: "flex items-baseline gap-2",
        style: row,
        children: [r.url ? _jsxs("a", {
          href: `https://tow.whfb.app/${r.url}`,
          target: "_blank",
          rel: "noreferrer",
          style: {
            fontSize: "0.95rem",
            color: col.accent,
            flex: 1,
            textDecoration: "none"
          },
          children: [r.name, " ›"]
        }) : _jsx("span", {
          style: {
            fontSize: "0.95rem",
            color: col.ink,
            flex: 1
          },
          children: r.name
        }), _jsx("span", {
          className: "text-sm",
          style: {
            color: col.faint
          },
          children: r.page || ""
        })]
      }, r.name)), _jsx("p", {
        className: "text-sm",
        style: {
          color: col.faint,
          marginTop: 8
        },
        children: "Rule text lives on the rules index, with the errata already folded in."
      })]
    });
    if (sec.key === "magic") {
      const mine = (u.lores || []).map(k => ({
        key: k,
        ...(lores || {})[k]
      })).filter(l => l.name);
      return _jsxs("div", {
        children: [_jsx(Head, {
          name: "Magic",
          right: tally(sec),
          onBackTo: () => setSection(null)
        }), mine.length === 0 && _jsx("p", {
          className: "text-sm",
          style: {
            color: col.faint
          },
          children: "No lores loaded."
        }), mine.length > 1 && _jsx("p", {
          className: "text-sm",
          style: {
            color: col.faint,
            marginBottom: 4
          },
          children: "A wizard knows one lore. Pick the one this one studies."
        }), mine.map(l => _jsxs("div", {
          style: {
            padding: "7px 0",
            borderBottom: `1px solid ${col.rule}`,
            opacity: !u.lore || u.lore === l.key ? 1 : 0.45
          },
          children: [_jsxs("label", {
            className: "flex items-baseline gap-2",
            style: {
              cursor: editable ? "pointer" : "default"
            },
            children: [editable && _jsx("input", {
              type: "radio",
              name: `lore-${u.id}`,
              checked: u.lore === l.key,
              onChange: () => onSet(u.id, {
                lore: u.lore === l.key ? "" : l.key
              }),
              onClick: () => {
                if (u.lore === l.key) onSet(u.id, {
                  lore: ""
                });
              },
              "aria-label": `Study ${l.name}`
            }), _jsx("span", {
              style: {
                ...serif,
                fontSize: "0.98rem",
                color: col.ink
              },
              children: l.name
            })]
          }), (l.spells || []).map(sp => _jsxs("div", {
            className: "flex items-baseline gap-2",
            style: {
              padding: "1px 0"
            },
            children: [_jsx("span", {
              className: "tnum text-sm",
              style: {
                color: col.faint,
                width: 58
              },
              children: sp.index === "signature" ? "sig" : sp.index
            }), _jsx("span", {
              style: {
                fontSize: "0.9rem",
                color: col.faint,
                flex: 1
              },
              children: sp.name
            })]
          }, sp.name))]
        }, l.key))]
      });
    }
    if (sec.budget) {
      const e = sec.entries[0];
      const want = e.o.types || [];
      const choices = (items || []).filter(it => !want.length || want.includes(it.type));
      const chosen = Array.isArray(picks[e.i]) ? picks[e.i] : [];
      const cap = num(e.o.pts);
      return _jsxs("div", {
        children: [_jsx(Head, {
          name: sec.name,
          right: tally(sec),
          onBackTo: () => setSection(null)
        }), e.o.note && _jsx("p", {
          className: "text-sm",
          style: {
            color: col.faint,
            marginBottom: 4
          },
          children: e.o.note
        }), choices.length === 0 && _jsx("p", {
          className: "text-sm",
          style: {
            color: col.faint
          },
          children: "Nothing available here."
        }), choices.map(it => {
          const on = chosen.some(x => x.name === it.name);
          const wouldBust = cap > 0 && !on && spentOn(u, e.i) + num(it.pts) > cap;
          return _jsxs("label", {
            className: "flex items-baseline gap-2",
            style: {
              ...row,
              cursor: editable ? "pointer" : "default",
              opacity: wouldBust && !on ? 0.5 : 1
            },
            children: [editable && _jsx("input", {
              type: "checkbox",
              checked: on,
              onChange: () => togglePick(e.i, it),
              "aria-label": `${it.name} for ${u.name}`,
              style: {
                accentColor: col.accent
              }
            }), _jsxs("span", {
              style: {
                fontSize: "0.95rem",
                color: on ? col.ink : col.faint,
                flex: 1
              },
              children: [it.name, it.onePerArmy && _jsx("span", {
                style: {
                  color: col.faint
                },
                children: " · one per army"
              })]
            }), _jsx("span", {
              className: "tnum text-sm",
              style: {
                color: col.faint
              },
              children: num(it.pts)
            })]
          }, it.name);
        })]
      });
    }
    return _jsxs("div", {
      children: [_jsx(Head, {
        name: sec.name,
        right: tally(sec),
        onBackTo: () => setSection(null)
      }), sec.entries.map(({
        o,
        i
      }) => {
        const grouped = o.group !== null && o.group !== undefined;
        const on = o.locked || !!taken[i];
        return _jsxs("label", {
          className: "flex items-baseline gap-2",
          style: {
            ...row,
            cursor: editable && !o.locked ? "pointer" : "default"
          },
          children: [editable && _jsx("input", {
            type: grouped ? "radio" : "checkbox",
            name: grouped ? `${u.id}-g${o.group}` : undefined,
            checked: on,
            disabled: !!o.locked,
            onChange: ev => setOpt(i, grouped ? true : ev.target.checked),
            "aria-label": `${o.label} for ${u.name}`,
            style: {
              accentColor: col.accent
            }
          }), _jsxs("span", {
            style: {
              fontSize: "0.95rem",
              color: on ? col.ink : col.faint,
              flex: 1
            },
            children: [o.label, o.locked && _jsx("span", {
              style: {
                color: col.faint
              },
              children: " · included"
            })]
          }), _jsx("span", {
            className: "tnum text-sm",
            style: {
              color: col.faint
            },
            children: o.locked && !num(o.pts) ? "" : o.per === "unit" ? num(o.pts) : `${num(o.pts)}×${n} = ${lineCost(o)}`
          })]
        }, i);
      })]
    });
  }
  return _jsxs("div", {
    children: [_jsxs("div", {
      className: "flex items-baseline gap-2",
      style: {
        borderBottom: `1px solid ${col.rule}`,
        paddingBottom: 6,
        marginBottom: 4
      },
      children: [_jsx("button", {
        onClick: onBack,
        "aria-label": "Back to the list",
        style: {
          ...serif,
          color: col.accent,
          fontSize: "1rem"
        },
        children: "‹ list"
      }), _jsx("span", {
        style: {
          ...serif,
          fontSize: "1.15rem",
          color: col.ink
        },
        children: u.name
      }), _jsx("span", {
        className: "flex-1"
      }), _jsxs("span", {
        className: "tnum",
        style: {
          ...serif,
          fontSize: "1.05rem",
          color: col.ink
        },
        children: [unitPts(u), " pts"]
      })]
    }), u.cat === "character" && _jsxs("div", {
      className: "flex items-baseline gap-2",
      style: row,
      children: [_jsx("span", {
        style: {
          fontSize: "0.95rem",
          color: col.faint,
          flex: 1
        },
        children: "Called"
      }), editable ? _jsx("input", {
        defaultValue: titleOf(u),
        onBlur: ev => onSet(u.id, {
          title: ev.target.value.trim().slice(0, 60)
        }),
        placeholder: u.name,
        "aria-label": `What this ${u.name} is called`,
        style: {
          ...serif,
          fontSize: "0.95rem",
          width: "11em",
          textAlign: "right",
          color: col.ink,
          background: "transparent",
          border: "none",
          borderBottom: `1px dashed ${col.rule}`
        }
      }, `t-${u.id}`) : _jsx("span", {
        style: {
          ...serif
        },
        children: callOf(u)
      })]
    }), u.cat === "character" && role && _jsxs("label", {
      className: "flex items-baseline gap-2",
      style: {
        ...row,
        cursor: editable ? "pointer" : "default"
      },
      children: [_jsx("span", {
        style: {
          fontSize: "0.95rem",
          color: col.faint,
          flex: 1
        },
        children: role.one ? `My ${role.name}` : `One of my three ${role.name}s`
      }), _jsx("input", {
        type: "checkbox",
        checked: !!bound,
        disabled: !editable,
        onChange: ev => onBind && onBind(u.id, ev.target.checked),
        "aria-label": `Make this the ${role.name}`
      })]
    }), u.cat !== "character" && _jsxs("div", {
      className: "flex items-baseline gap-2",
      style: row,
      children: [_jsxs("span", {
        style: {
          fontSize: "0.95rem",
          color: col.faint,
          flex: 1
        },
        children: ["Models", (num(u.min) > 1 || num(u.max) > 0) && _jsx("span", {
          className: "tnum ml-2",
          style: {
            fontSize: "0.78rem"
          },
          children: num(u.max) > 0 ? `${num(u.min) > 1 ? num(u.min) : 1}–${num(u.max)}` : `${num(u.min)}+`
        })]
      }), editable ? _jsx("input", {
        value: u.n === undefined ? 1 : u.n,
        onChange: ev => onSet(u.id, {
          n: ev.target.value
        }),
        inputMode: "numeric",
        "aria-label": `How many ${u.name}`,
        className: "tnum text-right",
        style: {
          ...serif,
          fontSize: "0.95rem",
          width: 46,
          color: col.ink,
          background: "transparent",
          border: "none",
          borderBottom: `1px dashed ${col.rule}`
        }
      }) : _jsx("span", {
        className: "tnum",
        children: n
      }), _jsxs("span", {
        className: "tnum text-sm",
        style: {
          color: col.faint
        },
        children: ["× ", unitPer(u), " = ", unitPer(u) * n]
      })]
    }), secs.map(sec => {
      const locked = sectionLocked(u, sec);
      return _jsxs("button", {
        onClick: () => !locked && setSection(sec.key),
        disabled: !!locked,
        className: "flex items-baseline gap-2 w-full text-left",
        style: {
          ...row,
          background: "transparent",
          border: "none",
          borderBottom: `1px solid ${col.rule}`,
          cursor: locked ? "default" : "pointer"
        },
        children: [_jsxs("span", {
          style: {
            fontSize: "0.95rem",
            color: locked ? col.faint : col.ink,
            flex: 1
          },
          children: [sec.name, locked && _jsxs("span", {
            style: {
              color: col.faint
            },
            children: [" · ", locked]
          })]
        }), _jsx("span", {
          className: "tnum text-sm",
          style: {
            color: col.faint
          },
          children: tally(sec)
        }), !locked && _jsx("span", {
          style: {
            color: col.accent
          },
          children: "›"
        })]
      }, sec.key);
    }), optionCost(u) > 0 && _jsxs("div", {
      className: "flex items-baseline justify-between",
      style: {
        paddingTop: 7
      },
      children: [_jsx("span", {
        style: {
          fontSize: "0.85rem",
          color: col.faint
        },
        children: "Upgrades"
      }), _jsx("span", {
        className: "tnum",
        style: {
          color: col.ink
        },
        children: optionCost(u)
      })]
    })]
  });
}

/* The upgrades on one row. Options the book makes a pick-one choice
   share a group number and behave like radio buttons: taking one lets
   the others go. Everything else is independent. A magic item
   allowance is a number to spend up to, not a box to tick. */
function UnitOptions({
  u,
  col,
  editable,
  onSet
}) {
  const list = u.options || [];
  const taken = u.opts || {};
  const n = unitN(u);
  const set = (i, v) => {
    const o = list[i];
    const next = {
      ...taken
    };
    if (!v) delete next[i];else {
      next[i] = v;
      /* One from the group, so clear its rivals. */
      if (o && o.group !== null && o.group !== undefined) list.forEach((x, j) => {
        if (j !== i && x.group === o.group) delete next[j];
      });
    }
    onSet(u.id, {
      opts: next
    });
  };
  const lineCost = o => o.per === "unit" ? num(o.pts) : num(o.pts) * n;
  return _jsxs("div", {
    style: {
      margin: "2px 0 7px 10px",
      paddingLeft: 8,
      borderLeft: `1px solid ${col.rule}`
    },
    children: [list.map((o, i) => {
      const on = !!taken[i];
      const grouped = o.group !== null && o.group !== undefined;
      if (o.kind === "budget") {
        return _jsxs("div", {
          className: "flex items-baseline gap-2",
          style: {
            padding: "1px 0"
          },
          children: [_jsxs("span", {
            style: {
              fontSize: "0.82rem",
              color: col.faint,
              flex: 1
            },
            children: [o.label, " ", num(o.pts)]
          }), editable ? _jsx("input", {
            value: taken[i] || "",
            onChange: e => set(i, e.target.value),
            inputMode: "numeric",
            placeholder: "0",
            "aria-label": `Points spent on ${o.label} for ${u.name}`,
            className: "tnum text-right",
            style: {
              ...serif,
              fontSize: "0.82rem",
              width: 44,
              color: col.ink,
              background: "transparent",
              border: "none",
              borderBottom: `1px dashed ${col.rule}`,
              padding: "1px 0"
            }
          }) : _jsx("span", {
            className: "tnum",
            style: {
              fontSize: "0.82rem",
              color: col.ink
            },
            children: Math.min(num(taken[i]), num(o.pts))
          })]
        }, i);
      }
      if (!editable && !on) return null;
      return _jsxs("label", {
        className: "flex items-baseline gap-2",
        style: {
          padding: "1px 0",
          cursor: editable ? "pointer" : "default"
        },
        children: [editable && _jsx("input", {
          type: grouped ? "radio" : "checkbox",
          name: grouped ? `${u.id}-g${o.group}` : undefined,
          checked: on,
          onChange: e => set(i, grouped ? true : e.target.checked),
          "aria-label": `${o.label} for ${u.name}`,
          style: {
            accentColor: col.accent
          }
        }), _jsxs("span", {
          style: {
            fontSize: "0.82rem",
            color: on ? col.ink : col.faint,
            flex: 1
          },
          children: [o.label, grouped && _jsx("span", {
            style: {
              color: col.faint
            },
            children: " · one only"
          })]
        }), _jsx("span", {
          className: "tnum",
          style: {
            fontSize: "0.82rem",
            color: col.faint
          },
          children: o.per === "unit" ? `${num(o.pts)}` : `${num(o.pts)}×${n} = ${lineCost(o)}`
        })]
      }, i);
    }), optionCost(u) > 0 && _jsxs("div", {
      className: "flex items-baseline justify-between",
      style: {
        marginTop: 3,
        borderTop: `1px solid ${col.rule}`,
        paddingTop: 2
      },
      children: [_jsx("span", {
        style: {
          fontSize: "0.78rem",
          color: col.faint
        },
        children: "Upgrades"
      }), _jsx("span", {
        className: "tnum",
        style: {
          fontSize: "0.82rem",
          color: col.ink
        },
        children: optionCost(u)
      })]
    })]
  });
}
function MusterList({
  general,
  roster,
  muster,
  catalogue,
  editable,
  onAdd,
  onSet,
  onDrop,
  onOpen,
  tone = "dark"
}) {
  const phone = usePhone();
  const [draft, setDraft] = useState({
    name: "",
    cat: "core",
    per: "",
    n: "",
    options: [],
    rules: [],
    lores: []
  });
  const blank = {
    name: "",
    cat: "core",
    per: "",
    n: "",
    options: [],
    rules: [],
    lores: []
  };
  const [open, setOpen] = useState({});
  const paper = tone === "paper";
  const col = {
    ink: paper ? "#2e2a24" : INK.paper,
    faint: paper ? "#6b6050" : INK.muted,
    rule: paper ? "#cdbf9f" : INK.rule,
    warn: paper ? "#9c4a2b" : "#c9683f",
    accent: paper ? "#6b5a3a" : INK.accent
  };
  const chk = musterCheck(roster.units, muster);
  const listId = `cat-${general.id}`;

  /* The catalogue already knows what kind of unit this is and what it
     costs, so naming it settles both. Only a name the catalogue has
     never heard of leaves anything for the player to fill in. */
  const lookup = name => catalogue.find(x => (x.name || "").toLowerCase() === (name || "").trim().toLowerCase());
  const hit = lookup(draft.name);
  const unknown = draft.name.trim() !== "" && !hit;
  const pickName = name => {
    const h = lookup(name);
    setDraft(h ? {
      name,
      cat: h.cat || "core",
      per: String(num(h.per)),
      n: String(Math.max(1, num(h.min) || 1)),
      min: num(h.min) || 0,
      max: num(h.max) || 0,
      options: Array.isArray(h.options) ? h.options : [],
      rules: Array.isArray(h.rules) ? h.rules : [],
      lores: Array.isArray(h.lores) ? h.lores : []
    } : {
      ...draft,
      name,
      min: 0,
      max: 0,
      options: [],
      rules: [],
      lores: []
    });
  };
  const submit = () => {
    if (!draft.name.trim()) return;
    onAdd({
      name: draft.name,
      cat: draft.cat,
      per: draft.per,
      n: draft.cat === "character" ? 1 : draft.n,
      min: draft.min,
      max: draft.max,
      options: draft.options,
      rules: draft.rules,
      lores: draft.lores
    });
    setDraft(blank);
  };
  const field = {
    ...serif,
    fontSize: "0.92rem",
    color: col.ink,
    background: "transparent",
    border: "none",
    borderBottom: `1px dashed ${col.rule}`,
    padding: "2px 0"
  };
  return _jsxs("div", {
    children: [_jsxs("div", {
      className: "flex items-baseline justify-between gap-3",
      style: {
        borderBottom: `1px solid ${col.rule}`,
        paddingBottom: 4
      },
      children: [_jsxs("div", {
        className: "min-w-0",
        children: [_jsx("span", {
          style: {
            ...serif,
            fontSize: "1.05rem",
            color: general.color || col.ink
          },
          children: general.name
        }), general.faction && _jsx("span", {
          className: "ml-2",
          style: {
            fontSize: "0.82rem",
            color: col.faint
          },
          children: general.faction
        })]
      }), _jsxs("div", {
        className: "tnum whitespace-nowrap",
        style: {
          ...serif,
          fontSize: "1.05rem",
          color: chk.total > muster ? col.warn : col.ink
        },
        children: [chk.total, " / ", muster]
      })]
    }), chk.units === 0 && _jsx("p", {
      style: {
        fontSize: "0.86rem",
        color: col.faint,
        margin: "8px 0 0"
      },
      children: editable ? "Nothing mustered yet." : "No list yet."
    }), UNIT_CATS.map(c => {
      const rows = roster.units.filter(u => u.cat === c.key || c.key === "core" && !UNIT_CATS.some(x => x.key === u.cat));
      if (!rows.length) return null;
      return _jsxs("div", {
        className: "mt-2",
        children: [_jsxs("div", {
          style: {
            ...caps,
            fontSize: "0.76rem",
            color: col.faint
          },
          children: [c.name, _jsx("span", {
            className: "tnum ml-2",
            children: chk.byCat[c.key]
          }), muster > 0 && _jsxs("span", {
            className: "ml-1",
            children: ["(", Math.round(100 * chk.byCat[c.key] / muster), "%)"]
          })]
        }), rows.map(u => _jsxs("div", {
          children: [_jsxs("div", {
            className: "flex items-baseline gap-2 flex-wrap",
            style: {
              padding: "1px 0"
            },
            children: [onOpen ? _jsxs("button", {
              onClick: () => onOpen(u.id),
              "aria-label": `Open ${u.name}`,
              className: phone ? "min-w-0 text-left" : "flex-1 min-w-0 truncate text-left",
              style: {
                ...serif,
                fontSize: "0.95rem",
                color: col.ink,
                background: "transparent",
                border: "none",
                cursor: "pointer",
                ...(phone ? {
                  flexBasis: "100%"
                } : {})
              },
              children: [u.name, (u.options || []).length > 0 && _jsx("span", {
                style: {
                  color: col.accent
                },
                children: " ›"
              })]
            }) : editable ? _jsx("input", {
              value: u.name,
              onChange: e => onSet(u.id, {
                name: e.target.value
              }),
              "aria-label": `Name of ${u.name || "this unit"}`,
              className: "flex-1 min-w-0",
              style: {
                ...field,
                fontSize: "0.95rem",
                borderBottom: "none"
              }
            }) : _jsx("span", {
              className: "flex-1 min-w-0 truncate",
              style: {
                ...serif,
                fontSize: "0.95rem",
                color: col.ink
              },
              children: u.name
            }), editable ? _jsxs(_Fragment, {
              children: [u.cat !== "character" && _jsxs(_Fragment, {
                children: [_jsx("input", {
                  value: u.n === undefined ? 1 : u.n,
                  onChange: e => onSet(u.id, {
                    n: e.target.value
                  }),
                  inputMode: "numeric",
                  "aria-label": `How many ${u.name || "of this unit"}`,
                  className: "tnum text-right",
                  style: {
                    ...field,
                    width: 34,
                    borderBottom: "none",
                    color: col.faint
                  }
                }), _jsx("span", {
                  style: {
                    color: col.faint,
                    fontSize: "0.8rem"
                  },
                  children: "×"
                })]
              }), lookup(u.name) ? (
              /* For a character the cost and the total are the
                 same number, so only the total is shown. */
              u.cat !== "character" && _jsx("span", {
                className: "tnum text-right",
                style: {
                  color: col.faint,
                  fontSize: "0.8rem",
                  width: 40
                },
                children: unitPer(u)
              })) : _jsx("input", {
                value: u.per === undefined ? u.pts : u.per,
                onChange: e => onSet(u.id, {
                  per: e.target.value
                }),
                inputMode: "numeric",
                "aria-label": `Points each for ${u.name || "this unit"}`,
                className: "tnum text-right",
                style: {
                  ...field,
                  width: 40,
                  borderBottom: "none",
                  color: col.faint
                }
              })]
            }) : unitN(u) > 1 && _jsxs("span", {
              className: "tnum",
              style: {
                color: col.faint,
                fontSize: "0.8rem"
              },
              children: [unitN(u), " × ", unitPer(u)]
            }), _jsx("span", {
              className: "tnum text-right",
              style: {
                ...serif,
                fontSize: "0.95rem",
                color: col.ink,
                width: 52
              },
              children: unitPts(u)
            }), !onOpen && (u.options || []).length > 0 && _jsx("button", {
              onClick: () => setOpen(o => ({
                ...o,
                [u.id]: !o[u.id]
              })),
              "aria-label": `${open[u.id] ? "Hide" : "Show"} the options for ${u.name}`,
              title: "Upgrades",
              style: {
                ...serif,
                fontSize: "0.8rem",
                color: optionCost(u) > 0 ? col.accent : col.faint,
                lineHeight: 1,
                padding: "0 3px"
              },
              children: open[u.id] ? "▾" : "▸"
            }), editable && _jsx("button", {
              onClick: () => onDrop(u.id),
              "aria-label": `Remove ${u.name}`,
              style: {
                ...serif,
                fontSize: "0.95rem",
                color: col.faint,
                lineHeight: 1,
                padding: "0 2px"
              },
              children: "×"
            })]
          }), open[u.id] && _jsx(UnitOptions, {
            u: u,
            col: col,
            editable: editable,
            onSet: onSet
          })]
        }, u.id))]
      }, c.key);
    }), editable && _jsxs("div", {
      className: "mt-3 flex items-end gap-2 flex-wrap",
      style: {
        borderTop: `1px solid ${col.rule}`,
        paddingTop: 8
      },
      children: [_jsx("datalist", {
        id: listId,
        children: catalogue.map(x => _jsx("option", {
          value: x.name,
          children: `${CAT_ONE[x.cat] || "Core unit"} · ${num(x.per)} pts each`
        }, `${x.name}-${x.cat}-${x.pts}`))
      }), _jsx("input", {
        value: draft.name,
        list: listId,
        onChange: e => pickName(e.target.value),
        onKeyDown: e => e.key === "Enter" && submit(),
        placeholder: "Unit",
        "aria-label": "Unit to add",
        style: {
          ...field,
          flex: "1 1 100%",
          minWidth: 120
        }
      }), draft.cat !== "character" && _jsx("input", {
        value: draft.n,
        onChange: e => setDraft({
          ...draft,
          n: e.target.value
        }),
        onKeyDown: e => e.key === "Enter" && submit(),
        inputMode: "numeric",
        placeholder: "no.",
        "aria-label": "How many models",
        className: "tnum text-right",
        style: {
          ...field,
          width: 44
        }
      }), unknown && _jsxs(_Fragment, {
        children: [_jsx("span", {
          style: {
            color: col.faint,
            fontSize: "0.8rem"
          },
          children: "×"
        }), _jsx("select", {
          value: draft.cat,
          onChange: e => setDraft({
            ...draft,
            cat: e.target.value
          }),
          "aria-label": "Category",
          style: {
            ...field,
            color: col.ink
          },
          children: UNIT_CATS.map(c => _jsx("option", {
            value: c.key,
            style: {
              color: "#2e2a24"
            },
            children: c.one.replace(/ unit$/, "")
          }, c.key))
        }), _jsx("input", {
          value: draft.per,
          onChange: e => setDraft({
            ...draft,
            per: e.target.value
          }),
          onKeyDown: e => e.key === "Enter" && submit(),
          inputMode: "numeric",
          placeholder: "each",
          "aria-label": "Points each for the new unit",
          className: "tnum text-right",
          style: {
            ...field,
            width: 52
          }
        })]
      }), _jsx("button", {
        onClick: submit,
        disabled: !draft.name.trim(),
        style: {
          ...caps,
          fontSize: "0.82rem",
          color: draft.name.trim() ? col.ink : col.faint,
          border: `1px solid ${col.rule}`,
          padding: "3px 10px"
        },
        children: "Muster"
      }), (hit || unknown) && _jsx("span", {
        style: {
          flexBasis: "100%",
          fontSize: "0.78rem",
          color: unknown ? col.warn : col.faint,
          lineHeight: 1.45
        },
        children: hit ? _jsxs(_Fragment, {
          children: [(CAT_ONE[hit.cat] || "Core unit").replace(/^./, ch => ch.toUpperCase()), " · ", num(hit.per), " pts", hit.cat === "character" ? "" : " each", num(hit.min) > 1 && `, ${num(hit.min)} models or more`, num(hit.max) > 0 && ` and up to ${num(hit.max)}`]
        }) : "Not in the catalogue — set its kind and cost, and it will be filed for next time."
      })]
    }), _jsxs("p", {
      style: {
        fontSize: "0.76rem",
        color: col.faint,
        margin: "8px 0 0",
        lineHeight: 1.45
      },
      children: ["Characters up to ", Math.floor(0.5 * muster), ", Core at least ", Math.ceil(0.25 * muster), ", Special up to", " ", Math.floor(0.5 * muster), ", Rare up to ", Math.floor(0.25 * muster), ", Mercenaries up to ", Math.floor(0.2 * muster), ".", chk.battleMarch ? _jsxs(_Fragment, {
        children: [" ", "Battle March adds a cap on any one unit — ", Math.floor(BM_SINGLE.character * muster), " on a character,", " ", Math.floor(BM_SINGLE.core * muster), " on a Core unit, ", Math.floor(BM_SINGLE.special * muster), " on a Special,", " ", Math.floor(BM_SINGLE.rare * muster), " on a Rare or Mercenary — and asks for ", BM_MIN_UNITS, " non-character units rather than ", STD_MIN_UNITS, "."]
      }) : _jsxs(_Fragment, {
        children: [" ", STD_MIN_UNITS, " non-character units, and a character to lead them."]
      })]
    }), chk.notes.length > 0 && _jsx("ul", {
      style: {
        margin: "6px 0 0",
        padding: 0,
        listStyle: "none"
      },
      children: chk.notes.map((n, i) => _jsx("li", {
        style: {
          fontSize: "0.82rem",
          color: col.warn,
          lineHeight: 1.45
        },
        children: n.text
      }, i))
    })]
  });
}

/* What a faction may field, all of it, so that mustering does not
   depend on remembering what the book contains. */
const plural = (n, word) => n ? `${n} ${word}${n === 1 ? "" : "s"}` : null;
function CataloguePicker({
  faction,
  catalogue,
  col,
  editable,
  onAdd,
  onClose
}) {
  const [q, setQ] = useState("");
  const hunt = q.trim().toLowerCase();
  const shown = catalogue.filter(u => !hunt || (u.name || "").toLowerCase().includes(hunt));
  const rowFor = u => ({
    name: u.name,
    cat: u.cat || "core",
    per: num(u.per),
    n: u.cat === "character" ? 1 : Math.max(1, num(u.min) || 1),
    min: num(u.min) || 0,
    max: num(u.max) || 0,
    options: Array.isArray(u.options) ? u.options : [],
    rules: Array.isArray(u.rules) ? u.rules : [],
    lores: Array.isArray(u.lores) ? u.lores : []
  });
  return _jsxs("div", {
    children: [_jsxs("div", {
      className: "flex items-center gap-2 mb-2 flex-wrap",
      children: [_jsx("button", {
        onClick: onClose,
        style: {
          ...serif,
          fontSize: "0.9rem",
          color: col.faint,
          background: "transparent",
          border: "none",
          cursor: "pointer",
          padding: 0
        },
        children: "‹ list"
      }), _jsx("span", {
        className: "flex-1"
      }), _jsxs("span", {
        style: {
          fontSize: "0.83rem",
          color: col.faint
        },
        children: [catalogue.length, " units"]
      })]
    }), _jsx("div", {
      style: {
        ...display,
        fontSize: "1.1rem",
        color: col.ink,
        marginBottom: 2
      },
      children: faction || "Army list"
    }), _jsx("input", {
      value: q,
      onChange: e => setQ(e.target.value),
      placeholder: "Find a unit",
      "aria-label": "Find a unit",
      style: {
        width: "100%",
        background: "transparent",
        color: col.ink,
        border: "none",
        borderBottom: `1px dashed ${col.rule}`,
        padding: "4px 0",
        fontSize: "0.9rem",
        marginBottom: 6
      }
    }), UNIT_CATS.map(c => {
      const mine = shown.filter(u => (u.cat || "core") === c.key);
      if (!mine.length) return null;
      return _jsxs("div", {
        children: [_jsx("div", {
          style: {
            ...caps,
            fontSize: "0.79rem",
            color: col.faint,
            margin: "10px 0 2px"
          },
          children: c.name
        }), mine.slice().sort((a, b) => num(b.per) - num(a.per)).map(u => _jsxs("div", {
          className: "flex items-baseline gap-2",
          style: {
            padding: "5px 0",
            borderTop: `1px solid ${col.rule}`
          },
          children: [_jsxs("div", {
            style: {
              flex: 1,
              minWidth: 0
            },
            children: [_jsx("div", {
              style: {
                ...serif,
                fontSize: "0.95rem",
                color: col.ink
              },
              children: u.name
            }), _jsx("div", {
              style: {
                fontSize: "0.83rem",
                color: col.faint
              },
              children: [u.cat === "character" ? null : num(u.max) > 0 ? `${Math.max(1, num(u.min) || 1)}–${num(u.max)} models` : num(u.min) > 1 ? `${num(u.min)}+ models` : null, TROOP_TYPES[u.troop] || u.troop, plural((u.mounts || []).filter(m => m.name !== "On foot").length, "mount"), plural((u.rules || []).length, "rule"), u.page].filter(Boolean).join(" · ")
            })]
          }), _jsxs("span", {
            className: "tnum",
            style: {
              ...serif,
              fontSize: "0.95rem",
              color: col.ink,
              whiteSpace: "nowrap"
            },
            children: [num(u.per), u.cat === "character" ? "" : " ea"]
          }), editable && _jsx("button", {
            onClick: () => onAdd(rowFor(u)),
            "aria-label": `Muster ${u.name}`,
            className: "rounded px-2 py-1",
            style: {
              fontSize: "0.83rem",
              color: col.ink,
              background: "transparent",
              border: `1px solid ${col.rule}`,
              cursor: "pointer"
            },
            children: "Muster"
          })]
        }, `${u.name}-${u.per}`))]
      }, c.key);
    }), !shown.length && _jsx("p", {
      style: {
        fontSize: "0.85rem",
        color: col.faint,
        marginTop: 10
      },
      children: catalogue.length ? `Nothing matching “${q}”.` : "No units loaded for this army yet."
    })]
  });
}

/* ------------------------------------------------------------------
   The army, as it is at the table.

   Rule wording is not ours and is not kept here, in the repository or
   in the campaign. It is read from the online rules index when a card
   is opened, the way Old World Builder reads it, and cached in the
   reader's own browser. So the text on a card belongs to whoever is
   holding the phone, and an errata there arrives here without anybody
   rebuilding anything. */
const RULES_BASE = "https://tow.whfb.app/";
/* Bump this whenever readRule's output changes. Twice now a browser
   has gone on serving what an older reader stored - first plain
   strings, then blocks with no flavour marked - and a cache that
   outlives its format is worse than no cache, because it looks fine. */
const RULE_READER = 4;
const RULE_CACHE_KEY = "oldworld-rule-text";
const RULE_CACHE_OLD = ["oldworld-rule-text-v1", "oldworld-rule-text-v2"];
const RULE_CACHE_MAX = 400;
const ruleText = new Map(); // path -> string | null (null: looked, nothing there)
let ruleCacheLoaded = false;
const loadRuleCache = () => {
  if (ruleCacheLoaded) return;
  ruleCacheLoaded = true;
  try {
    for (const k of RULE_CACHE_OLD) localStorage.removeItem(k);
    const held = JSON.parse(localStorage.getItem(RULE_CACHE_KEY) || "null");
    if (!held || held.v !== RULE_READER) {
      localStorage.removeItem(RULE_CACHE_KEY);
      return;
    }
    for (const [k, v] of held.items || []) if (v === null || Array.isArray(v)) ruleText.set(k, v); // never trust the shape
  } catch (err) {/* a browser with no storage still works, just slower */}
};
const saveRuleCache = () => {
  try {
    localStorage.setItem(RULE_CACHE_KEY, JSON.stringify({
      v: RULE_READER,
      items: [...ruleText].slice(-RULE_CACHE_MAX)
    }));
  } catch (err) {/* out of quota: the in-memory cache carries the session */}
};

/* The index's own minimal view of a page, read in document order.
   A spell's name is a heading and its Type, Casting Value and Range
   live in a little table, so taking only the long paragraphs leaves a
   wall of effects with nothing to say which spell is which. */
const CHROME = /^(back|source:|last update|url copied|warhammer: the old world|previous\s*[-\u2013\u2014]|next\s*[-\u2013\u2014])/i;
const readRule = doc => {
  const root = doc.querySelector("main") || doc.body;
  const out = [];
  const push = (kind, text) => {
    const t = (text || "").replace(/\s+/g, " ").trim();
    if (t && !CHROME.test(t)) out.push({
      kind,
      text: t
    });
  };
  const walk = node => {
    for (const el of node.children) {
      const tag = el.tagName.toLowerCase();
      if (tag === "nav" || tag === "footer" || tag === "header" || tag === "svg" || tag === "h1") continue;
      if (tag === "table") {
        /* Two shapes here. A spell's table is label and value a row;
           a weapon's profile is a row of headings and a row of
           figures, which only reads if the two are zipped. */
        const rows = [...el.querySelectorAll("tr")].map(tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, " ").trim())).filter(cells => cells.some(Boolean));
        let pairs = [];
        if (rows.length >= 2 && rows[0].length > 2) {
          for (const row of rows.slice(1)) pairs.push(rows[0].map((h, c) => [h, row[c]].filter(Boolean).join(" ")).filter(Boolean).join("  ·  "));
        } else {
          pairs = rows.map(cells => cells.filter(Boolean).join(" "));
        }
        pairs = pairs.filter(Boolean);
        if (pairs.length) push("stat", pairs.join("  ·  "));
        continue; // its cells are not prose
      }
      if (/^h[2-6]$/.test(tag) || el.classList.contains("spell__name")) {
        push("head", el.textContent);
        continue;
      }
      if (tag === "p") {
        /* The index marks a rule's flavour with section-intro, and the
           books set that in italic. */
        push(el.closest(".section-intro") ? "flavour" : "text", el.textContent);
        continue;
      }
      walk(el);
    }
  };
  walk(root);
  /* A lore page opens with its flavour unmarked, and every page that
     opens with prose opens with flavour. */
  if (out.length && out[0].kind === "text") out[0].kind = "flavour";
  return out.length ? out : null;
};
const fetchRule = async (path, base) => {
  if (ruleText.has(path)) return ruleText.get(path);
  let blocks = null;
  try {
    const res = await fetch(`${base}${path}?minimal=true&utm_source=oldworld-campaign&utm_medium=referral`);
    if (res.ok) blocks = readRule(new DOMParser().parseFromString(await res.text(), "text/html"));
  } catch (err) {/* offline, or the index moved: the page reference still shows */}
  ruleText.set(path, blocks);
  return blocks;
};

/* Fetches the wording for everything on screen, a few at a time so a
   big army does not open forty connections at once. */
function useRuleText(paths, base) {
  const [, bump] = useState(0);
  const want = paths.filter(Boolean).join("|");
  useEffect(() => {
    loadRuleCache();
    let live = true;
    const todo = [...new Set(want.split("|").filter(Boolean))].filter(p => !ruleText.has(p));
    if (!todo.length) {
      bump(n => n + 1);
      return;
    }
    (async () => {
      for (let i = 0; i < todo.length && live; i += 4) {
        await Promise.all(todo.slice(i, i + 4).map(p => fetchRule(p, base)));
        if (live) bump(n => n + 1);
      }
      if (live) saveRuleCache();
    })();
    return () => {
      live = false;
    };
  }, [want, base]);
  return ruleText;
}

/* Phone or tablet: a finger, or a screen narrow enough to need the
   same treatment. The same test the stylesheet uses, so the two never
   disagree about what a phone is. */
const PHONE_Q = "(max-width: 900px), (pointer: coarse)";
function usePhone() {
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(PHONE_Q).matches);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(PHONE_Q);
    const on = () => setPhone(m.matches);
    on();
    m.addEventListener ? m.addEventListener("change", on) : m.addListener(on);
    return () => m.removeEventListener ? m.removeEventListener("change", on) : m.removeListener(on);
  }, []);
  return phone;
}
const PROFILE_ROW = ["M", "WS", "BS", "S", "T", "W", "I", "A", "Ld"];
const TROOP_TYPES = {
  RI: "Regular Infantry",
  HI: "Heavy Infantry",
  LI: "Light Infantry",
  MI: "Monstrous Infantry",
  RC: "Regular Cavalry",
  HC: "Heavy Cavalry",
  LC: "Light Cavalry",
  MC: "Monstrous Cavalry",
  RCa: "Regular Cavalry",
  HCa: "Heavy Cavalry",
  LCa: "Light Cavalry",
  MCa: "Monstrous Cavalry",
  MB: "Monstrous Beast",
  MCr: "Monstrous Creature",
  BE: "Behemoth",
  SC: "Swarm",
  WM: "War Machine",
  Ch: "Chariot",
  HCh: "Heavy Chariot",
  LCh: "Light Chariot"
};

/* One statline. Nine columns is too many for a phone, so it is drawn
   as a strip of labelled figures rather than a table. */
function Profile({
  stats,
  col,
  delta = null
}) {
  const rows = Array.isArray(stats) ? stats : [];
  if (!rows.length) return null;
  const buff = col.buff || "#2f6b35";
  const debuff = col.debuff || "#9c2b2f";
  /* Marks belong to the model, never to what it is riding, so they
     land on the first profile that is not a mount's. */
  const marked = delta ? rows.findIndex(r => !/^Mount\b/.test(String(r.Name || ""))) : -1;
  return _jsx("div", {
    style: {
      marginTop: 4
    },
    children: rows.map((r, i) => _jsxs("div", {
      className: "flex flex-wrap items-baseline",
      style: {
        gap: "0 10px",
        padding: "1px 0"
      },
      children: [rows.length > 1 && r.Name && _jsx("span", {
        style: {
          fontSize: "0.82rem",
          color: col.faint,
          flexBasis: "100%"
        },
        children: r.Name
      }), PROFILE_ROW.filter(k => r[k]).map(k => {
        const d = i === marked && delta && delta[k] || 0;
        const now = d ? shiftStat(r[k], d) : null;
        return _jsxs("span", {
          className: "tnum",
          style: {
            fontSize: "0.82rem",
            color: col.ink
          },
          children: [_jsxs("span", {
            style: {
              fontSize: "0.80rem",
              color: col.faint
            },
            children: [k, " "]
          }), now ? _jsxs(_Fragment, {
            children: [_jsx("span", {
              style: {
                color: col.faint
              },
              children: r[k]
            }), _jsx("span", {
              style: {
                color: col.faint,
                fontSize: "0.72rem"
              },
              children: "→"
            }), _jsx("span", {
              style: {
                color: d > 0 ? buff : debuff,
                fontWeight: 600
              },
              children: now
            })]
          }) : r[k]]
        }, k);
      })]
    }, i))
  });
}

/* A rule, with its wording underneath once the index has answered. */
function RuleLine({
  name,
  url,
  page,
  text,
  base,
  col,
  flavour = true
}) {
  return _jsxs("div", {
    style: {
      padding: "5px 0",
      borderTop: `1px solid ${col.rule}`
    },
    children: [_jsxs("div", {
      className: "flex items-baseline gap-2",
      children: [url ? _jsx("a", {
        href: `${base}${url}`,
        target: "_blank",
        rel: "noreferrer",
        style: {
          ...serif,
          fontSize: "0.9rem",
          color: col.ink,
          flex: 1,
          minWidth: 0
        },
        children: name
      }) : _jsx("span", {
        style: {
          ...serif,
          fontSize: "0.9rem",
          color: col.ink,
          flex: 1,
          minWidth: 0
        },
        children: name
      }), page && _jsx("span", {
        style: {
          fontSize: "0.83rem",
          color: col.faint,
          whiteSpace: "nowrap"
        },
        children: page
      })]
    }), text === undefined ? _jsx("div", {
      style: {
        fontSize: "0.82rem",
        color: col.faint,
        marginTop: 2
      },
      children: "reading the index…"
    }) : Array.isArray(text) && text.length ? text.filter(b => flavour || b.kind !== "flavour").map((b, i) => b.kind === "flavour" ? _jsx("p", {
      style: {
        fontSize: "0.82rem",
        color: col.faint,
        margin: "3px 0 0",
        lineHeight: 1.5,
        fontStyle: "italic"
      },
      children: b.text
    }, i) : b.kind === "head" ? _jsx("div", {
      style: {
        ...serif,
        fontSize: "0.86rem",
        color: col.ink,
        margin: "7px 0 0"
      },
      children: b.text
    }, i) : b.kind === "stat" ? _jsx("div", {
      className: "tnum",
      style: {
        fontSize: "0.83rem",
        color: col.faint,
        margin: "1px 0 0"
      },
      children: b.text
    }, i) : _jsx("p", {
      style: {
        fontSize: "0.82rem",
        color: col.ink,
        margin: "3px 0 0",
        lineHeight: 1.5
      },
      children: b.text
    }, i)) : _jsx("div", {
      style: {
        fontSize: "0.82rem",
        color: col.faint,
        marginTop: 2
      },
      children: page ? `Look it up — ${page}.` : "Not in the index; look it up in the book."
    })]
  });
}

/* Everything a general's army is, with nothing to press. One card a
   unit: its profile, what it carries, what it rides, what magic it
   holds, and every rule that applies, spelled out. */
function ArmyCards({
  general,
  roster,
  catalogue,
  items,
  lores,
  base = RULES_BASE,
  credit,
  borne = {}
}) {
  /* Folded shut by default: an army's worth of rules is seven screens
     of scrolling, and at the table you want the one unit you are
     fighting with. Shut, a card still shows its profile. */
  const [open, setOpen] = useState({});
  const toggle = id => setOpen(o => ({
    ...o,
    [id]: !o[id]
  }));
  /* The line of colour before each rule is the part you stop reading
     once you know the rule. Whether it shows is the reader's own
     business, so it is kept on their device rather than shared. */
  const [sect, setSect] = useState({});
  const shut = (id, key) => !sect[`${id}:${key}`];
  const flip = (id, key) => setSect(o => ({
    ...o,
    [`${id}:${key}`]: !o[`${id}:${key}`]
  }));
  const [flavour, setFlavour] = useState(() => {
    try {
      return localStorage.getItem("oldworld-flavour") !== "off";
    } catch (err) {
      return true;
    }
  });
  const toggleFlavour = () => setFlavour(v => {
    try {
      localStorage.setItem("oldworld-flavour", v ? "off" : "on");
    } catch (err) {/* no storage, no memory */}
    return !v;
  });
  const look = name => catalogue.find(x => (x.name || "").toLowerCase() === (name || "").trim().toLowerCase());
  const itemOf = name => items.find(x => (x.name || "").toLowerCase() === (name || "").trim().toLowerCase());
  /* Gain and loss want to be told apart at a glance on cream, and to
     survive a black-and-white print, so they differ in weight as well
     as in hue. */
  const col = {
    ink: "#2e2a24",
    faint: "#6b6050",
    rule: "#cdbf9f",
    accent: "#6b5a3a",
    gain: "#7a5a1e",
    loss: "#8f3a1f",
    buff: "#2f6b35",
    debuff: "#9c2b2f"
  };

  /* What this army actually needs the wording for. */
  const rows = (roster.units || []).filter(u => u && u.name);
  const wanted = [];
  for (const u of rows) {
    const e = look(u.name) || {};
    for (const r of e.rules || u.rules || []) if (r.url) wanted.push(r.url);
    (u.options || []).forEach((o, i) => {
      if (o.kind === "budget" || !(u.opts || {})[i]) return;
      if (o.url) wanted.push(o.url);
      for (const k of o.kit || []) if (k.url) wanted.push(k.url);
    });
    const picked = Object.values(u.picks || {}).flat().filter(Boolean);
    for (const p of picked) {
      const it = itemOf(p.name);
      if (it && it.url) wanted.push(it.url);
    }
    for (const key of u.lore ? [u.lore] : (u.lores || []).length === 1 ? u.lores : []) {
      const lore = (lores || {})[key];
      for (const sp of lore && lore.spells || []) if (sp.url) wanted.push(sp.url);
    }
  }
  const text = useRuleText(wanted, base);
  if (!rows.length) {
    return _jsxs("p", {
      style: {
        fontSize: "0.9rem",
        color: col.faint
      },
      children: [general.name, " has nothing mustered yet."]
    });
  }
  const total = rows.reduce((n, u) => n + unitPts(u), 0);
  return _jsxs("div", {
    children: [_jsxs("div", {
      className: "flex items-baseline justify-between gap-3",
      style: {
        borderBottom: `2px solid ${col.ink}`,
        paddingBottom: 4,
        marginBottom: 10
      },
      children: [_jsxs("span", {
        style: {
          ...serif,
          fontSize: "1.15rem",
          color: col.ink
        },
        children: [general.name, general.faction && _jsx("span", {
          className: "ml-2",
          style: {
            fontSize: "0.8rem",
            color: col.faint
          },
          children: general.faction
        })]
      }), _jsxs("span", {
        className: "tnum",
        style: {
          ...serif,
          fontSize: "1.05rem",
          color: col.ink
        },
        children: [total, " pts"]
      })]
    }), _jsxs("div", {
      className: "no-print flex flex-wrap items-center",
      style: {
        gap: 4,
        marginBottom: 10
      },
      children: [rows.length > 1 && rows.map(u => _jsxs("button", {
        onClick: () => {
          setOpen(o => ({
            ...o,
            [u.id]: true
          }));
          const el = document.getElementById(`card-${u.id}`);
          if (el) el.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        },
        className: "rounded px-2 py-1",
        style: {
          ...serif,
          fontSize: "0.83rem",
          color: col.ink,
          background: "transparent",
          border: `1px solid ${col.rule}`,
          cursor: "pointer"
        },
        children: [unitN(u) > 1 ? `${unitN(u)} × ` : "", u.name]
      }, u.id)), rows.length > 1 && _jsx("button", {
        onClick: () => {
          const anyShut = rows.some(u => !open[u.id]);
          setOpen(Object.fromEntries(rows.map(u => [u.id, anyShut])));
        },
        className: "rounded px-2 py-1",
        style: {
          fontSize: "0.79rem",
          color: col.faint,
          background: "transparent",
          border: `1px dashed ${col.rule}`,
          cursor: "pointer"
        },
        children: rows.some(u => !open[u.id]) ? "Open all" : "Close all"
      }), _jsx("button", {
        onClick: toggleFlavour,
        "aria-label": flavour ? "Hide the flavour text" : "Show the flavour text",
        className: "rounded px-2 py-1",
        style: {
          fontSize: "0.79rem",
          color: col.faint,
          background: "transparent",
          border: `1px dashed ${col.rule}`,
          cursor: "pointer"
        },
        children: flavour ? "Hide flavour" : "Show flavour"
      })]
    }), UNIT_CATS.map(c => {
      const mine = rows.filter(u => u.cat === c.key || c.key === "core" && !UNIT_CATS.some(x => x.key === u.cat));
      if (!mine.length) return null;
      return _jsxs("div", {
        children: [_jsx("div", {
          style: {
            ...caps,
            fontSize: "0.80rem",
            color: col.faint,
            margin: "12px 0 4px"
          },
          children: c.name
        }), mine.map(u => {
          const e = look(u.name) || {};
          const bear = borne[u.id] || null;
          const n = unitN(u);
          const on = i => !!(u.opts || {})[i];
          const taken = sec => (u.options || []).map((o, i) => ({
            o,
            i
          })).filter(x => (x.o.section || "options") === sec && x.o.kind !== "budget" && on(x.i));
          /* What a model carries and what it is are different
             things: a halberd is carried, a Wizard level is not. */
          const gear = taken("equipment");
          const extras = taken("options");
          const command = taken("command");
          const mountPick = taken("mount")[0];
          const mount = mountPick && (e.mounts || []).find(x => x.name === mountPick.o.label);
          const magic = Object.entries(u.picks || {}).flatMap(([i, ps]) => (Array.isArray(ps) ? ps : []).map(p => ({
            p,
            o: (u.options || [])[i]
          }))).filter(x => x.p && x.p.name);
          /* What the unit always has, plus whatever its choices
             brought with them, each rule only once. */
          const chosen = (u.options || []).map((o, i) => ({
            o,
            i
          })).filter(x => on(x.i) && x.o.url && x.o.kind !== "budget").map(x => ({
            name: x.o.label,
            url: x.o.url,
            page: x.o.page
          }));
          const kit = (u.options || []).filter((o, i) => on(i) && o.kind !== "budget" && Array.isArray(o.kit)).flatMap(o => o.kit).filter((k, i, all) => all.findIndex(x => x.url === k.url) === i);
          const rules = [...(e.rules || u.rules || []), ...chosen].filter((r, i, all) => all.findIndex(x => (x.url || x.name) === (r.url || r.name)) === i);
          /* One lore, the one chosen. A wizard with a single lore
             available has nothing to choose, so it is simply hers. */
          const loreKeys = u.lore ? [u.lore] : (u.lores || []).length === 1 ? u.lores : [];
          const myLores = loreKeys.map(k => (lores || {})[k]).filter(Boolean);
          const loreUnset = !loreKeys.length && (u.lores || []).length > 1;

          /* Folded, a section still names what is in it: the rules
             a unit has are what you scan for, the wording is what
             you read once you have found the one you want. */
          const Section = ({
            name,
            keyName,
            count,
            names,
            italic,
            children
          }) => {
            const isShut = shut(u.id, keyName);
            return _jsxs("div", {
              style: {
                marginTop: 6
              },
              children: [_jsxs("button", {
                onClick: () => flip(u.id, keyName),
                "aria-expanded": !isShut,
                "aria-label": `${isShut ? "Open" : "Fold up"} ${name} for ${u.name}`,
                style: {
                  ...caps,
                  fontSize: "0.82rem",
                  color: col.faint,
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  width: "100%",
                  textAlign: "left",
                  fontStyle: italic ? "italic" : undefined
                },
                children: [_jsx("span", {
                  className: "no-print",
                  children: isShut ? "\u25b8 " : "\u25be "
                }), name, _jsxs("span", {
                  className: "tnum",
                  style: {
                    opacity: 0.75
                  },
                  children: [" ", count]
                })]
              }), isShut ? _jsx("div", {
                className: "no-print",
                style: {
                  fontSize: "0.83rem",
                  color: col.ink,
                  lineHeight: 1.5
                },
                children: names
              }) : null, _jsx("div", {
                className: "card-body",
                style: {
                  display: isShut ? "none" : "block"
                },
                children: children
              })]
            });
          };
          const Field = ({
            label,
            children
          }) => _jsxs("div", {
            className: "flex items-baseline gap-2",
            style: {
              padding: "2px 0"
            },
            children: [_jsx("span", {
              style: {
                ...caps,
                fontSize: "0.82rem",
                color: col.faint,
                minWidth: "6.4em",
                flexShrink: 0,
                whiteSpace: "nowrap"
              },
              children: label
            }), _jsx("span", {
              style: {
                fontSize: "0.86rem",
                color: col.ink,
                flex: 1,
                minWidth: 0
              },
              children: children
            })]
          });
          return _jsxs("div", {
            id: `card-${u.id}`,
            style: {
              border: `1px solid ${col.rule}`,
              borderRadius: 2,
              padding: "9px 10px",
              marginBottom: 8,
              background: "#fffdf6",
              breakInside: "avoid",
              scrollMarginTop: 8
            },
            children: [_jsxs("button", {
              onClick: () => toggle(u.id),
              "aria-expanded": !!open[u.id],
              "aria-label": `${open[u.id] ? "Fold up" : "Open"} ${u.name}`,
              style: {
                width: "100%",
                textAlign: "left",
                background: "transparent",
                border: "none",
                padding: 0,
                cursor: "pointer",
                color: "inherit"
              },
              children: [_jsxs("div", {
                className: "flex items-baseline justify-between gap-2",
                children: [_jsxs("span", {
                  style: {
                    ...serif,
                    fontSize: "1.02rem",
                    color: col.ink
                  },
                  children: [_jsx("span", {
                    className: "no-print",
                    style: {
                      color: col.faint,
                      fontSize: "0.8rem"
                    },
                    children: open[u.id] ? "▾ " : "▸ "
                  }), n > 1 && _jsxs("span", {
                    className: "tnum",
                    style: {
                      color: col.faint
                    },
                    children: [n, " × "]
                  }), u.name]
                }), _jsx("span", {
                  className: "tnum",
                  style: {
                    ...serif,
                    fontSize: "0.95rem",
                    color: col.ink
                  },
                  children: unitPts(u)
                })]
              }), _jsx("div", {
                style: {
                  fontSize: "0.79rem",
                  color: col.faint
                },
                children: [TROOP_TYPES[e.troop] || e.troop, e.page].filter(Boolean).join(" · ")
              }), _jsx(Profile, {
                stats: [...(e.stats || []), ...(mount && mount.stats ? mount.stats.map(r => ({
                  ...r,
                  Name: `Mount · ${mount.name}`
                })) : mountPick && mountPick.o.label !== "On foot" ? [{
                  Name: `Mount · ${mountPick.o.label}`
                }] : [])],
                col: col,
                delta: bear ? bear.delta : null
              }), bear && _jsxs("div", {
                style: {
                  marginTop: 5,
                  paddingTop: 4,
                  borderTop: `1px dotted ${col.rule}`
                },
                children: [_jsxs("div", {
                  style: {
                    ...serif,
                    fontSize: "0.88rem",
                    color: col.ink
                  },
                  children: [bear.who, bear.label && _jsxs("span", {
                    style: {
                      ...caps,
                      fontSize: "0.74rem",
                      color: col.faint
                    },
                    children: [" · ", bear.label]
                  })]
                }), bear.lines.map((l, i) => _jsxs("div", {
                  style: {
                    fontSize: "0.83rem",
                    lineHeight: 1.45,
                    color: l.kind === "loss" ? col.loss : l.kind === "vow" ? col.faint : col.gain
                  },
                  children: [l.name && _jsx("span", {
                    style: {
                      fontWeight: 600
                    },
                    children: l.name
                  }), l.name && l.effect ? " · " : "", l.effect]
                }, i))]
              })]
            }), _jsxs("div", {
              className: "card-body",
              style: {
                display: open[u.id] ? "block" : "none"
              },
              children: [_jsxs("div", {
                style: {
                  marginTop: 6
                },
                children: [gear.length > 0 && _jsx(Field, {
                  label: "Carries",
                  children: gear.map(x => x.o.label).join(", ")
                }), extras.length > 0 && _jsx(Field, {
                  label: "Upgrades",
                  children: extras.map(x => x.o.label).join(", ")
                }), command.length > 0 && _jsx(Field, {
                  label: "Command",
                  children: command.map(x => x.o.label).join(", ")
                }), magic.length > 0 && _jsx(Field, {
                  label: "Magic",
                  children: magic.map((x, i) => _jsxs("span", {
                    children: [i > 0 ? ", " : "", x.p.name, _jsxs("span", {
                      className: "tnum",
                      style: {
                        color: col.faint
                      },
                      children: [" ", num(x.p.pts)]
                    })]
                  }, i))
                })]
              }), magic.length > 0 && _jsx("div", {
                style: {
                  marginTop: 6
                },
                children: magic.map((x, i) => {
                  const it = itemOf(x.p.name) || {};
                  return _jsx(RuleLine, {
                    name: x.p.name,
                    url: it.url,
                    page: it.page,
                    text: it.url ? text.get(it.url) : null,
                    base: base,
                    col: col,
                    flavour: flavour
                  }, `i${i}`);
                })
              }), kit.length > 0 && _jsx(Section, {
                name: "Weapons and armour",
                keyName: "kit",
                count: kit.length,
                names: kit.map(k => k.name).join(", "),
                children: kit.map((k, i) => _jsx(RuleLine, {
                  name: k.name,
                  url: k.url,
                  page: k.page,
                  text: text.get(k.url),
                  base: base,
                  col: col,
                  flavour: flavour
                }, `k${i}`))
              }), rules.length > 0 && _jsx(Section, {
                name: "Special rules",
                keyName: "rules",
                count: rules.length,
                names: rules.map(r => r.name).join(", "),
                children: rules.map((r, i) => _jsx(RuleLine, {
                  name: r.name,
                  url: r.url,
                  page: r.page,
                  text: r.url ? text.get(r.url) : null,
                  base: base,
                  col: col,
                  flavour: flavour
                }, i))
              }), loreUnset && _jsx("p", {
                style: {
                  fontSize: "0.8rem",
                  color: col.faint,
                  marginTop: 6
                },
                children: "No lore chosen yet — pick one on the unit's Magic page."
              }), myLores.length > 0 && _jsx(Section, {
                name: "Magic",
                keyName: "magic",
                italic: true,
                count: myLores.reduce((n, l) => n + (l.spells || []).length, 0),
                names: myLores.map(l => l.name).join(", "),
                children: myLores.map((lore, li) => _jsxs("div", {
                  style: {
                    marginTop: 3,
                    fontStyle: "italic"
                  },
                  children: [_jsx("div", {
                    style: {
                      ...serif,
                      fontSize: "0.9rem",
                      color: col.ink
                    },
                    children: lore.name
                  }), (lore.spells || []).map((sp, si) => _jsx(RuleLine, {
                    name: `${sp.index === "signature" ? "Signature" : sp.index} · ${sp.name}`,
                    url: sp.url,
                    page: sp.page,
                    text: sp.url ? text.get(sp.url) : null,
                    base: base,
                    col: col,
                    flavour: flavour
                  }, si))]
                }, li))
              })]
            })]
          }, u.id);
        })]
      }, c.key);
    }), _jsxs("p", {
      style: {
        fontSize: "0.82rem",
        color: col.faint,
        marginTop: 10,
        lineHeight: 1.5
      },
      children: ["Rule wording is read from the Warhammer: The Old World Online Rules Index at", " ", _jsx("a", {
        href: base,
        target: "_blank",
        rel: "noreferrer",
        style: {
          color: col.accent
        },
        children: "tow.whfb.app"
      }), " ", "as each card is opened, and kept only in this browser.", credit ? ` ${credit}` : ""]
    })]
  });
}

/* The rules of the campaign, as a player needs them. Kept in the app
   rather than in a message somewhere, so there is one copy and it is
   the one everybody is looking at. */
const RULES = [{
  h: "Signing in",
  p: ["Open the link and select your name. If you choose incorrectly, message the Grand Duke, who can release you.", "The Grand Duke runs the campaign: starting and ending rounds, placing armies, and settling anything that needs a hand. He can also give orders on anyone's behalf if someone cannot get to a screen."]
}, {
  h: "A round",
  p: ["Generals are called in turn. When it is your turn you give one order for your one army.", "Nothing you do is visible to anyone else until the round is revealed.", "When everyone has ordered, the Grand Duke reveals the round. Armies march, ground changes hands, and any battles are laid out for everyone to see."]
}, {
  h: "Your order",
  p: ["Click the territory your army is standing in. The panel shows every road out of it, where each one leads and who holds it. You may perform one of three different actions:", "March: pick a destination and give the order. Every March you make rolls a d100, with varying results for your next battle (higher results better). You may March by road, mountain pass or sea, with roads being the safest (no modifier), while a sea crossing is -5 and a mountain pass -10 for the dangers of those routes.", "Hold: stay where you are. This may seem appealing, but beware, the Rot will soon set in if you remain still for too long.", "Claim: Replaces Hold if you are standing on ground that is not already yours. Your army claims that territory and it will change to your colour at the end of the round. However, if an enemy marches into that territory in the same round, the claim fails and a battle decides who holds it."]
}, {
  h: "Capitals and supply",
  p: ["Every general has a capital, the territory you started in, marked by a keep flying your colours. This cannot be moved by any means.", "An army is fed down a supply line of your own territories running back to the capital. The longer the line, the larger the bonus to your marching rolls, up to +10.", "If a supply line is cut, an army will be Stranded. You are stranded if you are standing on ground that is not yours, if no unbroken run of your territories reaches home, or if your capital has fallen. Losing your capital strands every army you have. A Stranded army is more likely to start its next battle at a disadvantage.", "Think carefully, you must expand your empire, but do not leave your supply lines exposed. Taking one territory out of the middle of someone's holdings severs everything beyond it, and leaving your capital undefended can have serious consequences."]
}, {
  h: "The Rot sets in",
  p: ["The first round an army holds is free — you need it to claim ground you have just marched onto.", "From the second round running in the same place, the camp begins to rot: short rations, sickness in the lines, desertion, mutiny. The longer you sit, the worse it gets. The worst results cost you the territory outright as it throws off your banner and devolves into anarchy.", "The army card tells you how long you have been camped before you order another hold."]
}, {
  h: "Battles",
  p: ["When two armies meet in a territory at the reveal of a round, or when two armies take the same road in opposite directions, a battle follows. In a territory, the battle decides who claims the territory; on the road they meet in the middle and fight there, and no territory changes hands.", "When the round is revealed, everyone sees the matchups: who is fighting whom, and what toll the March, the Rot or any other effect has taken on both armies.", "Every battle is given a reason for being fought, worked out from the position rather than rolled for: a march into ground somebody else holds is a war of conquest, a fight in a capital is an assault on the seat of power, a pass is a fight over the only way through, and an army that set out with no line home has nowhere left to run.", "Open the battle and you get the whole scenario: the muster everyone is building to, how many rounds it runs, the table size, how victory is decided, what the ground looks like, which deployment map to use, who takes the first turn, and which of the Random Happenings tables is loose on the field.", "Everyone musters to the same points, and it rises as the war does. We open at 500 — Battle March skirmishes between vanguards — and the Grand Duke raises it as the campaign escalates, through 750, 1000 and on up to 2000. Every game is played on a 6′ × 4′ table.", "Open a battle and press Open at the table. This is a tracker for your games of Warhammer: The Old World. This is designed for your mobile device and has 3 sections:", "Scenario has everything you need to set up: the points, the rounds, why you are fighting and how it is won, what the ground looks like, what is being fought over, who takes the first turn, a scale diagram of the deployment map with its measurements and a suggested terrain layout, the full Random Happenings table with what each result does, the victory points, and whatever each side is carrying out of the campaign. There is still a print button on it if you would rather have paper.", "The game is where the victory points go in as they are scored, round by round, with a button for each of the usual ones — a trove held, a standard taken, their general down — and a box for anything else. Both of you can be adding to the same battle from different phones. Nothing is tallied at the end, because the record is already made: press who held the field and the battle is filed exactly as it was played.", "Lists is for army lists, and is not built yet. COMING SOON"]
}, {
  h: "Faction rules",
  p: ["Each faction has a bespoke risk-reward faction rule that plays to their own particular strengths. These are listed below."]
}, {
  h: "Bretonnia · the Tourney",
  p: ["Bretonnia keeps its knights sharp between wars. An army standing still in its own country may call a tourney instead of letting the camp rot. You may not call a tourney two rounds running.", "Up to three knights from a Bretonnian army may compete. They will participate in three jousts, three passes each, played in the app against a rival dukedom, following the rules from Full Tilt. Both lances are levelled at once: you choose a ploy, they choose theirs, and the two are turned over together.", "The three who ride for you are characters in your army, named by you. Win the day and the knight who rode best is raised before the court and a permanent honour on that character, worth a point of a characteristic, a point of armour, or a little more room for magic items is awarded. Lose and the knight who rode worst is marked with a disgrace. A draw has no effect. A marked knight who later wins the day rides out from under it instead of taking a new honour, so a bad tourney is something you can ride back from. Only one knight can be honoured or disgraced per tourney, and nobody can be honoured or disgraced more than three times."]
}, {
  h: "Chaos · the Path to Glory",
  p: ["Chaos grows by single combat to draw the Gaze of the Dark Gods. When one of your characters kills their opponent in a challenge you roll on the Gaze of the Gods table, but in this campaign the boon does not end with the game. Your champion keeps it permanently, accruing gifts for their service to their patron. Record the challenges you won when you write up a battle.", "For each challenge won, you may either refuse or accept a gift from your patron god. If you refuse, nothing happens. If you accept a gift you roll a D6 and compare it to the number of gifts already received. If the roll is equal to or lower than the number of gifts already received, your character is lost, either turned into a chaos spawn, or a fate much worse at the whims of their dark masters. Replace them with a new character of the same type without any gifts."]
}, {
  h: "Greenskins · Da Biggest an' Da Best",
  p: ["Greenskins grow by fighting. Every battle a Greenskin army has, its Warboss will grow in strength and stature, represented by WAAAGH points. You gain one for a scrap you lost (any scrap is a good scrap), two for a scrap you won. Every three points the Warboss grows in strength: Leadership first, then Strength, then a Wound, then an Attack. These buffs are cumulative.", "The danger is not the enemy, but your own lads. Go two rounds without a battle and somebody in the tribe starts saying he could do a better job, coming back bolder for every round you ignore it. Only an actual battle quiets them down.", "When an underling steps up you can choose either to let ’im ’ave a go, or send ’im off wiv some boyz.", "If you decide to let ’im ’ave a go, the Warboss directly confronts his mutinous underling in a fight to the death. The bigger the Warboss, the more likely you are to fight them off; while the longer you have been standing about the worse your odds. Lose, and there is a new boss, the old one is removed from your roster and a new Warboss is named, keeping only a few of the old one's WAAAGH points.", "If you send ’im off, he takes some of your army with him, which costs the boss three WAAAGH points but avoids bloodshed."]
}, {
  h: "High Elves · the Roll of Honour",
  p: ["A prince of Ulthuan says beforehand what he means to do, in front of everybody.", "Before a battle you may name one deed from the Roll of Honour. You must also decide if you are seeking to fulfil this deed as a Glorious Honour, or to seek penance for a Mark of Shame.", "Each deed can only be chosen once. Your opponent sees what you have promised and is welcome to try and stop you. There is no shame in promising nothing.", "Make good on it and the deed is inscribed: gain a Glorious Honour, or cancel out an existing Mark of Shame.", "Fail and your word is broken, earning your general a Mark of Shame. Your general may have up to three Marks of Shame."],
  rows: DEEDS.map(d => [d.name, d.needs.replace(/\.$/, "")])
}, {
  h: "Wood Elves · the favour of Athel Loren",
  p: ["The Wood Elves answer to Athel Loren, which tolerates its elves rather than belongs to them, and their prowess is closely tied to the forests of the Old World.", "Hold more of the Wild than Tilled or Blighted Land and Athel Loren's favour rises a step at every reveal; hold more Tilled or Blighted Land than Wild and risk being forsaken by the forest. Mountains, passes and the frozen north move it neither way, and every territory says which it is when you look at it.", "Where the favour stands shows on the army card and on every battle sheet you fight under."],
  rows: FAVOUR_STEPS.map(s => [`${s.n > 0 ? "+" : s.n < 0 ? "−" : ""}${Math.abs(s.n)} · ${s.name}`, s.table])
}, {
  h: "After the game",
  p: ["Say who emerged victorious, and who must slink away in shame. When defeated, your army falls back the way they came. If they cannot (for example due to a rear offensive from another army) then dire consequences may follow for your next battle.", "Units slain and units lost are needed for every army. Victory points, banners taken and whether a general was felled are there if you tracked them, and there is a line for any heroic deeds worthy of tapestries or tales."]
}, {
  h: "Standings",
  p: ["The button by the round card opens the table: territories held, battles won, units slain, kill ratio, victory points and enemy generals felled. The leader in each column is picked out in gold."]
}, {
  h: "Getting around the map",
  p: ["Drag the map to move it. Zoom with the control at the top left. The button in the header switches between the full-width map and a view of the whole thing at once.", "Hovering a territory names it and says who holds it. Roads stay hidden until you pick up an army, so the map stays legible."]
}];
const FIXED_GENERALS = [{
  id: "oli",
  name: "Oli",
  faction: "Bretonnia",
  color: "#2e5f96"
}, {
  id: "josh",
  name: "Josh",
  faction: "Chaos (Slaanesh)",
  color: "#b0478f"
}, {
  id: "jonny",
  name: "Jonny",
  faction: "Orcs & Goblins",
  color: "#35643c"
}, {
  id: "nick",
  name: "Nick",
  faction: "High Elves",
  color: "#6fb3c9"
}, {
  id: "phil",
  name: "Phil",
  faction: "Wood Elves",
  color: "#b0762f"
}, {
  id: "alex",
  name: "Alex",
  faction: "Chaos (Khorne)",
  color: "#9c2b2f"
}];

/* Hand-picked colours first, so the early generals look chosen rather than
   generated. Past those, colours are spun off the golden angle, which keeps
   neighbouring hues apart however many generals join. */
const SPARE_COLORS = ["#77488a", "#2f7f7f", "#c9b892", "#5a6bb0", "#8a6a3c", "#a8437a"];
const hslHex = (h, s, l) => {
  const f = n => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

/* A colour no general is already using. Never runs out. */
const nextColor = used => {
  const taken = new Set(used.map(c => String(c).toLowerCase()));
  const spare = SPARE_COLORS.find(c => !taken.has(c.toLowerCase()));
  if (spare) return spare;
  for (let i = 0; i < 360; i++) {
    const c = hslHex(i * 137.508 % 360, 0.42, i % 2 ? 0.38 : 0.55);
    if (!taken.has(c)) return c;
  }
  return "#6b7d85";
};
const INK = {
  night: "#101a1f",
  sea: "#16262e",
  seaLine: "#20353f",
  land: "#b5ad98",
  stroke: "#0b1216",
  paper: "#e9e3d3",
  muted: "#7f8d94",
  panel: "#182930",
  panelHi: "#22363f",
  rule: "#26404a",
  accent: "#7fa8c9"
};
const STORAGE_KEY = "oldworld-campaign-v3";
const IMG_KEY = "oldworld-backdrop-v2";
const HERALDRY_KEY = "oldworld-heraldry-v1";
const ME_KEY = "oldworld-me"; // personal, not shared: which general this device plays

/* Whoever runs the campaign. Only this general may start a round, reveal it,
   or move on to the next. A device that hasn't claimed anyone can still do it,
   so the map is usable for setup and testing.

   The host is part of the campaign now, not the code: whoever holds the crown
   in the Generals panel. This is only the fallback for a campaign that has
   never named one, and for one whose host has since left the table. */
const DEFAULT_HOST_ID = "oli";
const hostOf = c => {
  const list = c?.generals || [];
  if (c?.hostId && list.some(g => g.id === c.hostId)) return c.hostId;
  if (list.some(g => g.id === DEFAULT_HOST_ID)) return DEFAULT_HOST_ID;
  return list[0]?.id || null;
};
const POLL_MS = 8000;
const POLL_MS_LIVE = 3000; // during a running round, devices need to keep closer step
const LOG_CAP = 100;

/* ---------------------------------------------------------------------
   BUILT-IN CAMPAIGN

   Paste an exported campaign object here and it becomes the starting map
   for anyone who opens this, with no storage needed. Saved play still
   overrides it — this is only what a fresh, empty slate looks like.

   Leave it null and the starter regions below are used instead.
--------------------------------------------------------------------- */
/* The campaign map artwork, built in so it needs no upload.
   Warhammer Community's Old World map, re-encoded for size. */
/* The artwork comes in two sizes. The small one paints at once; the
   detailed one is 3200px and nearly ten times the weight, so it loads
   behind it and is swapped in when it is ready. Zoomed in, that is the
   difference between reading "Fort Straghov" and guessing at it.

   ?v= is replaced by build.mjs with a hash of each file. Pages caches
   images for ten minutes like everything else, so without it a redrawn
   map would keep showing the old one. The paths stay put, so a campaign
   that saved a pointer to one still resolves. */
const DEFAULT_BACKDROP = {
  src: "assets/map.webp?v=40fa80f0",
  x: 0,
  y: 0,
  scale: 1,
  opacity: 1
};
const BACKDROP_HI = "assets/map-hi.webp?v=a612e57e";
const SAVED_CAMPAIGN = {
  title: "The Old World Campaign",
  round: 1,
  hostId: "oli",
  generals: [{
    "id": "oli",
    "name": "Oli",
    "faction": "Bretonnia",
    "color": "#2e5f96"
  }, {
    "id": "josh",
    "name": "Josh",
    "faction": "Chaos (Slaanesh)",
    "color": "#b0478f"
  }, {
    "id": "jonny",
    "name": "Jonny",
    "faction": "Orcs & Goblins",
    "color": "#35643c"
  }, {
    "id": "nick",
    "name": "Nick",
    "faction": "High Elves",
    "color": "#6fb3c9"
  }, {
    "id": "phil",
    "name": "Phil",
    "faction": "Wood Elves",
    "color": "#b0762f"
  }, {
    "id": "alex",
    "name": "Alex",
    "faction": "Chaos (Khorne)",
    "color": "#9c2b2f"
  }],
  territories: [{
    "id": "t-athel-loren",
    "name": "Athel Loren",
    "realm": "",
    "points": [[291, 658], [291, 664], [286, 671], [295, 683], [295, 696], [298, 700], [297, 709], [301, 715], [300, 723], [308, 743], [326, 751], [336, 749], [352, 757], [362, 752], [371, 752], [380, 758], [387, 757], [393, 762], [404, 759], [415, 752], [416, 746], [407, 735], [404, 719], [389, 706], [387, 701], [374, 696], [371, 688], [364, 685], [359, 678], [350, 676], [344, 669], [330, 664], [326, 658], [312, 650], [299, 651]]
  }, {
    "id": "t-averland-stirland",
    "name": "Averland & Stirland",
    "realm": "",
    "points": [[507, 633], [481, 616], [474, 602], [462, 599], [451, 601], [434, 610], [414, 609], [395, 618], [378, 621], [366, 630], [352, 634], [343, 630], [331, 632], [324, 628], [312, 649], [326, 657], [330, 663], [344, 668], [350, 675], [359, 677], [372, 688], [374, 695], [387, 700], [404, 718], [436, 695], [451, 693], [462, 678], [469, 677], [497, 661], [504, 648]]
  }, {
    "id": "t-bilbali-novareno",
    "name": "Bilbali & Novareno",
    "realm": "",
    "points": [[96, 691], [94, 696], [94, 708], [96, 713], [105, 720], [112, 719], [116, 724], [121, 725], [132, 737], [136, 736], [145, 743], [152, 743], [159, 748], [169, 747], [180, 752], [190, 751], [197, 746], [195, 741], [196, 736], [193, 732], [194, 720], [188, 713], [180, 715], [179, 722], [176, 724], [173, 722], [172, 717], [165, 716], [161, 710], [156, 708], [147, 710], [144, 704], [140, 705], [135, 702], [133, 698], [134, 694], [131, 692], [121, 692], [111, 686], [103, 687]]
  }, {
    "id": "t-black-fire-pass",
    "name": "Black Fire Pass",
    "realm": "",
    "points": [[531, 679], [516, 670], [510, 670], [498, 661], [490, 664], [469, 678], [462, 679], [451, 694], [436, 696], [430, 702], [424, 704], [420, 710], [406, 717], [405, 725], [408, 729], [408, 735], [417, 745], [436, 730], [443, 730], [461, 717], [471, 716], [477, 724], [483, 727], [483, 732], [487, 739], [494, 745], [511, 728], [511, 722], [517, 714], [520, 700], [531, 684]]
  }, {
    "id": "t-bretonnia-south",
    "name": "Bretonnia (South)",
    "realm": "",
    "points": [[179, 676], [176, 686], [181, 706], [188, 711], [195, 710], [209, 719], [205, 725], [199, 718], [195, 719], [194, 732], [200, 748], [211, 752], [237, 742], [252, 745], [261, 742], [268, 742], [272, 745], [282, 743], [297, 748], [306, 742], [299, 723], [300, 715], [296, 709], [294, 683], [286, 672], [263, 677], [249, 671], [235, 669], [227, 663], [220, 664], [208, 659], [199, 664], [196, 663]]
  }, {
    "id": "t-couronne-gisoreux",
    "name": "Couronne & Gisoreux",
    "realm": "",
    "points": [[173, 514], [165, 525], [167, 531], [157, 533], [159, 542], [152, 547], [173, 570], [175, 580], [170, 595], [161, 601], [161, 610], [186, 627], [180, 641], [194, 656], [195, 662], [211, 658], [268, 676], [285, 671], [290, 658], [299, 650], [311, 649], [324, 627], [321, 613], [310, 599], [296, 592], [285, 592], [273, 582], [265, 556], [244, 540], [236, 524], [226, 522], [214, 528], [212, 535], [205, 530], [197, 533], [194, 530], [197, 523], [181, 512]]
  }, {
    "id": "t-crooked-moon-territory",
    "name": "Crooked Moon Territory",
    "realm": "",
    "points": [[556, 587], [543, 598], [532, 613], [508, 633], [499, 661], [510, 669], [516, 669], [529, 676], [532, 680], [559, 675], [587, 687], [606, 702], [612, 700], [618, 690], [614, 677], [622, 667], [618, 652], [622, 643], [621, 634], [632, 626], [626, 614], [626, 606], [623, 600], [610, 590], [610, 585], [606, 582], [586, 578], [575, 584], [568, 583], [560, 588]]
  }, {
    "id": "t-dragonback-mountains",
    "name": "Dragonback Mountains",
    "realm": "",
    "points": [[439, 781], [425, 782], [409, 790], [410, 794], [408, 798], [398, 806], [398, 811], [390, 815], [386, 821], [387, 824], [383, 828], [379, 827], [380, 832], [376, 835], [376, 844], [382, 849], [382, 855], [396, 849], [402, 840], [402, 836], [414, 825], [414, 820], [421, 815], [421, 806], [431, 798], [431, 792], [437, 789]]
  }, {
    "id": "t-estalia",
    "name": "Estalia",
    "realm": "",
    "points": [[46, 709], [50, 748], [33, 793], [23, 793], [14, 808], [20, 835], [32, 832], [35, 812], [57, 820], [79, 795], [80, 806], [96, 811], [124, 796], [130, 818], [144, 821], [154, 833], [169, 825], [182, 846], [208, 844], [215, 804], [206, 788], [209, 751], [147, 745], [93, 715], [86, 702], [65, 695]]
  }, {
    "id": "t-lyonesse",
    "name": "Lyonesse",
    "realm": "",
    "points": [[109, 557], [104, 565], [107, 573], [102, 585], [111, 599], [109, 607], [112, 614], [121, 618], [125, 629], [131, 631], [139, 627], [143, 635], [149, 635], [153, 639], [159, 633], [165, 639], [180, 638], [185, 627], [172, 618], [167, 618], [160, 610], [160, 601], [173, 588], [172, 570], [158, 556], [150, 557], [147, 546], [140, 547], [137, 552], [130, 547]]
  }, {
    "id": "t-mad-dog-pass",
    "name": "Mad Dog Pass",
    "realm": "",
    "points": [[533, 681], [527, 694], [521, 700], [518, 714], [512, 722], [512, 728], [493, 746], [485, 763], [490, 771], [517, 791], [530, 789], [540, 790], [546, 795], [556, 794], [562, 798], [601, 799], [603, 784], [594, 773], [593, 760], [584, 753], [583, 746], [587, 740], [588, 726], [601, 716], [602, 708], [606, 703], [587, 688], [559, 676]]
  }, {
    "id": "t-middenland-talabecland",
    "name": "Middenland & Talabecland",
    "realm": "",
    "points": [[515, 568], [502, 546], [477, 542], [473, 536], [451, 525], [445, 518], [442, 504], [429, 497], [417, 483], [384, 470], [359, 485], [357, 503], [361, 510], [361, 524], [350, 542], [330, 553], [325, 565], [327, 575], [310, 598], [322, 613], [326, 629], [343, 629], [352, 633], [414, 608], [434, 609], [462, 598], [475, 601], [503, 583]]
  }, {
    "id": "t-miragliano",
    "name": "Miragliano",
    "realm": "",
    "points": [[207, 766], [212, 775], [212, 779], [218, 785], [215, 790], [229, 799], [238, 794], [240, 787], [245, 784], [245, 775], [248, 772], [254, 776], [258, 770], [266, 771], [272, 769], [278, 763], [283, 762], [289, 755], [293, 754], [295, 749], [289, 748], [282, 744], [272, 746], [268, 743], [261, 743], [256, 746], [252, 746], [246, 743], [237, 743], [233, 746], [226, 746], [223, 749], [212, 752], [211, 757], [207, 762]]
  }, {
    "id": "t-norsca-north",
    "name": "Norsca (North)",
    "realm": "",
    "points": [[459, 316], [414, 287], [376, 280], [362, 258], [363, 251], [356, 248], [347, 252], [333, 275], [324, 281], [323, 289], [312, 298], [308, 311], [290, 303], [277, 303], [252, 315], [240, 313], [226, 321], [232, 333], [221, 342], [212, 342], [209, 348], [237, 351], [250, 342], [265, 342], [283, 329], [297, 331], [306, 322], [323, 327], [342, 317], [372, 314], [384, 308], [400, 314], [425, 312]]
  }, {
    "id": "t-peak-pass",
    "name": "Peak Pass",
    "realm": "",
    "points": [[557, 572], [554, 569], [549, 568], [546, 564], [539, 563], [537, 560], [528, 566], [516, 568], [503, 584], [498, 585], [492, 591], [486, 592], [480, 599], [475, 602], [476, 606], [480, 610], [481, 615], [486, 617], [493, 624], [498, 625], [502, 629], [509, 632], [513, 630], [524, 619], [527, 614], [532, 612], [536, 608], [537, 604], [541, 601], [545, 595], [548, 595], [550, 591], [557, 586], [557, 582], [555, 579]]
  }, {
    "id": "t-praag",
    "name": "Praag",
    "realm": "",
    "points": [[443, 504], [446, 518], [451, 524], [455, 525], [460, 530], [465, 530], [473, 535], [477, 541], [484, 544], [491, 544], [494, 546], [502, 545], [509, 553], [509, 559], [515, 567], [528, 565], [536, 560], [543, 551], [543, 548], [549, 542], [549, 538], [546, 534], [549, 526], [545, 521], [545, 517], [540, 513], [532, 495], [525, 490], [524, 485], [518, 481], [509, 481], [499, 477], [487, 492], [470, 500], [457, 500], [452, 503]]
  }, {
    "id": "t-the-badlands",
    "name": "The Badlands",
    "realm": "",
    "points": [[478, 763], [464, 770], [453, 770], [440, 780], [432, 798], [422, 806], [422, 815], [415, 820], [415, 825], [403, 836], [394, 852], [381, 856], [365, 880], [370, 892], [381, 902], [429, 918], [449, 963], [461, 972], [483, 980], [501, 965], [508, 949], [486, 934], [480, 898], [493, 884], [491, 867], [495, 862], [495, 850], [513, 833], [514, 820], [521, 808], [517, 803], [517, 792], [490, 772], [484, 763]]
  }, {
    "id": "t-the-blasted-wastes",
    "name": "The Blasted Wastes",
    "realm": "",
    "points": [[126, 16], [116, 16], [106, 28], [101, 26], [94, 29], [86, 52], [72, 61], [70, 68], [72, 75], [67, 81], [66, 90], [70, 97], [68, 102], [70, 111], [75, 116], [102, 109], [103, 103], [108, 103], [109, 98], [116, 99], [120, 95], [125, 83], [121, 74], [130, 69], [132, 64], [130, 58], [135, 51], [133, 37], [124, 35], [128, 22]]
  }, {
    "id": "t-the-border-princes",
    "name": "The Border Princes",
    "realm": "",
    "points": [[492, 745], [482, 732], [482, 727], [477, 725], [473, 718], [461, 718], [449, 728], [438, 730], [431, 734], [427, 739], [417, 746], [416, 752], [413, 755], [407, 757], [404, 760], [394, 762], [392, 764], [394, 775], [398, 779], [399, 783], [402, 783], [407, 788], [411, 783], [418, 783], [418, 780], [425, 774], [449, 772], [451, 770], [460, 771], [466, 768], [469, 764], [484, 762], [486, 755], [492, 750]]
  }, {
    "id": "t-the-frozen-shore",
    "name": "The Frozen Shore",
    "realm": "",
    "points": [[540, 126], [522, 128], [520, 136], [512, 139], [512, 146], [506, 148], [505, 158], [509, 165], [509, 175], [504, 179], [504, 184], [498, 186], [489, 201], [476, 207], [478, 215], [476, 233], [481, 239], [492, 242], [496, 249], [513, 250], [517, 253], [528, 250], [553, 251], [553, 246], [558, 242], [551, 235], [551, 229], [547, 226], [547, 218], [557, 206], [556, 200], [549, 197], [549, 188], [559, 180], [562, 174], [562, 161], [565, 158], [560, 149], [543, 144]]
  }, {
    "id": "t-the-goromadny",
    "name": "The Goromadny",
    "realm": "",
    "points": [[533, 392], [538, 403], [538, 410], [543, 418], [549, 419], [558, 416], [565, 419], [577, 419], [583, 426], [588, 427], [592, 434], [605, 440], [620, 429], [627, 430], [632, 426], [639, 426], [643, 420], [651, 416], [652, 410], [661, 403], [652, 399], [644, 400], [638, 394], [630, 390], [625, 392], [619, 391], [609, 396], [598, 388], [593, 388], [588, 383], [583, 384], [576, 379], [568, 378], [561, 380], [557, 384], [552, 383], [545, 389], [538, 387]]
  }, {
    "id": "t-the-norscan-wastes",
    "name": "The Norscan Wastes",
    "realm": "",
    "points": [[560, 379], [537, 362], [525, 322], [489, 294], [457, 319], [384, 309], [323, 328], [306, 323], [237, 352], [162, 349], [118, 374], [128, 388], [100, 396], [125, 405], [95, 407], [94, 420], [79, 426], [104, 439], [82, 444], [91, 450], [89, 464], [127, 452], [136, 470], [150, 466], [161, 477], [175, 469], [184, 477], [228, 467], [234, 451], [249, 457], [273, 451], [301, 408], [322, 396], [369, 410], [427, 394], [468, 406]]
  }, {
    "id": "t-the-plain-of-illusion",
    "name": "The Plain of Illusion",
    "realm": "",
    "points": [[508, 165], [503, 156], [498, 160], [492, 154], [492, 145], [477, 145], [476, 153], [443, 176], [431, 178], [419, 174], [409, 179], [398, 175], [394, 181], [395, 191], [402, 203], [401, 209], [423, 223], [434, 225], [441, 216], [449, 215], [452, 221], [436, 232], [459, 243], [468, 239], [467, 235], [479, 220], [475, 207], [492, 197], [494, 185], [503, 184]]
  }, {
    "id": "t-the-plains-of-ash",
    "name": "The Plains of Ash",
    "realm": "",
    "points": [[44, 172], [77, 208], [93, 200], [90, 191], [100, 185], [112, 191], [113, 199], [127, 205], [137, 201], [142, 208], [152, 203], [155, 193], [162, 198], [168, 195], [179, 202], [178, 208], [186, 208], [185, 214], [193, 214], [191, 220], [199, 219], [207, 227], [234, 211], [217, 190], [207, 192], [168, 172], [153, 171], [150, 156], [129, 147], [117, 124], [108, 134], [101, 126], [68, 144], [60, 154], [61, 164]]
  }, {
    "id": "t-the-plains-of-bone",
    "name": "The Plains of Bone",
    "realm": "",
    "points": [[299, 143], [290, 138], [276, 152], [264, 152], [292, 125], [288, 90], [267, 103], [266, 94], [258, 93], [247, 102], [241, 126], [231, 119], [249, 93], [255, 70], [249, 63], [238, 75], [226, 73], [225, 93], [203, 85], [188, 118], [186, 103], [174, 100], [175, 86], [161, 110], [148, 112], [131, 134], [172, 170], [212, 184], [237, 182], [245, 174], [257, 179]]
  }, {
    "id": "t-the-withered-wastes",
    "name": "The Withered Wastes",
    "realm": "",
    "points": [[510, 85], [505, 83], [499, 86], [473, 113], [464, 115], [459, 112], [451, 115], [447, 123], [441, 119], [429, 132], [424, 129], [419, 136], [421, 142], [437, 149], [422, 158], [421, 164], [411, 162], [412, 173], [436, 177], [454, 170], [464, 159], [463, 155], [468, 148], [476, 143], [474, 135], [482, 128], [477, 123], [501, 103], [510, 91]]
  }, {
    "id": "t-tilea",
    "name": "Tilea",
    "realm": "",
    "points": [[390, 760], [371, 753], [352, 758], [306, 743], [283, 763], [255, 778], [257, 785], [248, 788], [246, 794], [251, 799], [251, 816], [261, 821], [261, 834], [251, 840], [249, 857], [235, 872], [237, 897], [243, 902], [252, 901], [257, 913], [265, 911], [272, 916], [292, 912], [297, 902], [292, 889], [295, 876], [314, 866], [314, 858], [341, 838], [356, 814], [362, 819], [358, 828], [346, 834], [326, 866], [328, 871], [342, 865], [360, 836], [371, 828], [375, 810], [398, 784]]
  }, {
    "id": "t-troll-country",
    "name": "Troll Country",
    "realm": "",
    "points": [[542, 419], [530, 391], [522, 391], [510, 397], [486, 398], [468, 407], [456, 407], [445, 400], [436, 400], [427, 395], [409, 402], [398, 402], [392, 408], [382, 411], [361, 408], [355, 416], [366, 430], [380, 430], [381, 439], [393, 444], [392, 449], [401, 454], [408, 472], [415, 475], [413, 479], [429, 496], [442, 503], [470, 499], [487, 491], [499, 476], [497, 467], [502, 455], [532, 435], [540, 427]]
  }, {
    "id": "t-westerland",
    "name": "Westerland",
    "realm": "",
    "points": [[349, 482], [343, 483], [329, 479], [321, 487], [314, 487], [307, 480], [298, 483], [289, 481], [271, 489], [269, 496], [257, 504], [256, 509], [260, 514], [253, 518], [250, 523], [252, 536], [257, 536], [263, 544], [262, 552], [267, 558], [266, 564], [272, 571], [274, 582], [285, 591], [296, 591], [301, 596], [309, 598], [317, 584], [326, 575], [324, 565], [329, 553], [352, 539], [352, 533], [360, 524], [358, 520], [360, 510], [356, 503], [357, 487], [354, 488]]
  }, {
    "id": "t-world-s-edge-mountains-north",
    "name": "World's Edge Mountains (North)",
    "realm": "",
    "points": [[556, 417], [543, 419], [541, 427], [532, 436], [503, 455], [498, 471], [502, 477], [522, 482], [526, 490], [533, 495], [550, 526], [547, 532], [550, 542], [538, 560], [558, 571], [596, 558], [606, 545], [606, 532], [613, 526], [613, 522], [628, 510], [629, 499], [645, 485], [637, 470], [615, 457], [604, 440], [592, 435], [590, 430], [577, 420]]
  }],
  routes: [{
    "id": "r-000",
    "a": "t-the-blasted-wastes",
    "b": "t-the-plains-of-ash",
    "kind": "land"
  }, {
    "id": "r-004",
    "a": "t-norsca-north",
    "b": "t-the-frozen-shore",
    "kind": "sea"
  }, {
    "id": "r-005",
    "a": "t-norsca-north",
    "b": "t-the-norscan-wastes",
    "kind": "land"
  }, {
    "id": "r-006",
    "a": "t-norsca-north",
    "b": "t-the-plains-of-ash",
    "kind": "sea"
  }, {
    "id": "r-007",
    "a": "t-the-frozen-shore",
    "b": "t-troll-country",
    "kind": "mountain"
  }, {
    "id": "r-008",
    "a": "t-the-frozen-shore",
    "b": "t-the-plain-of-illusion",
    "kind": "land"
  }, {
    "id": "r-011",
    "a": "t-the-norscan-wastes",
    "b": "t-the-goromadny",
    "kind": "land"
  }, {
    "id": "r-012",
    "a": "t-the-norscan-wastes",
    "b": "t-westerland",
    "kind": "sea"
  }, {
    "id": "r-013",
    "a": "t-the-norscan-wastes",
    "b": "t-troll-country",
    "kind": "land"
  }, {
    "id": "r-014",
    "a": "t-the-norscan-wastes",
    "b": "t-lyonesse",
    "kind": "sea"
  }, {
    "id": "r-015",
    "a": "t-the-norscan-wastes",
    "b": "t-couronne-gisoreux",
    "kind": "sea"
  }, {
    "id": "r-017",
    "a": "t-the-goromadny",
    "b": "t-troll-country",
    "kind": "land"
  }, {
    "id": "r-018",
    "a": "t-the-goromadny",
    "b": "t-world-s-edge-mountains-north",
    "kind": "mountain"
  }, {
    "id": "r-019",
    "a": "t-westerland",
    "b": "t-couronne-gisoreux",
    "kind": "land"
  }, {
    "id": "r-020",
    "a": "t-westerland",
    "b": "t-middenland-talabecland",
    "kind": "land"
  }, {
    "id": "r-021",
    "a": "t-troll-country",
    "b": "t-praag",
    "kind": "land"
  }, {
    "id": "r-022",
    "a": "t-troll-country",
    "b": "t-world-s-edge-mountains-north",
    "kind": "mountain"
  }, {
    "id": "r-023",
    "a": "t-troll-country",
    "b": "t-middenland-talabecland",
    "kind": "land"
  }, {
    "id": "r-024",
    "a": "t-praag",
    "b": "t-world-s-edge-mountains-north",
    "kind": "mountain"
  }, {
    "id": "r-025",
    "a": "t-praag",
    "b": "t-middenland-talabecland",
    "kind": "land"
  }, {
    "id": "r-026",
    "a": "t-praag",
    "b": "t-peak-pass",
    "kind": "mountain"
  }, {
    "id": "r-027",
    "a": "t-world-s-edge-mountains-north",
    "b": "t-peak-pass",
    "kind": "mountain"
  }, {
    "id": "r-028",
    "a": "t-world-s-edge-mountains-north",
    "b": "t-crooked-moon-territory",
    "kind": "mountain"
  }, {
    "id": "r-029",
    "a": "t-lyonesse",
    "b": "t-couronne-gisoreux",
    "kind": "land"
  }, {
    "id": "r-030",
    "a": "t-lyonesse",
    "b": "t-bilbali-novareno",
    "kind": "sea"
  }, {
    "id": "r-031",
    "a": "t-couronne-gisoreux",
    "b": "t-middenland-talabecland",
    "kind": "land"
  }, {
    "id": "r-032",
    "a": "t-couronne-gisoreux",
    "b": "t-bretonnia-south",
    "kind": "land"
  }, {
    "id": "r-033",
    "a": "t-couronne-gisoreux",
    "b": "t-athel-loren",
    "kind": "land"
  }, {
    "id": "r-034",
    "a": "t-couronne-gisoreux",
    "b": "t-averland-stirland",
    "kind": "land"
  }, {
    "id": "r-035",
    "a": "t-middenland-talabecland",
    "b": "t-peak-pass",
    "kind": "mountain"
  }, {
    "id": "r-036",
    "a": "t-middenland-talabecland",
    "b": "t-averland-stirland",
    "kind": "land"
  }, {
    "id": "r-037",
    "a": "t-peak-pass",
    "b": "t-crooked-moon-territory",
    "kind": "mountain"
  }, {
    "id": "r-038",
    "a": "t-peak-pass",
    "b": "t-averland-stirland",
    "kind": "mountain"
  }, {
    "id": "r-039",
    "a": "t-crooked-moon-territory",
    "b": "t-averland-stirland",
    "kind": "mountain"
  }, {
    "id": "r-040",
    "a": "t-crooked-moon-territory",
    "b": "t-black-fire-pass",
    "kind": "mountain"
  }, {
    "id": "r-041",
    "a": "t-crooked-moon-territory",
    "b": "t-mad-dog-pass",
    "kind": "mountain"
  }, {
    "id": "r-042",
    "a": "t-bilbali-novareno",
    "b": "t-bretonnia-south",
    "kind": "land"
  }, {
    "id": "r-043",
    "a": "t-bilbali-novareno",
    "b": "t-estalia",
    "kind": "sea"
  }, {
    "id": "r-044",
    "a": "t-the-plains-of-ash",
    "b": "t-the-plains-of-bone",
    "kind": "land"
  }, {
    "id": "r-045",
    "a": "t-bretonnia-south",
    "b": "t-athel-loren",
    "kind": "land"
  }, {
    "id": "r-046",
    "a": "t-bretonnia-south",
    "b": "t-estalia",
    "kind": "land"
  }, {
    "id": "r-047",
    "a": "t-bretonnia-south",
    "b": "t-miragliano",
    "kind": "land"
  }, {
    "id": "r-048",
    "a": "t-bretonnia-south",
    "b": "t-tilea",
    "kind": "land"
  }, {
    "id": "r-049",
    "a": "t-athel-loren",
    "b": "t-averland-stirland",
    "kind": "land"
  }, {
    "id": "r-050",
    "a": "t-athel-loren",
    "b": "t-the-border-princes",
    "kind": "land"
  }, {
    "id": "r-051",
    "a": "t-athel-loren",
    "b": "t-black-fire-pass",
    "kind": "mountain"
  }, {
    "id": "r-052",
    "a": "t-athel-loren",
    "b": "t-miragliano",
    "kind": "land"
  }, {
    "id": "r-053",
    "a": "t-athel-loren",
    "b": "t-tilea",
    "kind": "land"
  }, {
    "id": "r-054",
    "a": "t-averland-stirland",
    "b": "t-black-fire-pass",
    "kind": "mountain"
  }, {
    "id": "r-055",
    "a": "t-the-border-princes",
    "b": "t-black-fire-pass",
    "kind": "mountain"
  }, {
    "id": "r-056",
    "a": "t-the-border-princes",
    "b": "t-mad-dog-pass",
    "kind": "mountain"
  }, {
    "id": "r-057",
    "a": "t-the-border-princes",
    "b": "t-tilea",
    "kind": "land"
  }, {
    "id": "r-058",
    "a": "t-the-border-princes",
    "b": "t-dragonback-mountains",
    "kind": "mountain"
  }, {
    "id": "r-059",
    "a": "t-the-border-princes",
    "b": "t-the-badlands",
    "kind": "land"
  }, {
    "id": "r-060",
    "a": "t-black-fire-pass",
    "b": "t-mad-dog-pass",
    "kind": "mountain"
  }, {
    "id": "r-061",
    "a": "t-mad-dog-pass",
    "b": "t-the-badlands",
    "kind": "mountain"
  }, {
    "id": "r-062",
    "a": "t-estalia",
    "b": "t-miragliano",
    "kind": "land"
  }, {
    "id": "r-063",
    "a": "t-estalia",
    "b": "t-tilea",
    "kind": "sea"
  }, {
    "id": "r-064",
    "a": "t-the-plains-of-bone",
    "b": "t-the-plain-of-illusion",
    "kind": "land"
  }, {
    "id": "r-065",
    "a": "t-the-plains-of-bone",
    "b": "t-the-withered-wastes",
    "kind": "land"
  }, {
    "id": "r-066",
    "a": "t-miragliano",
    "b": "t-tilea",
    "kind": "land"
  }, {
    "id": "r-067",
    "a": "t-tilea",
    "b": "t-dragonback-mountains",
    "kind": "mountain"
  }, {
    "id": "r-068",
    "a": "t-tilea",
    "b": "t-the-badlands",
    "kind": "sea"
  }, {
    "id": "r-069",
    "a": "t-dragonback-mountains",
    "b": "t-the-badlands",
    "kind": "mountain"
  }, {
    "id": "r-070",
    "a": "t-the-plain-of-illusion",
    "b": "t-the-withered-wastes",
    "kind": "land"
  }, {
    "id": "r-071",
    "a": "t-the-blasted-wastes",
    "b": "t-the-plains-of-bone",
    "kind": "land"
  }],
  ownership: {},
  armies: {},
  effects: {},
  turn: {
    running: false,
    index: 0,
    orders: {},
    reveal: null,
    battles: []
  },
  log: [],
  updatedAt: 0
};
const emptyCampaign = () => SAVED_CAMPAIGN ? {
  ...JSON.parse(JSON.stringify(SAVED_CAMPAIGN)),
  updatedAt: 0
} : {
  title: "The Old World Campaign",
  round: 1,
  muster: DEFAULT_MUSTER,
  generals: FIXED_GENERALS,
  territories: BUILTIN,
  routes: [],
  ownership: {},
  armies: {},
  effects: {},
  turn: {
    running: false,
    index: 0,
    orders: {},
    reveal: null,
    battles: []
  },
  log: [],
  updatedAt: 0
};

/* Three faces, and only three.

   display  — IM Fell English, for anything that behaves like a title.
   caps     — IM Fell English SC, which draws lower case as small caps
              by itself, so text set in it is written normally and
              never put through text-transform.
   serif    — EB Garamond, the body. Set everywhere by the page's own
              stylesheet, so it rarely has to be named.

   Georgia stands behind all three if the web fonts do not arrive. */
const display = {
  fontFamily: "'IM Fell English', Georgia, serif"
};
const caps = {
  fontFamily: "'IM Fell English SC', Georgia, serif",
  letterSpacing: "0.04em"
};
const serif = {
  fontFamily: "'IM Fell English', Georgia, 'Iowan Old Style', serif"
};
const sans = {
  fontFamily: "'EB Garamond', Georgia, serif"
};
const ghost = {
  backgroundColor: "transparent",
  color: INK.muted,
  border: `1px solid ${INK.rule}`,
  cursor: "pointer"
};
function OldWorldCampaignMap() {
  const [campaign, setCampaign] = useState(emptyCampaign);
  const [claiming, setClaiming] = useState(null); // territory id awaiting a holder
  const [hover, setHover] = useState(null);
  const [status, setStatus] = useState("loading");
  const [confirmClear, setConfirmClear] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [backdrop, setBackdrop] = useState(DEFAULT_BACKDROP);
  const [showBackdropPanel, setShowBackdropPanel] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [imgNote, setImgNote] = useState("");

  // --- border editor ---
  const [editing, setEditing] = useState(false);
  const [drawing, setDrawing] = useState(null); // array of points while tracing
  const [pending, setPending] = useState(null); // finished shape awaiting a name
  const [pendingName, setPendingName] = useState("");
  const [selected, setSelected] = useState(null); // territory id
  const [dragIdx, setDragIdx] = useState(null);
  const [dragPts, setDragPts] = useState(null); // live points while dragging
  const [splitting, setSplitting] = useState(null); // points of the cut line
  const [splitNote, setSplitNote] = useState("");
  const [wipeAll, setWipeAll] = useState(false);

  /* --- zoom and pan ---------------------------------------------------
     zoom is how many times in we are; pan is the top-left corner of what
     is on screen, in map units. Everything else on the map is drawn in
     map units, so the whole picture follows the viewBox for free — but
     clicks arrive in screen pixels, so toVB below has to undo this. */
  const MAX_ZOOM = 6;
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState([0, 0]);
  const panDrag = useRef(null); // a pan in progress
  const movedRef = useRef(false); // a drag must not land as a click
  const viewW = VB_W / zoom;
  const viewH = VB_H / zoom;

  /* Keep the map filling the frame: never scroll past its edges. */
  const clampPan = (p, z = zoom) => {
    const w = VB_W / z,
      h = VB_H / z;
    return [Math.min(Math.max(p[0], 0), Math.max(0, VB_W - w)), Math.min(Math.max(p[1], 0), Math.max(0, VB_H - h))];
  };

  /* Zoom about a fixed point, so whatever you aimed at stays put. */
  const zoomAbout = (nextZoom, focus) => {
    const z = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
    setZoom(z);
    setPan(prev => {
      if (z === 1) return [0, 0];
      const f = focus || [prev[0] + VB_W / zoom / 2, prev[1] + VB_H / zoom / 2];
      return clampPan([f[0] - (f[0] - prev[0]) * (zoom / z), f[1] - (f[1] - prev[1]) * (zoom / z)], z);
    });
  };
  const zoomBy = factor => zoomAbout(zoom * factor, null);
  const resetView = () => {
    setZoom(1);
    setPan([0, 0]);
  };

  // --- routes ---
  const [routing, setRouting] = useState(false);
  const [routeKind, setRouteKind] = useState("land");
  const [routePick, setRoutePick] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  /* Every route drawn at once turns the map into a cat's cradle. They
     are hidden until an army is picked up, and then only that army's
     roads are drawn. The admin toggle still forces them all on, which
     is what you want while editing them. */
  const [showRoutes, setShowRoutes] = useState(false);
  const [hoverRoute, setHoverRoute] = useState(null);
  const [endStyle, setEndStyle] = useState("border"); // "border" | "centre"
  const [bowDrag, setBowDrag] = useState(null); // { id, offset }
  const [heraldry, setHeraldry] = useState({}); // generalId -> data URL
  const [showArmies, setShowArmies] = useState(true);
  const [catalogueNote, setCatalogueNote] = useState(null);
  const [builderFor, setBuilderFor] = useState(null);
  const [editUnit, setEditUnit] = useState(null);
  const [heraldryNote, setHeraldryNote] = useState("");
  const [armySel, setArmySel] = useState(null); // general id whose army is selected
  const [march, setMarch] = useState(null); // { generalId, to, kind, peril }
  const [marchNote, setMarchNote] = useState("");
  const [handoff, setHandoff] = useState(false);

  /* --- the reveal, played out ------------------------------------------
     When the orders are revealed, the armies march, the dice fall and the
     battles join, rather than the new positions simply appearing. Because
     it is driven by the reveal arriving in shared state, it plays on every
     player's screen at the same moment, not just the host's. */
  const [cine, setCine] = useState(null); // { phase, t, moves, battles }
  const cineRaf = useRef(null);
  const cineSeen = useRef(null);
  const [matchups, setMatchups] = useState(null); // the window left standing after the reveal
  /* A newer build just reloads the page. Everyone has to be on the
     same one for a shared map to mean anything, and asking is only
     asking people to do what the page can do for itself. The guard
     against reloading in a circle lives in net.js. */
  useEffect(() => {
    tidyReloadMarker();
    return watchForNewBuild(BUILD, build => reloadForBuild(build));
  }, []);

  /* Fetch the detailed artwork behind the small one and swap it in once
     it has decoded, so nothing ever shows a half-drawn map. Left alone
     if this campaign uses artwork of its own. */
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.onload = () => live && setBackdrop(b => b && b.src === DEFAULT_BACKDROP.src ? {
      ...b,
      src: BACKDROP_HI
    } : b);
    img.src = BACKDROP_HI;
    return () => {
      live = false;
    };
  }, []);
  const [muted, setMuted] = useState(sfx.isMuted());
  /* The generals, armies and admin panels live in a drawer now. They
     are reference rather than something you act on every turn — whose
     turn it is and what to do is on the map itself — so the map keeps
     the full width until they are asked for. */
  const [panelOpen, setPanelOpen] = useState(false);
  const [isFull, setIsFull] = useState(false);
  useEffect(() => {
    const sync = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    sync();
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const shared = isShared();
  const [me, setMe] = useState(null); // this device's general
  const [meLoaded, setMeLoaded] = useState(false); // has the identity read come back yet
  const [skipMe, setSkipMe] = useState(false); // "just setting up", this session only

  /* Two ways to look at the map.
      Full width (the default): the map takes the whole column and the
     page scrolls. The playable area is nearly square, so fitting it to
     a widescreen leaves it stranded in the middle at about half the
     width available — this trades a scroll for a map twice the size.
      Fit the whole map: everything on one screen with no scrolling, for
     seeing the whole campaign at once. */
  const [fitMap, setFitMap] = useState(() => {
    try {
      return localStorage.getItem("oldworld-fitmap") === "1";
    } catch {
      return false;
    }
  });
  const flow = !fitMap; // laid out in flow, page scrolls
  useEffect(() => {
    try {
      localStorage.setItem("oldworld-fitmap", fitMap ? "1" : "0");
    } catch {}
    /* index.html pins html, body and #root to exactly the window
       height and stops them scrolling, which is right for fitting the
       whole map and fatal for full width: nothing can grow past the
       window, so the bottom of the map is simply cut off. Let them
       grow, and scroll, while in full width. */
    const els = [document.documentElement, document.body, document.getElementById("root")];
    els.forEach(el => {
      if (!el) return;
      el.style.overflowY = flow ? "auto" : "hidden";
      el.style.height = flow ? "auto" : "100%";
      el.style.minHeight = flow ? "100%" : "";
    });
    return () => els.forEach(el => {
      if (!el) return;
      el.style.overflowY = "";
      el.style.height = "";
      el.style.minHeight = "";
    });
  }, [fitMap, flow]);
  const [loadedSaved, setLoadedSaved] = useState(null); // null until the first read returns
  const [showAdmin, setShowAdmin] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [backupText, setBackupText] = useState("");
  const [backupArt, setBackupArt] = useState(false);
  const [backupNote, setBackupNote] = useState("");
  const backupRef = useRef(null);
  const [showCampaign, setShowCampaign] = useState(true);
  const [battleAt, setBattleAt] = useState(null); // region id being resolved
  const [tilt, setTilt] = useState(null); // the tourney being ridden, if any
  const [challengeLog, setChallengeLog] = useState(null); // how the last scrap went
  const [challengeAt, setChallengeAt] = useState(null); // whose challenge is open, if any
  const [godsAt, setGodsAt] = useState(null); // whose champion is answering the gods
  const [briefAt, setBriefAt] = useState(null); // which battle is open at the table
  const [briefTab, setBriefTab] = useState("scenario");
  const phone = usePhone(); // a finger, not a pointer
  const [armyCardsFor, setArmyCardsFor] = useState(null); // whose cards are on screen
  const [browsing, setBrowsing] = useState(false); // the army list, not the roster
  const [previewing, setPreviewing] = useState(false); // the muster as cards, read only
  const [vpDraft, setVpDraft] = useState({}); // generalId -> what is typed in the box
  const [godsLog, setGodsLog] = useState(null); // what the gods just said
  const [victors, setVictors] = useState([]);
  const [retreatPick, setRetreatPick] = useState({}); // generalId -> chosen region
  const [takeRegion, setTakeRegion] = useState(true);
  const [confirmSuggest, setConfirmSuggest] = useState(false);
  /* The result of the game that was actually played on the table.
     Settling a battle happens in two steps: who held the field, then
     what it cost. tally is keyed by general id. */
  const [tallyStep, setTallyStep] = useState(false);
  const [tally, setTally] = useState({});
  const [battleNote, setBattleNote] = useState("");
  const [boardOpen, setBoardOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const svgRef = useRef(null);
  const stateRef = useRef(campaign);
  const busy = useRef(false);
  stateRef.current = campaign;
  const territories = campaign.territories || BUILTIN;
  const routes = campaign.routes || [];
  const cent = useMemo(() => Object.fromEntries(territories.map(t => [t.id, centroid(t.points)])), [territories]);
  const obstacles = useMemo(() => territories.map(t => ({
    id: t.id,
    points: t.points,
    bbox: bboxOf(t.points)
  })), [territories]);
  const routeGeom = useMemo(() => {
    const out = {};
    const poly = Object.fromEntries(territories.map(t => [t.id, t.points]));
    for (const r of routes) {
      const A = cent[r.a];
      const B = cent[r.b];
      if (!A || !B) continue;
      out[r.id] = routeCurve(A, B, obstacles.filter(o => o.id !== r.a && o.id !== r.b), poly[r.a], poly[r.b], endStyle, r.bow ?? null);
    }
    return out;
  }, [routes, obstacles, cent, territories, endStyle]);
  const routeCount = id => routes.filter(r => r.a === id || r.b === id).length;
  const selectedT = territories.find(t => t.id === selected) || null;

  /* ---- shared state ---- */
  const pull = useCallback(async () => {
    if (busy.current) return;
    try {
      const res = await window.storage.get(STORAGE_KEY, true);
      const remote = res ? JSON.parse(res.value) : null;
      if (remote && remote.updatedAt > stateRef.current.updatedAt) setCampaign(remote);
      if (remote) setLoadedSaved(true);else setLoadedSaved(v => v === null ? false : v);
      setStatus("synced");
    } catch {
      // nothing saved under this key yet
      setLoadedSaved(v => v === null ? false : v);
      setStatus(s => s === "loading" ? "synced" : s);
    }
    try {
      const img = await window.storage.get(IMG_KEY, true);
      if (img) setBackdrop(JSON.parse(img.value));
    } catch {
      // no backdrop yet
    }
    try {
      const h = await window.storage.get(HERALDRY_KEY, true);
      if (h) setHeraldry(JSON.parse(h.value));
    } catch {
      // no heraldry yet
    }
    try {
      const m = await window.storage.get(ME_KEY, false);
      if (m) setMe(m.value);
    } catch {
      // this device hasn't picked a general
    } finally {
      setMeLoaded(true);
    }
  }, []);
  const live = (campaign.turn || {}).running;
  useEffect(() => {
    pull();
    /* When the campaign is shared, the database tells us the instant
       anyone changes anything — a reveal lands on every screen at once.
       The interval is only a safety net for a dropped connection, and
       the sole means of keeping up when playing on one machine. */
    const stop = window.storage.subscribe ? window.storage.subscribe(STORAGE_KEY, raw => {
      try {
        const remote = JSON.parse(raw);
        if (remote && remote.updatedAt > stateRef.current.updatedAt) {
          setCampaign(remote);
          setStatus("synced");
        }
      } catch {
        // a half-written value; the next push will be whole
      }
    }) : null;
    const t = setInterval(pull, stop ? 30000 : live ? POLL_MS_LIVE : POLL_MS);
    return () => {
      clearInterval(t);
      if (stop) stop();
    };
  }, [pull, live]);
  const commit = useCallback(async (mutate, entry) => {
    const prev = stateRef.current;
    const changed = mutate(prev);
    /* An entry marked `wipe` starts the log again from itself: a reset
       keeps no record of what it cleared, so there is nothing left to
       undo it with and nothing claiming otherwise. */
    const log = entry ? [{
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      at: Date.now(),
      undone: false,
      ...entry
    }, ...(entry.wipe ? [] : prev.log)].slice(0, LOG_CAP) : prev.log;
    const next = {
      ...changed,
      log,
      updatedAt: Date.now()
    };
    /* setCampaign only lands on the next render, so a second commit in
       the same handler would build on the state before the first and
       quietly undo it. Move the ref forward now. */
    stateRef.current = next;
    setCampaign(next);
    busy.current = true;
    setStatus("saving");
    try {
      await window.storage.set(STORAGE_KEY, JSON.stringify(next), true);
      setStatus("synced");
    } catch (err) {
      if (err && err.overtaken) {
        /* Someone saved a heartbeat before us. Theirs stands; take it
           on rather than quietly keeping a version nobody else has. */
        try {
          const theirs = JSON.parse(err.current);
          stateRef.current = theirs;
          setCampaign(theirs);
          setStatus("synced");
        } catch {
          setStatus("offline");
        }
      } else {
        setStatus("offline");
      }
    } finally {
      busy.current = false;
    }
  }, []);
  const nameOf = id => {
    if (!id) return "no one";
    const g = campaign.generals.find(p => p.id === id);
    return g ? g.name : "a departed general";
  };
  const territoryName = id => territories.find(t => t.id === id)?.name || id;

  /* --- running the reveal ---------------------------------------------
     The armies ride their roads, the battles are called, and then the
     matchups stay on screen until someone closes them. What each army
     met on the road is in that window, read at leisure, rather than
     flashing past one at a time.
      Slow on purpose: this is read across a room, not by whoever happens
     to be holding the mouse. */
  const CINE = {
    march: 3200,
    battle: 2200
  };
  useEffect(() => {
    const reveal = (campaign.turn || {}).reveal;
    if (!reveal) {
      cineSeen.current = null;
      setCine(null);
      setMatchups(null);
      return;
    }

    /* Each reveal plays once per screen, however often state arrives. */
    const key = JSON.stringify(reveal.moves?.map(m => [m.generalId, m.to, m.roll?.n]) || []);
    if (cineSeen.current === key) return;
    cineSeen.current = key;
    const moved = (reveal.moves || []).filter(m => !m.held && m.from && m.to);
    const battles = (campaign.turn || {}).battles || [];
    const marchMs = moved.length ? CINE.march : 0;
    const battleMs = battles.length ? CINE.battle : 0;
    const total = marchMs + battleMs;

    /* Nothing to watch — go straight to the window. */
    if (!total) {
      setMatchups({
        battles,
        moves: reveal.moves || []
      });
      return;
    }
    if (moved.length) sfx.march();
    const t0 = performance.now();
    let clashed = false;
    const step = now => {
      const ms = now - t0;
      if (ms >= total) {
        setCine(null);
        cineRaf.current = null;
        setMatchups({
          battles,
          moves: reveal.moves || []
        });
        return;
      }
      let phase, t;
      if (ms < marchMs) {
        phase = "march";
        t = ms / marchMs;
      } else {
        phase = "battle";
        t = battleMs ? (ms - marchMs) / battleMs : 1;
        if (!clashed) {
          clashed = true;
          sfx.clash();
        }
      }
      setCine({
        phase,
        t,
        moved,
        battles
      });
      cineRaf.current = requestAnimationFrame(step);
    };
    cineRaf.current = requestAnimationFrame(step);
    return () => {
      if (cineRaf.current) cancelAnimationFrame(cineRaf.current);
      cineRaf.current = null;
    };
  }, [campaign.turn]);

  /* Two armies stopped on the same road stand nose to nose in the
     middle of it, and stay there until the fight is settled. Where they
     are is the clearest statement of what happened: neither is in a
     region, both are stuck on the road. */
  const roadClash = gid => {
    const b = (turn.battles || []).find(x => !x.region && (x.generals || []).includes(gid));
    if (!b || !b.between) return null;
    const A = cent[b.between[0]],
      B = cent[b.between[1]];
    if (!A || !B) return null;
    const mid = routeGeom[b.road]?.apex || [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const dx = B[0] - A[0],
      dy = B[1] - A[1];
    const len = Math.hypot(dx, dy) || 1;
    const GAP = SHIELD_W * 0.63; // half a shield apart, so they touch rather than overlap
    const side = b.home?.[gid] === b.between[0] ? -1 : 1;
    return [mid[0] + dx / len * GAP * side, mid[1] + dy / len * GAP * side];
  };

  /* Where an army is right now: part-way along its road while marching,
     locked in the middle of one if it was stopped there, otherwise
     wherever it stands. */
  const armyAt = gid => {
    const clash = roadClash(gid);
    if (cine && cine.phase === "march") {
      const m = (cine.moved || []).find(x => x.generalId === gid);
      const A = m && cent[m.from];
      const target = clash || m && cent[m.to];
      if (A && target) {
        const e = cine.t < 0.5 ? 2 * cine.t * cine.t : 1 - Math.pow(-2 * cine.t + 2, 2) / 2; // ease
        const dx = target[0] - A[0],
          dy = target[1] - A[1];
        const len = Math.hypot(dx, dy) || 1;
        /* A shallow arc, so the march reads as travel rather than a slide. */
        const lift = -Math.sin(e * Math.PI) * Math.min(60, len * 0.12);
        /* They meet head-on, so the last of the run is a collision:
           drive in, then rock back off each other and settle. */
        const bash = clash && e > 0.78 ? Math.sin((e - 0.78) / 0.22 * Math.PI) * 13 : 0;
        return [A[0] + dx * e - dx / len * bash, A[1] + dy * e - dy / len * bash + lift];
      }
    }
    return clash || cent[armies[gid]] || null;
  };

  /* ---- campaign actions ---- */
  const claim = (territoryId, after) => {
    setClaiming(null);
    const before = campaign.ownership[territoryId] || null;
    if (before === after) return;
    commit(c => {
      const ownership = {
        ...c.ownership
      };
      if (after) ownership[territoryId] = after;else delete ownership[territoryId];
      return {
        ...c,
        ownership
      };
    }, {
      text: after ? `${nameOf(after)} took ${territoryName(territoryId)}${before ? ` from ${nameOf(before)}` : ""}` : `${territoryName(territoryId)} released${before ? ` by ${nameOf(before)}` : ""}`,
      revert: {
        kind: "ownership",
        patch: {
          [territoryId]: before
        }
      }
    });
  };

  /* Standing on ground nobody holds is a claim waiting to be made, so
     the hold order doubles as one: the army stays where it is and the
     region changes hands. Nothing is given away by showing it before
     the reveal — the army was already standing there in plain sight. */
  /* An army standing in a region takes it — whether it was empty or
     somebody else's. Holding ground you have marched onto is how it
     changes hands; there is nothing else to do to it. The one case
     that waits is an enemy army still standing there, because that is
     a battle, not a claim. */
  const claimState = generalId => {
    const at = armies[generalId];
    if (!at) return {
      at: null,
      takeable: false,
      from: null,
      contested: false
    };
    const owner = campaign.ownership[at] || null;
    const contested = Object.entries(armies).some(([o, tid]) => o !== generalId && tid === at);
    return {
      at,
      owner,
      from: owner && owner !== generalId ? campaign.generals.find(x => x.id === owner) || null : null,
      contested,
      takeable: owner !== generalId && !contested
    };
  };

  /* A tourney is held in your own country, while the army stands
     still, and never two rounds running — the dukedoms hold them
     several times a year, not every week, and a general who could
     tourney every round would never have to fear the Rot at all. */
  const tourneyState = generalId => {
    const g = campaign.generals.find(x => x.id === generalId);
    const at = armies[generalId];
    if (!isBretonnian(g) || !at) return {
      can: false
    };
    const mine = campaign.ownership[at] === generalId;
    const last = (campaign.lastTourney || {})[generalId];
    const backToBack = last === campaign.round - 1;
    const enemy = Object.entries(armies).some(([o, tid]) => o !== generalId && tid === at);
    return {
      can: mine && !backToBack && !enemy,
      why: !mine ? "A tourney is held in your own country." : enemy ? "There is an enemy army here. See them off first." : backToBack ? "You held one last round. The knights will ride again, but not yet." : null
    };
  };
  const holdAndClaim = (generalId, tourney = false) => {
    const {
      at,
      takeable,
      from
    } = claimState(generalId);
    const g = campaign.generals.find(x => x.id === generalId);
    const beforeOwner = at ? campaign.ownership[at] || null : null;

    /* Mid-round, a claim is an order like any other: it is recorded,
       not carried out, and the map does not change colour until the
       reveal. A colour changing the moment someone pressed a button
       would announce a move nobody else has made yet. Outside a round
       there is no reveal to wait for, so it takes effect at once. */
    const next = {
      ...orders,
      [generalId]: {
        to: null,
        tourney: tourney || undefined
      }
    };
    const idx = campaign.generals.findIndex(x => !next[x.id]);
    if (turn.running) {
      sfx.seal();
      sfx.primeBattleSound();
    }
    commit(c => {
      const out = {
        ...c
      };
      if (turn.running) {
        const t = c.turn || turn;
        const claims = {
          ...(t.claims || {})
        };
        if (takeable) claims[generalId] = {
          region: at,
          from: beforeOwner
        };else delete claims[generalId];
        out.turn = {
          ...t,
          orders: next,
          index: idx,
          claims
        };
      } else if (takeable) {
        out.ownership = {
          ...c.ownership,
          [at]: generalId
        };
      }
      return out;
    }, {
      text: turn.running ? `${g?.name || "A general"} has given their orders` : tourney ? `${g?.name || "A general"} calls a tourney at ${territoryName(at)}` : takeable ? from ? `${g?.name || "A general"} takes ${territoryName(at)} from ${from.name}` : `${g?.name || "A general"} claims ${territoryName(at)}` : `${g?.name || "A general"} holds position${at ? ` in ${territoryName(at)}` : ""}`,
      revert: !turn.running && takeable ? {
        kind: "ownership",
        patch: {
          [at]: beforeOwner
        }
      } : null
    });
    setMarch(null);
    setArmySel(null);
    setMarchNote("");
    if (turn.running && !me) setHandoff(true);
  };

  /* The war escalates when the Grand Duke says it does. One step of
     the ladder at a time, and logged, because every army on the map
     has to be built to it. */
  const changeMuster = delta => {
    const before = musterOf(campaign);
    const i = MUSTER_LADDER.indexOf(before);
    const after = MUSTER_LADDER[Math.max(0, Math.min(MUSTER_LADDER.length - 1, i + delta))];
    if (after === before) return;
    commit(c => ({
      ...c,
      muster: after
    }), {
      text: after > before ? `The muster rises to ${after} points` : `The muster falls back to ${after} points`,
      revert: {
        kind: "muster",
        value: before
      }
    });
  };
  const changeRound = delta => {
    const before = campaign.round;
    const after = Math.max(1, before + delta);
    if (before === after) return;
    commit(c => ({
      ...c,
      round: after
    }), {
      text: `Round set to ${after}`,
      revert: {
        kind: "round",
        value: before
      }
    });
  };

  /* Clearing the board starts the campaign over, so the battle
     records go with it — a leaderboard counting games from a
     campaign that no longer exists is worse than no leaderboard. */
  /* Back to an empty board. Everything the campaign recorded goes -
     who held what, the battles, the knights' honours, the WAAAGH, the
     log itself - and everything the players brought stays: the
     generals, their lists and the catalogue they were built from.
     The log is wiped too, so there is nothing left to undo this with;
     the confirmation says so. */
  const RESET_TO = {
    ownership: {},
    armies: {},
    effects: {},
    capitals: {},
    stats: [],
    released: [],
    favour: {},
    waaagh: {},
    roll: {},
    glory: {},
    retinue: {},
    idle: {},
    lastTourney: {},
    live: {},
    round: 1,
    turn: {
      running: false,
      index: 0,
      orders: {},
      reveal: null,
      battles: []
    }
  };
  const clearAll = () => {
    setConfirmClear(false);
    commit(c => ({
      ...c,
      ...RESET_TO
    }), {
      text: "The campaign was reset — every province released, every record cleared",
      wipe: true,
      revert: null
    });
  };
  const addGeneral = () => {
    const color = nextColor(campaign.generals.map(g => g.color));
    const id = `g-${Date.now().toString(36)}`;
    commit(c => ({
      ...c,
      generals: [...c.generals, {
        id,
        name: "New general",
        faction: "",
        color
      }]
    }), {
      text: "A new general joined the campaign",
      revert: null
    });
    setBrush(id);
  };
  const removeGeneral = g => {
    setRemoving(null);
    if (campaign.generals.length <= 1) return;
    const index = campaign.generals.findIndex(x => x.id === g.id);
    const patch = Object.fromEntries(Object.entries(campaign.ownership).filter(([, o]) => o === g.id).map(([tid]) => [tid, g.id]));
    const held = Object.keys(patch).length;
    commit(c => {
      const ownership = {
        ...c.ownership
      };
      for (const tid of Object.keys(patch)) delete ownership[tid];
      return {
        ...c,
        generals: c.generals.filter(x => x.id !== g.id),
        ownership
      };
    }, {
      text: `${g.name} left the campaign${held ? ` — ${held} ${held === 1 ? "territory" : "territories"} released` : ""}`,
      revert: {
        kind: "general",
        general: g,
        index,
        patch
      }
    });
    if (claiming) setClaiming(null);
  };

  /* ---- routes ---- */
  const addRoute = (a, b) => {
    if (a === b) return;
    if (routes.some(r => r.a === a && r.b === b || r.a === b && r.b === a)) return;
    const before = routes;
    const r = {
      id: `r-${Date.now().toString(36)}`,
      a,
      b,
      kind: routeKind
    };
    commit(c => ({
      ...c,
      routes: [...(c.routes || []), r]
    }), {
      text: `${ROUTE_STYLES[routeKind].label} opened: ${territoryName(a)} to ${territoryName(b)}`,
      revert: {
        kind: "routes",
        before
      }
    });
  };
  const retypeRoute = (id, kind) => {
    const before = routes;
    const r = routes.find(x => x.id === id);
    if (!r || r.kind === kind) return;
    commit(c => ({
      ...c,
      routes: (c.routes || []).map(x => x.id === id ? {
        ...x,
        kind
      } : x)
    }), {
      text: `${territoryName(r.a)} to ${territoryName(r.b)} is now a ${ROUTE_STYLES[kind].label.toLowerCase()}`,
      revert: {
        kind: "routes",
        before
      }
    });
  };
  const removeRoute = id => {
    const before = routes;
    const r = routes.find(x => x.id === id);
    if (!r) return;
    commit(c => ({
      ...c,
      routes: (c.routes || []).filter(x => x.id !== id)
    }), {
      text: `Route closed: ${territoryName(r.a)} to ${territoryName(r.b)}`,
      revert: {
        kind: "routes",
        before
      }
    });
    setSelectedRoute(null);
  };
  const clearRoutes = () => {
    if (!routes.length) return;
    const before = routes;
    commit(c => ({
      ...c,
      routes: []
    }), {
      text: `All ${before.length} routes closed`,
      revert: {
        kind: "routes",
        before
      }
    });
    setSelectedRoute(null);
  };

  /* Link every region to its nearest neighbours, aiming for two each. */
  const suggestRoutes = () => {
    setConfirmSuggest(false);
    const before = routes;
    const deg = Object.fromEntries(territories.map(t => [t.id, routeCount(t.id)]));
    const taken = new Set(routes.map(r => [r.a, r.b].sort().join("|")));
    const pairs = [];
    for (let i = 0; i < territories.length; i++) for (let j = i + 1; j < territories.length; j++) pairs.push({
      a: territories[i].id,
      b: territories[j].id,
      d: polyDist(territories[i].points, territories[j].points)
    });
    pairs.sort((x, y) => x.d - y.d);
    const added = [];
    for (const p of pairs) {
      const key = [p.a, p.b].sort().join("|");
      if (taken.has(key)) continue;
      if (deg[p.a] >= 3 || deg[p.b] >= 3) continue;
      if (deg[p.a] >= 2 && deg[p.b] >= 2) continue;
      taken.add(key);
      deg[p.a] += 1;
      deg[p.b] += 1;
      added.push({
        id: `r-${Date.now().toString(36)}-${added.length}`,
        a: p.a,
        b: p.b,
        kind: "land"
      });
    }
    if (!added.length) return;
    commit(c => ({
      ...c,
      routes: [...(c.routes || []), ...added]
    }), {
      text: `${added.length} routes suggested between neighbouring regions`,
      revert: {
        kind: "routes",
        before
      }
    });
  };

  /* ---- armies ---- */
  const armies = campaign.armies || {};
  const turn = campaign.turn || {
    running: false,
    index: 0,
    orders: {},
    reveal: null,
    battles: []
  };
  const orders = turn.orders || {};
  const battles = turn.battles || [];
  /* Whose turn it is comes from who still owes an order, not from the stored
     index. A general joining or leaving mid-round shifts that index under us;
     reading it off the orders themselves can't go stale. */
  const awaitingIdx = turn.reveal ? -1 : campaign.generals.findIndex(g => !orders[g.id]);
  const currentGeneral = turn.running && awaitingIdx >= 0 ? campaign.generals[awaitingIdx] : null;
  const allOrdered = turn.running && campaign.generals.every(g => orders[g.id]);
  // On one shared screen anyone may act. Once a device claims a general,
  // only that general may give orders from it.
  const hostId = hostOf(campaign);
  /* The host's passphrase, if the campaign has one. Holding the right
     one is what makes a device the host — picking the name is not
     enough, or anyone could simply choose Oli. */
  const hostAuth = campaign.hostAuth || null;
  const [hostKey, setHostKey] = useState(readHostKey);
  const hostProven = !hostAuth || hostKey === hostAuth.hash;
  const [askPass, setAskPass] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [passErr, setPassErr] = useState("");

  /* Running the campaign is the host's job and nobody else's.
      This used to count a device that had not picked a general as host,
     so that a fresh screen could set things up. That is a hole: "Not
     playing — just looking" was a route to every host control on the
     map. Pick your general first; the host's own screen then has them. */
  const isHost = me === hostId && hostProven;

  /* The host runs the campaign and can order for whoever's turn it is —
     for the player who stepped out for a cup of tea, or who is at the
     table but not on a screen. It is never hidden: the panel says whose
     army is being moved and that the host is moving it. */
  const myTurn = !turn.running || !currentGeneral || me === currentGeneral.id || isHost;
  /* Viewing is open to everyone. Moving an army in a running round needs
     it to be your turn, or to be the host acting for whoever's turn it
     is. Outside a round there are no turns: armies are being placed on
     the board, and that is the host's to do. */
  const canOrderFor = gid => turn.running ? !!currentGeneral && currentGeneral.id === gid && (me === gid || isHost) : isHost;
  /* True when the host is acting for somebody else, so the interface
     can say so rather than quietly pretending it is their own army. */
  const actingForOther = gid => isHost && !!me && me !== gid && canOrderFor(gid);

  /* --- being told it is your turn ---------------------------------
     The order passes on another player's screen, so without this the
     only way to know is to keep watching. The announcement is shown
     over the map, the horn sounds, and if the tab is not in front the
     browser is asked to say so too. */
  const [myTurnCall, setMyTurnCall] = useState(null);
  const turnSeen = useRef(null);
  const notifyAsked = useRef(false);
  useEffect(() => {
    const whose = turn.running && currentGeneral ? currentGeneral.id : null;
    const key = whose ? `${campaign.round}:${whose}` : null;
    if (!key || turnSeen.current === key) {
      if (!key) turnSeen.current = null;
      return;
    }
    const first = turnSeen.current === null;
    turnSeen.current = key;
    /* Don't announce the turn that was already in progress when this
       screen opened — only a turn that arrives while watching. */
    if (first) return;
    if (!me || me !== whose) return;
    setMyTurnCall({
      at: Date.now()
    });
    sfx.horn();
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("Your turn", {
          body: `Round ${campaign.round} — give your orders.`,
          tag: "oldworld-turn"
        });
      } catch {
        // some browsers refuse this outside a service worker; the
        // in-app announcement still stands
      }
    }
  }, [turn.running, currentGeneral, campaign.round, me]);

  /* Ask once, after the player has chosen who they are — never on load,
     which is the moment a permission prompt is least welcome. */
  useEffect(() => {
    if (!me || notifyAsked.current) return;
    if (!("Notification" in window) || Notification.permission !== "default") return;
    notifyAsked.current = true;
    const ask = () => {
      try {
        Notification.requestPermission();
      } catch {}
    };
    const t = setTimeout(ask, 1500);
    return () => clearTimeout(t);
  }, [me]);
  const hostName = campaign.generals.find(g => g.id === hostId)?.name || "the host";
  const meGeneral = campaign.generals.find(g => g.id === me) || null;

  /* A player cannot change which general they are once they have
     picked, or they could take someone else's turn simply by choosing
     their name. A mis-pick is real though, so the host can release a
     general and let that device choose again. */
  const released = campaign.released || [];
  const canPickAgain = isHost || !me || released.includes(me);
  /* Ask for the passphrase the moment this device claims the host's
     name without already holding it. */
  useEffect(() => {
    if (me === hostId && hostAuth && !hostProven) {
      setAskPass(true);
      setPassErr("");
    } else setAskPass(false);
  }, [me, hostId, hostAuth?.hash, hostProven]);
  const submitPassphrase = async () => {
    if (!hostAuth) return;
    const h = await hashPassphrase(hostAuth.salt, passInput);
    if (h !== hostAuth.hash) {
      setPassErr("That is not the passphrase.");
      return;
    }
    writeHostKey(h);
    setHostKey(h);
    setPassInput("");
    setPassErr("");
    setAskPass(false);
  };

  /* Setting or clearing it is the host's own doing. */
  const setHostPassphrase = async phrase => {
    if (!phrase) {
      writeHostKey(null);
      setHostKey(null);
      commit(c => ({
        ...c,
        hostAuth: null
      }), {
        text: "Host passphrase removed",
        revert: null
      });
      return;
    }
    const salt = newSalt();
    const hash = await hashPassphrase(salt, phrase);
    writeHostKey(hash);
    setHostKey(hash);
    commit(c => ({
      ...c,
      hostAuth: {
        salt,
        hash
      }
    }), {
      text: "Host passphrase set",
      revert: null
    });
  };
  const release = (gid, on) => commit(c => ({
    ...c,
    released: on ? [...(c.released || []).filter(x => x !== gid), gid] : (c.released || []).filter(x => x !== gid)
  }), {
    text: null,
    revert: null
  });
  const moveArmy = (generalId, territoryId, via = null) => {
    const before = armies;
    const from = armies[generalId] || null;
    if (from === territoryId) return;
    const g = campaign.generals.find(x => x.id === generalId);
    commit(c => {
      const next = {
        ...(c.armies || {})
      };
      const fx = {
        ...(c.effects || {})
      };
      if (territoryId) next[generalId] = territoryId;else {
        delete next[generalId];
        delete fx[generalId];
      }
      return {
        ...c,
        armies: next,
        effects: fx
      };
    }, {
      text: territoryId ? `${g?.name || "A general"}'s army marches to ${territoryName(territoryId)}${from ? ` from ${territoryName(from)}` : ""}${via ? ` by ${via.toLowerCase()}` : ""}` : `${g?.name || "A general"}'s army withdraws from ${territoryName(from)}`,
      revert: {
        kind: "armies",
        before,
        beforeEffects: campaign.effects || {}
      }
    });
  };
  const routeBetween = (a, b) => routes.find(r => r.a === a && r.b === b || r.a === b && r.b === a) || null;

  /* ---- supply lines --------------------------------------------------
     An army draws on the ground behind it: the unbroken run of its own
     general's regions, reached road by road from where the army stands.
     A long chain of held land means food, remounts and fresh shafts;
     an army out on its own has none of that. The chain is what the
     bonus is counted from, so cutting a region out of the middle of
     someone's empire hurts every army beyond the break. */
  const neighboursOf = useMemo(() => {
    const m = {};
    for (const t of territories) m[t.id] = [];
    for (const r of routes) {
      if (m[r.a]) m[r.a].push(r.b);
      if (m[r.b]) m[r.b].push(r.a);
    }
    return m;
  }, [territories, routes]);

  /* The longest unbroken run of the general's own regions from where
     the army stands back to its capital. Longest rather than shortest:
     the number is meant to say how much country lies behind the army,
     not how short a ride it is to the palace.
      Longest-path is expensive in general, so the search stops as soon
     as it finds a line at the cap — past ten it makes no difference to
     the march, and no campaign-sized map takes long to get there. */
  const supplyLine = (regionId, generalId, ownership = campaign.ownership, capitals = campaign.capitals || {}) => {
    const capital = capitals[generalId];
    const miss = {
      connected: false,
      length: 0,
      path: [],
      capital: capital || null
    };
    if (!regionId || !generalId || !capital) return miss;
    if (ownership[regionId] !== generalId) return miss;
    if (ownership[capital] !== generalId) return miss; // the capital has fallen
    if (regionId === capital) return {
      connected: true,
      length: 1,
      path: [capital],
      capital
    };
    let best = null;
    let budget = 60000;
    const path = [regionId];
    const onPath = new Set(path);
    const walk = here => {
      if (budget-- <= 0) return true; // out of time; keep the best found
      for (const n of neighboursOf[here] || []) {
        if (onPath.has(n) || ownership[n] !== generalId) continue;
        path.push(n);
        onPath.add(n);
        if (n === capital) {
          if (!best || path.length > best.length) best = [...path];
          if (best.length >= SUPPLY_CAP) {
            path.pop();
            onPath.delete(n);
            return true;
          }
        } else if (walk(n)) {
          path.pop();
          onPath.delete(n);
          return true;
        }
        path.pop();
        onPath.delete(n);
      }
      return false;
    };
    walk(regionId);
    return best ? {
      connected: true,
      length: best.length,
      path: best,
      capital
    } : {
      ...miss,
      capital
    };
  };
  const supplyFor = (generalId, ownership = campaign.ownership, at = armies[generalId], capitals = campaign.capitals || {}) => supplyLine(at, generalId, ownership, capitals);
  const reachable = armySel && armies[armySel] && canOrderFor(armySel) ? routes.filter(r => r.a === armies[armySel] || r.b === armies[armySel]).map(r => r.a === armies[armySel] ? r.b : r.a) : [];

  /* The trail drawn behind the selected army: every road that joins
     two regions inside its supply chain. */
  /* The road home, drawn region by region: the army being ordered, or
     failing that your own, so the line is on the map whenever you are
     looking at it and not only while the panel covers it. */
  const supplyTrail = useMemo(() => {
    const gid = armySel || me;
    const at = gid ? armies[gid] : null;
    const g = campaign.generals.find(x => x.id === gid);
    const blank = {
      nodes: [],
      edges: [],
      color: g?.color || INK.accent
    };
    if (!gid || !at) return blank;
    const line = supplyLine(at, gid);
    if (!line.connected || line.path.length < 2) return blank;
    const edges = [];
    for (let i = 0; i < line.path.length - 1; i++) edges.push([line.path[i], line.path[i + 1]]);
    return {
      nodes: line.path,
      edges,
      color: g?.color || INK.accent
    };
  }, [armySel, me, armies, campaign.ownership, campaign.capitals, routes, campaign.generals, neighboursOf]);

  /* Which roads are drawn. All of them while someone is editing routes
     or has asked for them; otherwise only the ones leading out of the
     region the selected army stands in — and nothing at all when no
     army is picked up, which is most of the time. */
  const armyRegion = armySel ? armies[armySel] : null;
  const visibleRoutes = routing || showRoutes ? routes : armyRegion ? routes.filter(r => r.a === armyRegion || r.b === armyRegion) : [];

  /* Where this army could march, with what it would meet there. */
  const destinations = !armyRegion ? [] : routes.filter(r => r.a === armyRegion || r.b === armyRegion).map(r => {
    const id = r.a === armyRegion ? r.b : r.a;
    const holder = campaign.generals.find(g => g.id === (campaign.ownership || {})[id]);
    const standing = Object.entries(armies).filter(([gid, tid]) => tid === id && gid !== armySel).map(([gid]) => campaign.generals.find(g => g.id === gid)).filter(Boolean);
    return {
      id,
      route: r,
      name: territoryName(id),
      holder,
      standing
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
  const perilFor = (destId, kind) => {
    const t = territories.find(x => x.id === destId);
    const custom = (t?.perils || []).map(p => p.trim()).filter(Boolean);
    const pool = custom.length ? custom : PERILS[kind] || PERILS.none;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const attemptMarch = (generalId, destId) => {
    const from = armies[generalId] || null;
    setMarchNote("");
    if (!canOrderFor(generalId)) {
      const g = campaign.generals.find(x => x.id === generalId);
      setMarchNote(turn.running && currentGeneral && currentGeneral.id !== generalId ? `It is ${currentGeneral.name}'s turn to give orders.` : `${g?.name || "That"} army isn't yours to move.`);
      return;
    }
    if (destId === from) return setArmySel(null);
    if (!from) {
      // Not yet on the map — first placement needs no road.
      moveArmy(generalId, destId);
      setArmySel(null);
      return;
    }
    const route = routeBetween(from, destId);
    if (!route) {
      setMarchNote(`No route runs from ${territoryName(from)} to ${territoryName(destId)}.`);
      return;
    }
    setMarch({
      generalId,
      to: destId,
      kind: route.kind,
      peril: perilFor(destId, route.kind)
    });
  };
  const confirmMarch = () => {
    if (!march) return;
    if (turn.running) return giveOrder(march.generalId, march.to);
    const line = supplyFor(march.generalId);
    const supply = {
      connected: line.connected,
      length: line.length
    };
    const mod = (ROAD_MODIFIER[march.kind] ?? 0) + supplyBonus(line);
    const raw = 1 + Math.floor(Math.random() * 100);
    const n = Math.max(1, Math.min(100, raw + mod));
    const entry = D100[n - 1];
    const result = {
      raw,
      mod,
      supply,
      n,
      title: entry.title,
      effect: entry.effect,
      region: march.to,
      kind: march.kind
    };
    const beforeArmies = armies;
    const beforeEffects = campaign.effects || {};
    const g = campaign.generals.find(x => x.id === march.generalId);
    const from = armies[march.generalId] || null;
    commit(c => ({
      ...c,
      armies: {
        ...(c.armies || {}),
        [march.generalId]: march.to
      },
      effects: {
        ...(c.effects || {}),
        [march.generalId]: result
      }
    }), {
      text: `${g?.name || "A general"}'s army marches to ${territoryName(march.to)}${from ? ` from ${territoryName(from)}` : ""} by ${ROUTE_STYLES[march.kind]?.label.toLowerCase()} — ${entry.title}`,
      revert: {
        kind: "armies",
        before: beforeArmies,
        beforeEffects
      }
    });
    setMarch({
      ...march,
      result
    });
    setArmySel(null);
  };

  /* ---- running the campaign ---- */
  const rollTravel = (kind, destId, line = null) => {
    const mod = (ROAD_MODIFIER[kind] ?? 0) + supplyBonus(line);
    const raw = 1 + Math.floor(Math.random() * 100);
    const n = Math.max(1, Math.min(100, raw + mod));
    const e = D100[n - 1];
    return {
      raw,
      mod,
      n,
      title: e.title,
      effect: e.effect,
      region: destId,
      kind,
      supply: {
        connected: !!(line && line.connected),
        length: line ? line.length : 0
      }
    };
  };
  const chooseMe = async gid => {
    setMe(gid);
    try {
      await window.storage.set(ME_KEY, gid, false);
    } catch {
      // personal storage unavailable; identity lasts this session only
    }
  };
  const startCampaign = () => {
    sfx.horn();
    /* A general's capital is the ground they stood on when the
       campaign first moved. Everything they hold afterwards is fed
       from it, so it is fixed once and not reassigned by later
       conquests — an army that loses the road home is stranded. */
    const founded = [];
    commit(c => {
      const caps = {
        ...(c.capitals || {})
      };
      for (const g of c.generals) {
        if (caps[g.id]) continue;
        const at = (c.armies || {})[g.id];
        if (!at) continue;
        caps[g.id] = at;
        founded.push({
          id: g.id,
          name: g.name,
          at
        });
      }
      return {
        ...c,
        capitals: caps,
        turn: {
          running: true,
          index: 0,
          orders: {},
          reveal: null,
          battles: [],
          claims: {}
        }
      };
    }, {
      text: `Round ${campaign.round} begins — orders are being given${founded.length ? `; ${founded.map(f => `${f.name} raises their standard over ${territoryName(f.at)}`).join(", ")}` : ""}`,
      revert: null
    });
  };
  const setCapital = (generalId, regionId) => {
    const g = campaign.generals.find(x => x.id === generalId);
    const before = (campaign.capitals || {})[generalId] || null;
    commit(c => ({
      ...c,
      capitals: {
        ...(c.capitals || {}),
        [generalId]: regionId
      }
    }), {
      text: regionId ? `${g?.name || "A general"}'s capital is now ${territoryName(regionId)}` : `${g?.name || "A general"} has no capital`,
      revert: {
        kind: "capital",
        generalId,
        before
      }
    });
  };
  const stopCampaign = () => commit(c => ({
    ...c,
    turn: {
      running: false,
      index: 0,
      orders: {},
      reveal: null,
      battles: [],
      claims: {}
    }
  }), {
    text: "Turn order set aside — the map is free to edit again",
    revert: null
  });
  const moveGeneral = (from, to) => {
    const list = [...campaign.generals];
    if (to < 0 || to >= list.length) return;
    const [g] = list.splice(from, 1);
    list.splice(to, 0, g);
    commit(c => ({
      ...c,
      generals: list
    }), {
      text: `Turn order changed — ${g.name} now marches ${to + 1}${["st", "nd", "rd"][to] || "th"}`,
      revert: null
    });
  };

  /* An order is stored but never shown, so the next player learns nothing. */
  const giveOrder = (generalId, to) => {
    const next = {
      ...orders,
      [generalId]: {
        to: to || null
      }
    };
    const idx = campaign.generals.findIndex(g => !next[g.id]);
    const g = campaign.generals.find(x => x.id === generalId);
    sfx.seal();
    sfx.primeBattleSound(); // a reveal may be seconds away
    commit(c => {
      const t = c.turn || turn;
      /* Changing your mind to a march drops a claim given earlier. */
      const claims = {
        ...(t.claims || {})
      };
      delete claims[generalId];
      return {
        ...c,
        turn: {
          ...t,
          orders: next,
          index: idx,
          claims
        }
      };
    }, {
      text: `${g?.name || "A general"} has given their orders`,
      revert: null
    });
    setMarch(null);
    setArmySel(null);
    if (!me) setHandoff(true);
  };
  const revealRound = () => {
    const nextArmies = {
      ...armies
    };
    const nextEffects = {
      ...(campaign.effects || {})
    };
    const moves = [];

    /* A campaign that was already running when capitals arrived has
       none, and nothing to show on the map. Found any that are missing
       from where the armies stand before this round's marches — the
       closest thing to the ground they started on. */
    const foundedCaps = {
      ...(campaign.capitals || {})
    };
    for (const g of campaign.generals) {
      if (foundedCaps[g.id] || !armies[g.id]) continue;
      foundedCaps[g.id] = armies[g.id];
    }

    /* How many rounds running each army has stood still. The first
       hold is free; from the second the camp starts to rot. */
    const prevIdle = campaign.idle || {};
    const nextIdle = {};
    const rotted = [];
    const revolts = [];
    const calledTourneys = [];
    const nextLastTourney = {
      ...(campaign.lastTourney || {})
    };
    for (const g of campaign.generals) {
      const o = orders[g.id];
      if (!o || !o.to) {
        const at = armies[g.id] || null;
        const idle = (prevIdle[g.id] || 0) + 1;
        nextIdle[g.id] = idle;
        /* A camp holding a tourney does not rot: there is too much
           going on in it. The idle count still climbs, and a tourney
           cannot be called two rounds running, so standing still is
           half as costly for Bretonnia rather than free. */
        if (o && o.tourney && at && isBretonnian(g) && campaign.ownership[at] === g.id && (campaign.lastTourney || {})[g.id] !== campaign.round - 1) {
          calledTourneys.push({
            generalId: g.id,
            region: at
          });
          nextLastTourney[g.id] = campaign.round;
          moves.push({
            generalId: g.id,
            held: true,
            from: at,
            idle,
            rot: null,
            tourney: true
          });
          continue;
        }
        if (idle >= 2 && at) {
          /* The longer it sits, the deeper into the table it goes. */
          const raw = 1 + Math.floor(Math.random() * 20);
          const n = Math.max(1, Math.min(STAGNATION.length, raw + (idle - 2)));
          const e = STAGNATION[n - 1];
          const rot = {
            raw,
            n,
            title: e.title,
            effect: e.effect,
            region: at,
            stagnation: true,
            idle
          };
          nextEffects[g.id] = rot;
          if (e.revolt && campaign.ownership[at] === g.id) revolts.push({
            generalId: g.id,
            region: at
          });
          rotted.push({
            generalId: g.id,
            region: at,
            idle,
            roll: rot
          });
        }
        moves.push({
          generalId: g.id,
          held: true,
          from: at,
          idle,
          rot: idle >= 2 ? nextEffects[g.id] : null
        });
        continue;
      }
      nextIdle[g.id] = 0;
      const from = armies[g.id] || null;
      const route = from ? routeBetween(from, o.to) : null;
      /* Supply is counted from where the army set out, before any of
         this round's ground changes hands. */
      const roll = rollTravel(route?.kind || "land", o.to, supplyFor(g.id, campaign.ownership, from, foundedCaps));
      nextArmies[g.id] = o.to;
      nextEffects[g.id] = roll;
      moves.push({
        generalId: g.id,
        from,
        to: o.to,
        kind: route?.kind || null,
        roll
      });
    }

    /* Two armies taking the same road in opposite directions meet in
       the middle of it. Without this they pass clean through each
       other and both arrive, which is the one way to cross an enemy
       army and not have to fight it.
        They are stopped where they set out and fight on the road. The
       winner finishes the march afterwards, so neither has staked any
       ground on it. */
    const intercepted = new Set();
    const roadBattles = [];
    for (let i = 0; i < moves.length; i++) {
      for (let j = i + 1; j < moves.length; j++) {
        const a = moves[i],
          b2 = moves[j];
        if (a.held || b2.held || !a.from || !b2.from) continue;
        if (a.from !== b2.to || a.to !== b2.from) continue;
        if (intercepted.has(a.generalId) || intercepted.has(b2.generalId)) continue;
        intercepted.add(a.generalId);
        intercepted.add(b2.generalId);
        const route = routeBetween(a.from, a.to);
        roadBattles.push({
          region: null,
          road: route?.id || `${a.from}|${a.to}`,
          between: [a.from, a.to],
          generals: [a.generalId, b2.generalId],
          // where each army must go back to if it loses
          home: {
            [a.generalId]: a.from,
            [b2.generalId]: b2.from
          }
        });
      }
    }
    for (const m of moves) {
      if (!intercepted.has(m.generalId)) continue;
      m.blocked = true; // the march did not happen
      nextArmies[m.generalId] = m.from;
    }

    // Anywhere two or more armies now stand is also a battle.
    const byRegion = {};
    for (const [gid, tid] of Object.entries(nextArmies)) (byRegion[tid] = byRegion[tid] || []).push(gid);
    const newBattles = [...roadBattles, ...Object.entries(byRegion)
    // An army stopped on the road is not settled anywhere yet: where
    // it ends up depends on that fight. Leave it out, and pick up any
    // battle it causes once the road is decided.
    .map(([region, gids]) => [region, gids.filter(g => !intercepted.has(g))]).filter(([, gids]) => gids.length > 1).map(([region, gids]) => ({
      region,
      generals: gids
    }))];

    /* Claims were recorded during the round and take effect here.
       One with an enemy standing in the region at the reveal fails —
       the ground stays with whoever held it and the battle decides. */
    const nextOwnership = {
      ...campaign.ownership
    };
    const brokenClaims = [];
    const tookGround = [];
    for (const [gid, cl] of Object.entries((campaign.turn || {}).claims || {})) {
      if (!cl || !cl.region) continue;
      const here = (byRegion[cl.region] || []).filter(x => !intercepted.has(x));
      if (here.length > 1) {
        brokenClaims.push({
          generalId: gid,
          region: cl.region,
          by: here.filter(x => x !== gid)
        });
        continue;
      }
      /* Still standing where they claimed, and alone in it. */
      if (nextArmies[gid] !== cl.region) continue;
      nextOwnership[cl.region] = gid;
      tookGround.push({
        generalId: gid,
        region: cl.region,
        from: cl.from || null
      });
    }

    /* Why each of these battles is being fought. Settled here and
       written onto the battle, because the position that produced it
       does not survive the round: ground changes hands, beaten armies
       fall back, and the supply lines are redrawn behind them. By the
       time two people sit down to play the game, the only record of
       what it was about is the one we keep now.
        Supply is read the same way the march reads it — from where the
       army set out, before any of this round's ground moved — so the
       army the table calls cut off is the one that took the -10. */
    const supplyAt = {};
    for (const g of campaign.generals) {
      const m = moves.find(x => x.generalId === g.id);
      if (m && m.roll && m.roll.supply) {
        supplyAt[g.id] = m.roll.supply;
        continue;
      }
      const at = armies[g.id] || null;
      const line = at ? supplyFor(g.id, campaign.ownership, at, foundedCaps) : null;
      supplyAt[g.id] = {
        connected: !!(line && line.connected),
        length: line ? line.length : 0
      };
    }
    const seatOf = {};
    for (const [gid, tid] of Object.entries(foundedCaps)) seatOf[tid] = gid;
    for (const b of newBattles) {
      /* On a road both armies are marching; in a region the ones that
         were already standing there are the defenders. */
      const marched = b.region ? b.generals.filter(gid => !(moves.find(x => x.generalId === gid) || {}).held) : b.generals;
      const broke = b.region ? brokenClaims.find(bc => bc.region === b.region) : null;
      const facts = {
        region: b.region || null,
        generals: b.generals,
        road: !b.region,
        pass: b.region ? BIOME_OF[b.region] === "pass" : false,
        owner: b.region ? campaign.ownership[b.region] || null : null,
        capitalOf: b.region ? seatOf[b.region] || null : null,
        cornered: b.generals.filter(gid => !(supplyAt[gid] || {}).connected),
        disputed: !!broke,
        claimant: broke ? broke.generalId : null,
        attackers: marched,
        defenders: b.generals.filter(gid => !marched.includes(gid))
      };
      b.motive = {
        ...facts,
        key: motiveKeyFor(facts)
      };
    }

    /* A province that rises stops obeying: it goes back to nobody.
       Applied after the claims, so ground taken this round can still
       be lost by an army that has been sitting on it too long. */
    for (const rv of revolts) delete nextOwnership[rv.region];

    /* A Greenskin army that is not about to fight has lads standing
       around with time to think, and a big boss is a prize worth
       thinking about. The counter resets the moment a battle is
       recorded, so the way to keep the job is to keep finding scraps. */
    const nextWaaagh = {
      ...(campaign.waaagh || {})
    };
    const challenges = [];
    for (const g of campaign.generals) {
      if (!isGreenskin(g)) continue;
      const w = waaaghOf(campaign, g.id);
      const fighting = newBattles.some(b => b.generals.includes(g.id));
      if (fighting) {
        nextWaaagh[g.id] = {
          ...w,
          boss: w.boss || orcName(),
          restless: 0
        };
        continue;
      }
      const restless = Math.min(RESTLESS_CAP, w.restless + 1);
      if (restless >= CHALLENGE_AFTER && w.size >= CHALLENGE_FROM_SIZE) {
        challenges.push({
          generalId: g.id,
          challenger: orcName(),
          restless
        });
        nextWaaagh[g.id] = {
          ...w,
          boss: w.boss || orcName(),
          restless
        };
      } else {
        nextWaaagh[g.id] = {
          ...w,
          boss: w.boss || orcName(),
          restless
        };
      }
    }

    /* What Athel Loren makes of the round, read off the ground its
       elves ended it holding — so a province taken this round counts
       at once, and one that has just revolted no longer does. */
    const nextFavour = {
      ...(campaign.favour || {})
    };
    const favourMoves = [];
    for (const g of campaign.generals) {
      if (!isWoodElf(g)) continue;
      const from = favourOf(campaign, g.id);
      const lean = favourLean(nextOwnership, g.id);
      const to = Math.max(FAVOUR_MIN, Math.min(FAVOUR_MAX, from + lean));
      nextFavour[g.id] = to;
      if (to !== from) favourMoves.push({
        generalId: g.id,
        from,
        to,
        lean
      });
    }
    const nameOfG = id => campaign.generals.find(g => g.id === id)?.name || "A general";
    commit(c => ({
      ...c,
      armies: nextArmies,
      effects: nextEffects,
      ownership: nextOwnership,
      idle: nextIdle,
      capitals: foundedCaps,
      favour: nextFavour,
      lastTourney: nextLastTourney,
      waaagh: nextWaaagh,
      turn: {
        ...(c.turn || turn),
        index: -1,
        reveal: {
          moves,
          brokenClaims,
          tookGround,
          rotted,
          favourMoves,
          calledTourneys,
          challenges
        },
        battles: newBattles,
        claims: {},
        tourneys: calledTourneys,
        challenges
      }
    }), {
      text: `Round ${campaign.round} revealed — ${moves.filter(m => !m.held).length} armies on the march, ${newBattles.length} battle${newBattles.length === 1 ? "" : "s"}${tookGround.length ? `; ${tookGround.map(tg => `${nameOfG(tg.generalId)} takes ${territoryName(tg.region)}${tg.from ? ` from ${nameOfG(tg.from)}` : ""}`).join(", ")}` : ""}${brokenClaims.length ? `; ${brokenClaims.map(bc => `${nameOfG(bc.generalId)}'s claim on ${territoryName(bc.region)} is contested by ${bc.by.map(nameOfG).join(" and ")}`).join(", ")}` : ""}${rotted.length ? `; ${rotted.map(rt => `${nameOfG(rt.generalId)}'s camp at ${territoryName(rt.region)} — ${rt.roll.title}`).join(", ")}` : ""}${revolts.length ? `; ${revolts.map(rv => `${territoryName(rv.region)} is lost`).join(", ")}` : ""}`,
      revert: {
        kind: "state",
        armies,
        effects: campaign.effects || {},
        ownership: campaign.ownership,
        idle: prevIdle,
        capitals: campaign.capitals || {},
        favour: campaign.favour || {},
        waaagh: campaign.waaagh || {}
      }
    });
  };

  /* Where a beaten army can go, in order of preference:
       1. adjacent ground it owns            — no penalty
       2. adjacent neutral ground            — no penalty
       3. adjacent enemy ground, but not the
          victor's                           — minor penalty
       4. nowhere: it stands in the field it
          just lost                          — major penalty
     Within a tier, regions with nobody else standing in them come first. */
  const retreatOptions = (gid, region, victorIds, exclude = []) => {
    const adj = routes.filter(r => r.a === region || r.b === region).map(r => r.a === region ? r.b : r.a).filter(id => territories.some(t => t.id === id))
    /* A beaten army must not land somewhere it is barred from — above
       all the place it was marching to when it was stopped. Losing is
       not a way to arrive. */.filter(id => !exclude.includes(id));
    const own = campaign.ownership;
    const unoccupied = id => !Object.entries(armies).some(([g, t]) => t === id && g !== gid);
    const prefer = list => {
      const clear = list.filter(unoccupied);
      return clear.length ? clear : list;
    };
    const friendly = adj.filter(id => own[id] === gid);
    if (friendly.length) return {
      tier: "friendly",
      penalty: null,
      options: prefer(friendly)
    };
    const neutral = adj.filter(id => !own[id]);
    if (neutral.length) return {
      tier: "neutral",
      penalty: null,
      options: prefer(neutral)
    };
    const otherEnemy = adj.filter(id => own[id] && own[id] !== gid && !victorIds.includes(own[id]));
    if (otherEnemy.length) return {
      tier: "enemy",
      penalty: "minor",
      options: prefer(otherEnemy)
    };
    return {
      tier: "stand",
      penalty: "major",
      options: [region]
    };
  };
  const RETREAT_TEXT = {
    friendly: "friendly ground — they regroup unharmed",
    neutral: "neutral ground — they regroup unharmed",
    enemy: "hostile ground — the retreat goes badly, and the next battle will show it",
    stand: "the army is broken in the field, and will pay dearly for it"
  };

  /* Penalties reuse the setbacks end of the travel table: a minor one rolls
     in the top 40, a major one in the worst 20. */
  const rollPenalty = (severity, regionId) => {
    const n = 1 + Math.floor(Math.random() * (severity === "major" ? 20 : 40));
    const e = D100[n - 1];
    return {
      raw: n,
      mod: 0,
      n,
      title: e.title,
      effect: e.effect,
      region: regionId,
      kind: null,
      penalty: severity
    };
  };

  /* A battle is identified by its region, or by its road when it was
     fought between two regions rather than in one. */
  /* What gets written down after a game. slain and lost are the two
     numbers every result has; the rest are there when someone
     bothered to track them. */
  const blankLine = () => ({
    slain: "",
    lost: "",
    vp: "",
    warlord: false,
    banners: "",
    challenges: ""
  });
  const num = v => v === "" || v === null || v === undefined ? 0 : Number(v) || 0;
  const lineDone = l => l && l.slain !== "" && l.lost !== "" && Number.isFinite(+l.slain) && Number.isFinite(+l.lost);
  const tallyDone = b => !!b && b.generals.every(gid => lineDone(tally[gid]));
  const battleKey = b => b.region || `road:${b.road}`;
  /* The tourney is done when the last joust is ridden. What it leaves
     behind is written onto the knight it happened to, and stays there
     for the rest of the campaign. */
  const endTourney = t => {
    const g = campaign.generals.find(x => x.id === t.generalId);
    const o = t.outcome || {
      kind: "none"
    };
    const roster = t.roster.map((k, i) => {
      if (o.knight !== i) return k;
      if (o.kind === "honour") return {
        ...k,
        honours: [...(k.honours || []), o.mark]
      };
      if (o.kind === "disgrace") return {
        ...k,
        disgraces: [...(k.disgraces || []), o.mark]
      };
      if (o.kind === "redeem") return {
        ...k,
        disgraces: (k.disgraces || []).filter((d, j, a) => j !== a.lastIndexOf(o.mark))
      };
      return k;
    });
    const who = o.knight !== undefined ? t.roster[o.knight].name : null;
    const tail = o.kind === "honour" ? `${who} is raised: ${HONOURS[o.mark - 1].name}` : o.kind === "disgrace" ? `${who} is marked: ${DISGRACES[o.mark - 1].name}` : o.kind === "redeem" ? `${who} rides out from under ${DISGRACES[o.mark - 1].name}` : "and nothing changes hands";
    commit(c => ({
      ...c,
      retinue: {
        ...(c.retinue || {}),
        [t.generalId]: roster
      },
      turn: {
        ...(c.turn || turn),
        tourneys: ((c.turn || {}).tourneys || []).filter(x => x.generalId !== t.generalId)
      }
    }), {
      text: `${g?.name || "A general"}'s tourney at ${territoryName(t.region)} — ${t.result === "win" ? "the day is theirs" : t.result === "draw" ? "honours even" : "the visitors take the day"}; ${tail}`,
      revert: {
        kind: "retinue",
        generalId: t.generalId,
        before: (campaign.retinue || {})[t.generalId]
      }
    });
    setTilt(null);
  };

  /* Renaming a knight before the lances go down: these are models in
     somebody's army, and they should carry the names on the bases. */
  /* ---- Muster lists ----------------------------------------------
     A general's list is theirs to edit, and the Grand Duke's on their
     behalf. Every list is readable by everybody: there are no sealed
     army lists, only sealed orders. */
  const canEditRoster = gid => !!me && (me === gid || isHost);

  /* Adding a row also files the unit in the campaign's catalogue, so
     the next person to field it picks it off a list instead of typing
     it again. One commit does both, or the second would build on the
     state before the first. */
  const addUnit = (gid, u) => {
    const name = (u.name || "").trim();
    if (!name) return;
    const per = num(u.per);
    const n = u.cat === "character" ? 1 : Math.max(1, num(u.n) || 1);
    const opts = Array.isArray(u.options) ? u.options : [];
    /* What comes as standard, and the default mount, are on from the
       start - otherwise a freshly mustered unit shows as unarmed. */
    const on = {};
    opts.forEach((o, i) => {
      if (o.locked || o.default) on[i] = true;
    });
    const row = {
      id: `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      name,
      cat: u.cat || "core",
      per,
      n,
      options: opts,
      opts: on,
      ...(num(u.min) > 1 ? {
        min: num(u.min)
      } : {}),
      ...(num(u.max) > 0 ? {
        max: num(u.max)
      } : {}),
      ...(Array.isArray(u.rules) ? {
        rules: u.rules
      } : {}),
      ...(Array.isArray(u.lores) ? {
        lores: u.lores
      } : {})
    };
    const faction = factionKey((campaign.generals.find(x => x.id === gid) || {}).faction);
    commit(c => {
      const cur = rosterOf(c, gid);
      const next = {
        ...c,
        rosters: {
          ...(c.rosters || {}),
          [gid]: {
            ...cur,
            units: [...cur.units, row],
            updatedAt: Date.now()
          }
        }
      };
      /* A unit with no points is a half-finished row, not a catalogue
         entry. And an entry is keyed on its name and kind alone, with
         the newest cost winning: that way a mistyped cost is put right
         by typing it again rather than sitting in the list forever
         beside the correct one. */
      if (!faction || per <= 0) return next;
      const list = catalogueOf(c, faction);
      const same = x => (x.name || "").toLowerCase() === name.toLowerCase() && x.cat === row.cat;
      if (list.some(x => same(x) && num(x.per) === per)) return next;
      return {
        ...next,
        catalogue: {
          ...(c.catalogue || {}),
          [faction]: [...list.filter(x => !same(x)), {
            name,
            cat: row.cat,
            per,
            min: n,
            options: opts,
            rules: row.rules || [],
            lores: row.lores || []
          }].sort((a, b) => a.name.localeCompare(b.name))
        }
      };
    }, {
      kind: "roster",
      text: `${(campaign.generals.find(x => x.id === gid) || {}).name || "A general"} musters ${n > 1 ? `${n} ` : ""}${name}`
    });
  };

  /* Reading a catalogue file. It is other people's data arriving from
     outside the app, so nothing is trusted: every faction, unit and
     option is rebuilt field by field, anything misshapen is dropped,
     and a file that yields no units at all is refused rather than
     wiping what is already there. */
  const catalogueCount = () => Object.values(campaign.catalogue || {}).reduce((n, v) => n + (Array.isArray(v) ? v.length : v && Array.isArray(v.units) ? v.units.length : 0), 0);
  const cleanOption = o => {
    if (!o || typeof o !== "object") return null;
    const label = String(o.label || "").trim().slice(0, 120);
    if (!label) return null;
    return {
      label,
      pts: num(o.pts),
      per: o.per === "unit" ? "unit" : "model",
      /* null is a real value here - the option belongs to no pick-one
         group - and Number(null) is 0, which is a valid group number.
         Test for absence before converting, or every option in the
         catalogue ends up in group 0 together. */
      /* A group id may be a number from the books' "one of the
         following", or a name like "mount". Either marks a pick-one;
         only absence means none. Number(null) is 0 and finite, so the
         absence test has to come first. */
      group: o.group === null || o.group === undefined || o.group === "" ? null : Number.isFinite(Number(o.group)) ? Number(o.group) : String(o.group).slice(0, 24),
      kind: o.kind === "budget" ? "budget" : "option",
      /* An option that names a special rule carries it, so a Mark of
         Khorne brings Khorne's rule and not the default's. */
      ...(o.url ? {
        url: String(o.url).slice(0, 160)
      } : {}),
      ...(o.page ? {
        page: String(o.page).slice(0, 40)
      } : {}),
      /* The weapons and armour the label names, each with its page. */
      ...(Array.isArray(o.kit) ? {
        kit: o.kit.slice(0, 6).map(k => ({
          name: String(k.name || "").slice(0, 60),
          url: String(k.url || "").slice(0, 160),
          ...(k.page ? {
            page: String(k.page).slice(0, 40)
          } : {})
        })).filter(k => k.name && k.url)
      } : {}),
      ...(Number.isFinite(Number(o.alt)) && Number(o.alt) > 0 ? {
        alt: Number(o.alt),
        altSide: Number(o.altSide) === 1 ? 1 : 0
      } : {}),
      ...(o.section ? {
        section: String(o.section).slice(0, 24)
      } : {}),
      ...(o.locked ? {
        locked: true
      } : {}),
      ...(o.default ? {
        default: true
      } : {}),
      ...(Array.isArray(o.types) ? {
        types: o.types.map(t => String(t).slice(0, 32)).slice(0, 12)
      } : {}),
      ...(o.needs ? {
        needs: String(o.needs).slice(0, 80)
      } : {}),
      ...(o.note ? {
        note: String(o.note).slice(0, 160)
      } : {})
    };
  };

  /* Where a thing's rule is written down, and - for a unit or a mount -
     its profile. The wording itself is not carried: that is fetched
     from the rules index when a card is opened. */
  const PROFILE_COLS = ["Name", "M", "WS", "BS", "S", "T", "W", "I", "A", "Ld"];
  const cleanRef = x => ({
    ...(x.url ? {
      url: String(x.url).slice(0, 160)
    } : {}),
    ...(x.page ? {
      page: String(x.page).slice(0, 40)
    } : {}),
    ...(x.troop ? {
      troop: String(x.troop).slice(0, 12)
    } : {}),
    ...(Array.isArray(x.stats) ? {
      stats: x.stats.slice(0, 6).map(row => {
        const out = {};
        for (const k of PROFILE_COLS) if (row[k]) out[k] = String(row[k]).slice(0, k === "Name" ? 60 : 8);
        return out;
      }).filter(row => Object.keys(row).length > 1)
    } : {})
  });
  const cleanItem = i => {
    if (!i || typeof i !== "object") return null;
    const name = String(i.name || "").trim().slice(0, 80);
    if (!name) return null;
    const kind = ["item", "standard", "virtue", "vow"].includes(i.kind) ? i.kind : "item";
    return {
      name,
      pts: num(i.pts),
      kind,
      type: String(i.type || kind).slice(0, 32),
      ...(i.onePerArmy ? {
        onePerArmy: true
      } : {}),
      ...cleanRef(i)
    };
  };
  const cleanUnit = u => {
    if (!u || typeof u !== "object") return null;
    const name = String(u.name || "").trim().slice(0, 80);
    const per = num(u.per !== undefined ? u.per : u.pts);
    if (!name || per <= 0) return null;
    const opts = Array.isArray(u.options) ? u.options.map(cleanOption).filter(Boolean).slice(0, 40) : [];
    return {
      name,
      cat: UNIT_CATS.some(c => c.key === u.cat) ? u.cat : "core",
      per,
      min: Math.max(1, num(u.min !== undefined ? u.min : String(u.size || "").replace(/\D+/g, "")) || 1),
      ...(num(u.max) > 0 ? {
        max: num(u.max)
      } : {}),
      size: String(u.size || "").trim().slice(0, 24),
      type: String(u.type || "").trim().slice(0, 40),
      equip: String(u.equip || "").trim().slice(0, 120),
      options: opts,
      ...cleanRef(u),
      ...(Array.isArray(u.mounts) ? {
        mounts: u.mounts.slice(0, 20).map(m => ({
          name: String(m.name || "").slice(0, 80),
          pts: num(m.pts),
          ...(m.default ? {
            default: true
          } : {}),
          ...cleanRef(m)
        })).filter(m => m.name)
      } : {}),
      ...(Array.isArray(u.rules) ? {
        rules: u.rules.slice(0, 40).map(r => ({
          name: String(r.name || "").slice(0, 80),
          ...cleanRef(r)
        })).filter(r => r.name)
      } : {}),
      ...(Array.isArray(u.lores) ? {
        lores: u.lores.map(l => String(l).slice(0, 40)).slice(0, 12)
      } : {})
    };
  };
  const loadCatalogue = async file => {
    setCatalogueNote(null);
    try {
      if (file.size > 4 * 1024 * 1024) throw new Error("that file is larger than 4MB");
      const raw = JSON.parse(await file.text());
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("expected one entry per army");
      const next = {};
      let units = 0;
      let options = 0;
      for (const [faction, entry] of Object.entries(raw)) {
        const key = factionKey(faction);
        if (!key || !entry) continue;
        /* A catalogue may be a bare list of units, or units with the
           faction's magic items beside them. */
        const list = Array.isArray(entry) ? entry : entry.units;
        const itemList = Array.isArray(entry) ? [] : entry.items;
        const clean = Array.isArray(list) ? list.map(cleanUnit).filter(Boolean) : [];
        const cleanItems = (Array.isArray(itemList) ? itemList : []).map(cleanItem).filter(Boolean);
        if (!clean.length && !cleanItems.length) continue;
        const prev = next[key] || {
          units: [],
          items: []
        };
        /* Two books can name the same army; merge rather than clobber. */
        const byName = new Map(prev.units.map(u => [u.name.toLowerCase(), u]));
        for (const u of clean) byName.set(u.name.toLowerCase(), u);
        const byItem = new Map(prev.items.map(i => [i.name.toLowerCase(), i]));
        for (const i of cleanItems) byItem.set(i.name.toLowerCase(), i);
        next[key] = {
          units: [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)),
          items: [...byItem.values()].sort((a, b) => a.pts - b.pts || a.name.localeCompare(b.name))
        };
      }
      let itemCount = 0;
      for (const e of Object.values(next)) {
        units += e.units.length;
        itemCount += e.items.length;
        for (const u of e.units) options += u.options.length;
      }
      if (!units) throw new Error("no units in it that I could read");
      const lores = {};
      for (const [k, v] of Object.entries(raw._lores || {})) {
        if (!v || !v.name) continue;
        lores[String(k).slice(0, 40)] = {
          name: String(v.name).slice(0, 60),
          spells: (Array.isArray(v.spells) ? v.spells : []).slice(0, 20).map(sp => ({
            name: String(sp.name || "").slice(0, 60),
            index: String(sp.index || "").slice(0, 12),
            ...cleanRef(sp)
          })).filter(sp => sp.name)
        };
      }
      const credit = String(raw._credit || "").slice(0, 300);
      commit(c => ({
        ...c,
        catalogue: {
          ...(c.catalogue || {}),
          ...next
        },
        ...(Object.keys(lores).length ? {
          lores
        } : {}),
        ...(credit ? {
          catalogueCredit: credit
        } : {})
      }), {
        kind: "catalogue",
        text: `Unit catalogue loaded — ${units} units`
      });
      setCatalogueNote({
        text: `Loaded ${units} units, ${options} options and ${itemCount} magic items: ${Object.entries(next).map(([k, v]) => `${k} ${v.units.length}`).join(", ")}.`
      });
    } catch (err) {
      setCatalogueNote({
        bad: true,
        text: `Could not read that file — ${err.message || err}.`
      });
    }
  };
  const setUnit = (gid, rowId, patch) => {
    commit(c => {
      const cur = rosterOf(c, gid);
      const units = cur.units.map(u => u.id === rowId ? {
        ...u,
        ...patch
      } : u);
      return {
        ...c,
        rosters: {
          ...(c.rosters || {}),
          [gid]: {
            ...cur,
            units,
            updatedAt: Date.now()
          }
        }
      };
    });
  };
  const dropUnit = (gid, rowId) => {
    commit(c => {
      const cur = rosterOf(c, gid);
      return {
        ...c,
        rosters: {
          ...(c.rosters || {}),
          [gid]: {
            ...cur,
            units: cur.units.filter(u => u.id !== rowId),
            updatedAt: Date.now()
          }
        }
      };
    });
  };

  /* Binding a roster character to the faction's track. The track keeps
     its own name for anyone who has not bound one, so nothing that
     already exists has to change. */
  const boundRole = (gid, unitId) => {
    const g = campaign.generals.find(x => x.id === gid);
    const role = roleFor(g);
    if (!role || !unitId) return false;
    if (role.key === "warboss") return waaaghOf(campaign, gid).unitId === unitId;
    if (role.key === "champion") return gloryOf(campaign, gid).unitId === unitId;
    if (role.key === "prince") return rollOf(campaign, gid).unitId === unitId;
    return ensureRetinue((campaign.retinue || {})[gid]).some(k => k.unitId === unitId);
  };
  const bindRole = (gid, unitId, on) => {
    const g = campaign.generals.find(x => x.id === gid);
    const role = roleFor(g);
    if (!role || !unitId) return;
    commit(c => {
      if (role.key === "warboss") return {
        ...c,
        waaagh: {
          ...(c.waaagh || {}),
          [gid]: {
            ...waaaghOf(c, gid),
            unitId: on ? unitId : null
          }
        }
      };
      if (role.key === "champion") return {
        ...c,
        glory: {
          ...(c.glory || {}),
          [gid]: {
            ...gloryOf(c, gid),
            unitId: on ? unitId : null
          }
        }
      };
      if (role.key === "prince") return {
        ...c,
        roll: {
          ...(c.roll || {}),
          [gid]: {
            ...rollOf(c, gid),
            unitId: on ? unitId : null
          }
        }
      };
      /* Three seats, and a character takes the first one free. */
      const list = ensureRetinue((c.retinue || {})[gid]);
      let next;
      if (!on) next = list.map(k => k.unitId === unitId ? {
        ...k,
        unitId: null
      } : k);else if (list.some(k => k.unitId === unitId)) next = list;else {
        const at = Math.max(0, list.findIndex(k => !k.unitId));
        next = list.map((k, i) => i === at ? {
          ...k,
          unitId
        } : k);
      }
      return {
        ...c,
        retinue: {
          ...(c.retinue || {}),
          [gid]: next
        }
      };
    });
  };
  const renameKnight = (gid, idx, name) => {
    setTilt(t => {
      if (!t) return t;
      const roster = t.roster.map((k, i) => i === idx ? {
        ...k,
        name
      } : k);
      const mine = t.mine.map((k, i) => i === idx ? {
        ...k,
        name
      } : k);
      return {
        ...t,
        roster,
        mine
      };
    });
  };

  /* Settling a challenge: either the boss squares up to him, or the
     upstart is sent off with a warband of his own and takes a good
     part of the tribe with him. */
  const resolveChallenge = (ch, fight) => {
    const g = campaign.generals.find(x => x.id === ch.generalId);
    const w = waaaghOf(campaign, ch.generalId);
    const r = settleChallenge(w.size, ch.restless, fight);
    const boss = r.kept ? w.boss : ch.challenger;
    setChallengeLog({
      ...ch,
      ...r,
      boss,
      was: w.boss,
      from: w.size
    });
    commit(c => ({
      ...c,
      waaagh: {
        ...(c.waaagh || {}),
        [ch.generalId]: {
          size: r.size,
          boss,
          restless: w.restless
        }
      },
      turn: {
        ...(c.turn || turn),
        challenges: ((c.turn || {}).challenges || []).filter(x => x.generalId !== ch.generalId)
      }
    }), {
      text: !r.fought ? `${g?.name || "A general"}: ${ch.challenger} is sent off with a warband of his own, and ${w.boss} is still the boss` : r.kept ? `${g?.name || "A general"}: ${w.boss} puts ${ch.challenger} down and gets bigger for it` : `${g?.name || "A general"}: ${ch.challenger} does for ${w.boss}. There is a new boss`,
      revert: {
        kind: "waaagh",
        generalId: ch.generalId,
        before: (campaign.waaagh || {})[ch.generalId]
      }
    });
  };

  /* Committed on blur rather than on every keystroke: this is a save
     to the shared campaign, not a text field in a form. */
  const renameBoss = (gid, name) => {
    const n = (name || "").trim();
    if (!n || n === waaaghOf(campaign, gid).boss) return;
    commit(c => ({
      ...c,
      waaagh: {
        ...(c.waaagh || {}),
        [gid]: {
          ...waaaghOf(c, gid),
          boss: n
        }
      }
    }));
  };

  /* Declared out loud, before the battle, where the other side can
     see it and go out of their way to stop it. A prince carrying a
     broken word says at the same time what the deed is for: his own
     name on the Roll, or the striking of the mark. He has to choose
     before he knows how the day goes, which is the point of it. */
  const declareDeed = (gid, deedId, purpose) => {
    const g = campaign.generals.find(x => x.id === gid);
    const r = rollOf(campaign, gid);
    const d = DEEDS.find(x => x.n === deedId);
    commit(c => ({
      ...c,
      roll: {
        ...(c.roll || {}),
        [gid]: {
          ...rollOf(c, gid),
          name: r.name || elfName(),
          declared: deedId ? {
            deed: deedId,
            purpose
          } : null
        }
      }
    }), {
      text: deedId ? `${r.name || g?.name} declares “${d.name}” — ${d.says}` : `${g?.name || "A general"} declares no deed`,
      revert: {
        kind: "roll",
        generalId: gid,
        before: (campaign.roll || {})[gid]
      }
    });
  };
  const renamePrince = (gid, name) => {
    const n = (name || "").trim();
    if (!n || n === rollOf(campaign, gid).name) return;
    commit(c => ({
      ...c,
      roll: {
        ...(c.roll || {}),
        [gid]: {
          ...rollOf(c, gid),
          name: n
        }
      }
    }));
  };

  /* Answering the gods. Refusing costs nothing but the chance;
     accepting is a roll against everything already carried. */
  const answerGods = (gid, take) => {
    const g = campaign.generals.find(x => x.id === gid);
    const p = patronOf(g);
    const gl = gloryOf(campaign, gid);
    if (!gl.pending) return;
    if (!take) {
      setGodsLog({
        generalId: gid,
        kind: "refused"
      });
      commit(c => ({
        ...c,
        glory: {
          ...(c.glory || {}),
          [gid]: {
            ...gloryOf(c, gid),
            pending: gloryOf(c, gid).pending - 1
          }
        }
      }), {
        text: `${gl.champion} turns away from ${p.name}`,
        revert: {
          kind: "glory",
          generalId: gid,
          before: (campaign.glory || {})[gid]
        }
      });
      return;
    }
    const r = takeGift(gl.gifts.length);
    if (r.doomed) {
      const husk = gl.champion;
      const heir = chaosName();
      setGodsLog({
        generalId: gid,
        kind: "doomed",
        roll: r.roll,
        husk,
        heir,
        had: gl.gifts.length
      });
      commit(c => ({
        ...c,
        glory: {
          ...(c.glory || {}),
          [gid]: {
            champion: heir,
            gifts: [],
            husks: [...gloryOf(c, gid).husks, husk],
            pending: Math.max(0, gloryOf(c, gid).pending - 1)
          }
        }
      }), {
        text: `${husk} is taken by ${p.name} with ${gl.gifts.length} ${p.gifts} on him. ${heir} takes up the march`,
        revert: {
          kind: "glory",
          generalId: gid,
          before: (campaign.glory || {})[gid]
        }
      });
      return;
    }
    setGodsLog({
      generalId: gid,
      kind: "given",
      roll: r.roll,
      had: gl.gifts.length
    });
    commit(c => ({
      ...c,
      glory: {
        ...(c.glory || {}),
        [gid]: {
          ...gloryOf(c, gid),
          gifts: [...gloryOf(c, gid).gifts, {
            note: ""
          }],
          pending: Math.max(0, gloryOf(c, gid).pending - 1)
        }
      }
    }), {
      text: `${gl.champion} takes ${p.gift} — ${gl.gifts.length + 1} now borne`,
      revert: {
        kind: "glory",
        generalId: gid,
        before: (campaign.glory || {})[gid]
      }
    });
  };

  /* What the Gaze of the Gods actually gave him, in the player's own
     words. The app never had that table and does not need it. */
  const noteGift = (gid, i, note) => commit(c => ({
    ...c,
    glory: {
      ...(c.glory || {}),
      [gid]: {
        ...gloryOf(c, gid),
        gifts: gloryOf(c, gid).gifts.map((x, k) => k === i ? {
          ...x,
          note
        } : x)
      }
    }
  }));
  const renameChampion = (gid, name) => {
    const n = (name || "").trim();
    if (!n || n === gloryOf(campaign, gid).champion) return;
    commit(c => ({
      ...c,
      glory: {
        ...(c.glory || {}),
        [gid]: {
          ...gloryOf(c, gid),
          champion: n
        }
      }
    }));
  };

  /* Every tap writes to the shared campaign, because the other player
     is very likely looking at the same battle on their own phone. */
  const liveAdd = (key, ev) => commit(c => {
    const lv = liveOf(c, key);
    return {
      ...c,
      live: {
        ...(c.live || {}),
        [key]: {
          ...lv,
          events: [...lv.events, {
            id: `e-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4)}`,
            round: lv.round,
            ...ev
          }]
        }
      }
    };
  });
  const liveUndo = (key, id) => commit(c => {
    const lv = liveOf(c, key);
    return {
      ...c,
      live: {
        ...(c.live || {}),
        [key]: {
          ...lv,
          events: lv.events.filter(e => e.id !== id)
        }
      }
    };
  });
  const liveRound = (key, n) => commit(c => {
    const lv = liveOf(c, key);
    return {
      ...c,
      live: {
        ...(c.live || {}),
        [key]: {
          ...lv,
          round: Math.max(1, n)
        }
      }
    };
  });

  /* Settling from the live record: the sheet the battle is filed with
     is the sum of what was entered during the game, so there is no
     second tally and nothing to transcribe. */
  const settleLive = (key, b, victorIds, take) => {
    const lv = liveOf(campaign, key);
    const tot = liveTotals(lv, b.generals);
    const sheet = Object.fromEntries(b.generals.map(gid => [gid, {
      slain: tot[gid].slain,
      lost: tot[gid].lost,
      vp: tot[gid].vp,
      warlord: tot[gid].warlord,
      banners: tot[gid].banners,
      challenges: tot[gid].challenges
    }]));
    resolveBattle(key, victorIds, take, sheet);
    commit(c => {
      const next = {
        ...(c.live || {})
      };
      delete next[key];
      return {
        ...c,
        live: next
      };
    });
    setBriefAt(null);
  };

  /* The map is drawn for a PC and the page says so in its viewport.
     The battle is the one thing people will have open on a phone at a
     table, so while it is open the page is handed back to the device
     and taken away again on close. */
  useEffect(() => {
    const m = document.querySelector('meta[name="viewport"]');
    if (!m) return undefined;
    const was = m.getAttribute("content");
    if (briefAt) m.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
    return () => m.setAttribute("content", was);
  }, [briefAt]);

  /* A battle that is settled, or vanishes from under you, should not
     leave the table view open over a map you can no longer act on. */
  useEffect(() => {
    if (briefAt && !battles.some(x => battleKey(x) === briefAt)) setBriefAt(null);
  }, [briefAt, battles]);
  const battleLabel = b => b.region ? territoryName(b.region) : `the road between ${territoryName(b.between[0])} and ${territoryName(b.between[1])}`;

  /* Battles fought before motives existed have none, and there is no
     honest way to work one out after the fact — the position is gone. */
  /* The panel stays open on the result after it is settled, which is
     why the resolved log counts as an open challenge. */
  const challengeOpen = challengeLog || (challengeAt ? (turn.challenges || []).find(c => c.generalId === challengeAt) : null) || null;
  const motiveOf = b => b && b.motive && MOTIVES[b.motive.key] ? MOTIVES[b.motive.key] : null;
  const scenarioOf = b => scenarioFor(b, musterOf(campaign));
  const whyOf = b => motiveWhy(b && b.motive, id => campaign.generals.find(g => g.id === id)?.name || null, territoryName);

  /* Victors hold the field; the beaten fall back. */
  const resolveBattle = (key, victorIds, takeRegion, sheet) => {
    const region = key && !String(key).startsWith("road:") ? key : null;
    const beforeArmies = {
      ...armies
    };
    const beforeEffects = {
      ...(campaign.effects || {})
    };
    const beforeOwnership = {
      ...campaign.ownership
    };
    const beforeStats = [...(campaign.stats || [])];
    const b = battles.find(x => battleKey(x) === key);
    if (!b) return;
    const nextArmies = {
      ...armies
    };
    const nextEffects = {
      ...(campaign.effects || {})
    };
    const retreated = [];

    /* Victors first: a victor finishing an interrupted march decides
       whether the beaten army still has anywhere to fall back to. */
    const order = [...b.generals].sort((x, y) => (victorIds.includes(y) ? 1 : 0) - (victorIds.includes(x) ? 1 : 0));
    for (const gid of order) {
      if (victorIds.includes(gid)) {
        /* Won on the road: the march that was interrupted now goes
           through. Won in a region: already standing in it. */
        if (!b.region) {
          const other = b.generals.find(x => x !== gid);
          nextArmies[gid] = b.home[other]; // the far end — where they were headed
        }
        continue;
      }
      if (!b.region) {
        /* Beaten on the road: back the way it came. But the victor is
           marching into exactly that region — it was their destination —
           so turning back is only possible when the victor is not
           taking it. Otherwise the army is pushed past it, and the
           usual retreat applies from there. */
        const back = b.home[gid];
        const occupied = Object.entries(nextArmies).some(([o, tid]) => o !== gid && tid === back);
        if (!occupied) {
          nextArmies[gid] = back;
          delete nextEffects[gid];
          retreated.push({
            gid,
            to: back,
            tier: "home",
            roll: null
          });
          continue;
        }
        /* Its destination is barred: it was beaten on the way there. */
        const opt = retreatOptions(gid, back, victorIds, [b.home[b.generals.find(x => x !== gid)]]);
        const chosen = opt.options.includes(retreatPick[gid]) ? retreatPick[gid] : opt.options[Math.floor(Math.random() * opt.options.length)];
        nextArmies[gid] = chosen;
        if (opt.penalty) nextEffects[gid] = rollPenalty(opt.penalty, chosen);else delete nextEffects[gid];
        retreated.push({
          gid,
          to: chosen,
          tier: opt.tier,
          roll: opt.penalty ? nextEffects[gid] : null
        });
        continue;
      }
      const opt = retreatOptions(gid, region, victorIds);
      const chosen = opt.options.includes(retreatPick[gid]) ? retreatPick[gid] : opt.options[Math.floor(Math.random() * opt.options.length)];
      nextArmies[gid] = chosen;
      if (opt.penalty) nextEffects[gid] = rollPenalty(opt.penalty, chosen);else delete nextEffects[gid];
      retreated.push({
        gid,
        to: chosen,
        tier: opt.tier,
        roll: opt.penalty ? nextEffects[gid] : null
      });
    }
    const nextOwnership = {
      ...campaign.ownership
    };
    if (takeRegion && victorIds.length === 1 && region) nextOwnership[region] = victorIds[0];

    /* Settling one fight can start another: a victor finishing an
       interrupted march, or a beaten army falling back onto somebody.
       Catch any region that now holds two armies and does not already
       have a battle of its own. */
    const remaining = (campaign.turn?.battles || []).filter(x => battleKey(x) !== key);
    const held = new Set(remaining.filter(x => x.region).map(x => x.region));
    const settled = {};
    for (const [gid, tid] of Object.entries(nextArmies)) (settled[tid] = settled[tid] || []).push(gid);
    const spawned = Object.entries(settled).filter(([tid, gids]) => gids.length > 1 && !held.has(tid)).map(([tid, gids]) => ({
      region: tid,
      generals: gids
    }));
    const names = ids => ids.map(id => campaign.generals.find(g => g.id === id)?.name || "?").join(" and ");

    /* The result as it was played on the table. Kept whole rather than
       folded into running totals, so the leaderboard can be recounted
       and a mistyped battle can be found and fixed. */
    const record = {
      id: `b-${Date.now().toString(36)}`,
      round: campaign.round,
      at: battleLabel(b),
      region: b.region || null,
      victors: [...victorIds],
      lines: Object.fromEntries(b.generals.map(gid => {
        const l = (sheet || {})[gid] || {};
        return [gid, {
          slain: num(l.slain),
          lost: num(l.lost),
          vp: l.vp === "" ? null : num(l.vp),
          warlord: !!l.warlord,
          banners: num(l.banners),
          challenges: num(l.challenges)
        }];
      })),
      note: (battleNote || "").trim() || null
    };

    /* Whether the promise was kept. Read off the same tally that has
       just been filled in, so there is nothing to adjudicate: the
       numbers either say he did it or they say he did not. */
    const nextRoll = {
      ...(campaign.roll || {})
    };
    const rollOutcomes = [];
    for (const gid of b.generals) {
      const gg = campaign.generals.find(x => x.id === gid);
      if (!isHighElf(gg)) continue;
      const r = rollOf(campaign, gid);
      if (!r.declared) continue;
      const won = victorIds.includes(gid);
      /* A debt is owed by anyone in this fight who has beaten this
         general in an earlier one. */
      const repaid = (campaign.stats || []).some(st => (st.victors || []).some(v => v !== gid && b.generals.includes(v)) && st.lines && st.lines[gid]);
      const met = deedMet(r.declared.deed, (sheet || {})[gid], {
        won,
        repaid
      });
      const d = DEEDS.find(x => x.n === r.declared.deed);
      let next = {
        ...r,
        declared: null
      };
      let kind;
      if (met && r.declared.purpose === "redeem" && r.broken.length) {
        const mark = r.broken[r.broken.length - 1];
        next = {
          ...next,
          broken: r.broken.slice(0, -1)
        };
        kind = {
          kind: "redeem",
          deed: d,
          mark
        };
      } else if (met) {
        next = {
          ...next,
          inscribed: [...r.inscribed, d.n]
        };
        kind = {
          kind: "inscribe",
          deed: d
        };
      } else if (r.broken.length >= BROKEN_CAP) {
        kind = {
          kind: "spared",
          deed: d
        };
      } else {
        const mark = 1 + Math.floor(Math.random() * BROKEN_WORDS.length);
        next = {
          ...next,
          broken: [...r.broken, mark]
        };
        kind = {
          kind: "broken",
          deed: d,
          mark
        };
      }
      nextRoll[gid] = next;
      rollOutcomes.push({
        generalId: gid,
        name: r.name,
        ...kind
      });
    }

    /* Single combats won where the gods could see them. The offer
       stands until it is answered, so a champion who fought three
       challenges has three decisions waiting for him. */
    const nextGlory = {
      ...(campaign.glory || {})
    };
    for (const gid of b.generals) {
      const gg = campaign.generals.find(x => x.id === gid);
      if (!isChaos(gg)) continue;
      const won = num(((sheet || {})[gid] || {}).challenges);
      if (!won) continue;
      const gl = gloryOf(campaign, gid);
      nextGlory[gid] = {
        ...gl,
        champion: gl.champion || chaosName(),
        pending: gl.pending + won
      };
    }

    /* An Orc gets bigger by fighting. Losing still counts — it was
       still a scrap — but winning counts for more. */
    const nextWaaagh = {
      ...(campaign.waaagh || {})
    };
    for (const gid of b.generals) {
      const gg = campaign.generals.find(x => x.id === gid);
      if (!isGreenskin(gg)) continue;
      const w = waaaghOf(campaign, gid);
      nextWaaagh[gid] = {
        ...w,
        boss: w.boss || orcName(),
        size: Math.min(WAAAGH_MAX, w.size + (victorIds.includes(gid) ? 2 : 1)),
        restless: 0
      };
    }
    commit(c => ({
      ...c,
      armies: nextArmies,
      effects: nextEffects,
      ownership: nextOwnership,
      waaagh: nextWaaagh,
      roll: nextRoll,
      glory: nextGlory,
      stats: [...(c.stats || []), record],
      turn: {
        ...(c.turn || turn),
        battles: [...(c.turn?.battles || []).filter(x => battleKey(x) !== key), ...spawned]
      }
    }), {
      text: `Battle at ${battleLabel(b)} — ${names(victorIds) || "no one"} holds the field${retreated.length ? `; ${retreated.map(r => {
        const nm = campaign.generals.find(g => g.id === r.gid)?.name;
        if (r.tier === "home") return `${nm} turns back to ${territoryName(r.to)}`;
        if (r.tier === "stand") return `${nm} is pinned in ${battleLabel(b)} (${r.roll.title})`;
        return `${nm} falls back to ${territoryName(r.to)}${r.roll ? ` through hostile country (${r.roll.title})` : ""}`;
      }).join(", ")}` : ""}${takeRegion && victorIds.length === 1 && region ? `, and takes the territory` : ""}${spawned.length ? `; fighting breaks out in ${spawned.map(x => territoryName(x.region)).join(" and ")}` : ""}. ${b.generals.map(gid => {
        const l = record.lines[gid];
        const nm = campaign.generals.find(g => g.id === gid)?.name || "?";
        return `${nm} ${l.slain} slain / ${l.lost} lost${l.vp !== null ? `, ${l.vp} VP` : ""}${l.warlord ? ", general felled" : ""}${l.banners ? `, ${l.banners} banner${l.banners === 1 ? "" : "s"} taken` : ""}`;
      }).join("; ")}${record.note ? `. ${record.note}` : ""}${rollOutcomes.length ? `. ${rollOutcomes.map(o => o.kind === "inscribe" ? `${o.name} makes good on “${o.deed.name}” — a Glorious Honour` : o.kind === "redeem" ? `${o.name} makes good on “${o.deed.name}”, and ${BROKEN_WORDS[o.mark - 1].name} is struck from the Roll` : o.kind === "spared" ? `${o.name} fails “${o.deed.name}”, and there is nothing left for the Roll to say about him` : `${o.name} fails “${o.deed.name}”: ${BROKEN_WORDS[o.mark - 1].name}`).join("; ")}` : ""}`,
      revert: {
        kind: "state",
        armies: beforeArmies,
        effects: beforeEffects,
        ownership: beforeOwnership,
        stats: beforeStats,
        waaagh: campaign.waaagh || {},
        roll: campaign.roll || {},
        glory: campaign.glory || {}
      }
    });
  };
  const endRound = () => commit(c => ({
    ...c,
    round: c.round + 1,
    turn: {
      running: true,
      index: 0,
      orders: {},
      reveal: null,
      battles: [],
      claims: {}
    }
  }), {
    text: `Round ${campaign.round + 1} begins`,
    revert: null
  });
  const saveHeraldry = async next => {
    setHeraldry(next);
    try {
      await window.storage.set(HERALDRY_KEY, JSON.stringify(next), true);
      setHeraldryNote("Heraldry shared with the group.");
    } catch {
      setHeraldryNote("Too large to share — showing on this device only. Try an image under 200 KB.");
    }
  };
  const pickHeraldry = (generalId, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setHeraldryNote("That isn't an image file.");
    const reader = new FileReader();
    reader.onload = () => saveHeraldry({
      ...heraldry,
      [generalId]: reader.result
    });
    reader.onerror = () => setHeraldryNote("Couldn't read that file.");
    reader.readAsDataURL(file);
  };
  const clearHeraldry = generalId => {
    const next = {
      ...heraldry
    };
    delete next[generalId];
    saveHeraldry(next);
  };
  const setRouteBow = (id, bow) => {
    const before = routes;
    const r = routes.find(x => x.id === id);
    if (!r) return;
    commit(c => ({
      ...c,
      routes: (c.routes || []).map(x => x.id === id ? {
        ...x,
        bow
      } : x)
    }), {
      text: bow === null ? `${territoryName(r.a)} to ${territoryName(r.b)} back to an automatic curve` : `${territoryName(r.a)} to ${territoryName(r.b)} curve set by hand`,
      revert: {
        kind: "routes",
        before
      }
    });
  };
  const pickForRoute = id => {
    setSelectedRoute(null);
    if (!routePick) return setRoutePick(id);
    if (routePick === id) return setRoutePick(null);
    addRoute(routePick, id);
    setRoutePick(null);
  };
  const handleTerritoryClick = id => {
    if (movedRef.current) {
      movedRef.current = false;
      return;
    } // released from a pan
    if (editing) return setSelected(id);
    if (routing) return pickForRoute(id);
    if (armySel) return attemptMarch(armySel, id);

    /* A region with an army in it opens that army. Tapping the small
       shield was the only way before, which is a poor target and not
       the thing the eye goes to. Whoever's turn it is comes first, so
       picking a contested region picks the army that can act. */
    const here = Object.entries(armies).filter(([, tid]) => tid === id).map(([gid]) => gid);
    if (here.length) {
      const pick = here.find(gid => canOrderFor(gid)) || here[0];
      setClaiming(null);
      setSelectedRoute(null);
      setMarchNote("");
      return setArmySel(pick);
    }

    /* Handing a region to a general is a correction to the board, not
       a move in the game — the host's to make. Everyone else gets the
       name and holder from the plaque already. */
    if (!isHost) return;
    setClaiming(id);
  };

  /* ---- border editor actions ---- */
  /* Screen pixels to map units. Reads the live viewBox, so it stays
     correct at any zoom — without this, editing borders while zoomed in
     would drop every point in the wrong place. */
  const toVB = e => {
    const r = svgRef.current.getBoundingClientRect();
    return [Math.round(pan[0] + (e.clientX - r.left) / r.width * viewW), Math.round(pan[1] + (e.clientY - r.top) / r.height * viewH)];
  };
  const onSvgClick = e => {
    if (movedRef.current) {
      movedRef.current = false;
      return;
    } // that was a pan, not a click
    if (splitting) {
      const next = [...splitting, toVB(e)];
      if (next.length === 2) doSplit(next[0], next[1]);else setSplitting(next);
      return;
    }
    if (!drawing) {
      if (selectedRoute) setSelectedRoute(null);
      return;
    }
    setDrawing([...drawing, toVB(e)]);
  };
  const doSplit = (a, b) => {
    setSplitting(null);
    const orig = territories.find(t => t.id === selected);
    if (!orig) return;
    const [left, right] = splitPolygon(orig.points, a, b);
    if (left.length < 3 || right.length < 3) {
      setSplitNote("That line missed the territory — draw it right across.");
      return;
    }
    setSplitNote("");

    // Subdividing groups the halves under the original name.
    const group = orig.group || orig.name;
    let n = 2;
    while (territories.some(t => t.name === `${orig.name} ${n}`)) n += 1;
    const index = territories.findIndex(t => t.id === orig.id);
    const idA = `t-${Date.now().toString(36)}a`;
    const idB = `t-${Date.now().toString(36)}b`;
    const owner = campaign.ownership[orig.id] || null;
    const a1 = {
      id: idA,
      name: orig.name,
      group,
      realm: orig.realm,
      fs: orig.fs,
      points: left
    };
    const b1 = {
      id: idB,
      name: `${orig.name} ${n}`,
      group,
      realm: orig.realm,
      fs: orig.fs,
      points: right
    };
    commit(c => {
      const list = [...(c.territories || BUILTIN)];
      list.splice(index, 1, a1, b1);
      const ownership = {
        ...c.ownership
      };
      delete ownership[orig.id];
      if (owner) {
        ownership[idA] = owner;
        ownership[idB] = owner;
      }
      return {
        ...c,
        territories: list,
        ownership
      };
    }, {
      text: `${orig.name} split into two`,
      revert: {
        kind: "split",
        index,
        before: orig,
        newIds: [idA, idB],
        owner
      }
    });
    setSelected(idB);
  };
  const finishShape = () => {
    if (!drawing || drawing.length < 3) return;
    setPending(drawing);
    setPendingName("");
    setDrawing(null);
  };
  const saveShape = () => {
    if (!pending) return;
    const name = pendingName.trim() || "Unnamed territory";
    const id = `t-${Date.now().toString(36)}`;
    const t = {
      id,
      name,
      realm: "Drawn",
      points: pending
    };
    commit(c => ({
      ...c,
      territories: [...(c.territories || BUILTIN), t]
    }), {
      text: `${name} drawn onto the map`,
      revert: {
        kind: "territory",
        id,
        index: territories.length,
        before: null
      }
    });
    setPending(null);
    setPendingName("");
    setSelected(id);
  };
  const patchTerritory = (id, patch, text) => {
    const index = territories.findIndex(t => t.id === id);
    const before = territories[index];
    if (!before) return;
    commit(c => ({
      ...c,
      territories: (c.territories || BUILTIN).map(t => t.id === id ? {
        ...t,
        ...patch
      } : t)
    }), text ? {
      text,
      revert: {
        kind: "territory",
        id,
        index,
        before
      }
    } : undefined);
  };
  const deleteTerritory = id => {
    const index = territories.findIndex(t => t.id === id);
    const before = territories[index];
    if (!before) return;
    commit(c => {
      const ownership = {
        ...c.ownership
      };
      delete ownership[id];
      return {
        ...c,
        territories: (c.territories || BUILTIN).filter(t => t.id !== id),
        ownership
      };
    }, {
      text: `${before.name} removed from the map`,
      revert: {
        kind: "territory",
        id,
        index,
        before,
        owner: campaign.ownership[id] || null
      }
    });
    setSelected(null);
  };
  const wipeTerritories = () => {
    setWipeAll(false);
    if (!territories.length) return;
    const before = territories;
    const beforeStats = campaign.stats || [];
    commit(c => ({
      ...c,
      territories: [],
      ownership: {},
      stats: []
    }), {
      text: `All ${before.length} provinces removed — starting a fresh trace`,
      revert: {
        kind: "territories",
        before,
        ownership: campaign.ownership,
        stats: beforeStats
      }
    });
    setSelected(null);
  };

  /* --- dragging the map itself ---------------------------------------
     Zoomed in, a drag pans the view. At full width, where the map is
     taller than the window and there is nothing to pan, the same drag
     scrolls the page instead — so grabbing the map and pulling always
     does what it looks like it should. Never while editing, so it
     cannot steal a click from claiming a region or moving an army. */
  const onPointerDown = e => {
    if (editing || routing || drawing || splitting || dragIdx !== null || bowDrag) return;
    if (zoom === 1) {
      if (!flow) return;
      panDrag.current = {
        x: e.clientX,
        y: e.clientY,
        scroll: window.scrollY,
        page: true
      };
    } else {
      panDrag.current = {
        x: e.clientX,
        y: e.clientY,
        pan
      };
    }
    movedRef.current = false;
  };
  const onPointerMoveMap = e => {
    if (panDrag.current) {
      if (panDrag.current.page) {
        const dy = e.clientY - panDrag.current.y;
        if (Math.abs(dy) > 2 || Math.abs(e.clientX - panDrag.current.x) > 2) movedRef.current = true;
        window.scrollTo({
          top: Math.max(0, panDrag.current.scroll - dy)
        });
        return;
      }
      const r = svgRef.current.getBoundingClientRect();
      const dx = (e.clientX - panDrag.current.x) / r.width * viewW;
      const dy = (e.clientY - panDrag.current.y) / r.height * viewH;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) movedRef.current = true;
      setPan(clampPan([panDrag.current.pan[0] - dx, panDrag.current.pan[1] - dy]));
      return;
    }
    onPointerMove(e);
  };
  const onPointerUpMap = () => {
    panDrag.current = null;
    endDrag();
  };

  /* dragging a vertex */
  const onPointerMove = e => {
    if (bowDrag) {
      const g = routeGeom[bowDrag.id];
      if (!g) return;
      const p = toVB(e);
      const offset = (p[0] - g.mid[0]) * g.normal[0] + (p[1] - g.mid[1]) * g.normal[1];
      setBowDrag({
        ...bowDrag,
        offset: Math.max(-600, Math.min(600, offset))
      });
      return;
    }
    if (dragIdx === null || !selectedT) return;
    const pts = [...(dragPts || selectedT.points)];
    pts[dragIdx] = toVB(e);
    setDragPts(pts);
  };
  const endDrag = () => {
    if (bowDrag) {
      setRouteBow(bowDrag.id, Math.round(bowDrag.offset));
      setBowDrag(null);
      return;
    }
    if (dragIdx !== null && dragPts && selectedT) {
      patchTerritory(selectedT.id, {
        points: dragPts
      }, `${selectedT.name} reshaped`);
    }
    setDragIdx(null);
    setDragPts(null);
  };
  const dropPoint = i => {
    if (!selectedT || selectedT.points.length <= 3) return;
    patchTerritory(selectedT.id, {
      points: selectedT.points.filter((_, k) => k !== i)
    }, `${selectedT.name} reshaped`);
  };

  /* The retreat takes the least bad option available. Where a tier offers
     several regions, one is drawn at random — settled here so the battle
     window shows the actual destination before you confirm. */
  useEffect(() => {
    if (!battleAt || victors.length === 0) return;
    const b = battles.find(x => battleKey(x) === battleAt);
    if (!b) return;
    const picks = {};
    for (const gid of b.generals) {
      if (victors.includes(gid)) continue;
      const opt = b.region ? retreatOptions(gid, b.region, victors) : retreatOptions(gid, b.home[gid], victors, [b.home[b.generals.find(x => x !== gid)]]);
      picks[gid] = opt.options[Math.floor(Math.random() * opt.options.length)];
    }
    setRetreatPick(picks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battleAt, victors.join(",")]);

  /* Escape cancels a trace */
  useEffect(() => {
    const onKey = e => {
      if (e.key !== "Escape") return;
      if (march) setMarch(null);else if (matchups) setMatchups(null);else if (panelOpen) setPanelOpen(false);else if (armySel) {
        setArmySel(null);
        setMarchNote("");
      } else if (claiming) setClaiming(null);else if (selectedRoute) setSelectedRoute(null);else if (routePick) setRoutePick(null);else if (splitting) setSplitting(null);else if (drawing) setDrawing(null);else if (pending) setPending(null);else setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawing, pending, splitting, claiming, routePick, selectedRoute, armySel, march, panelOpen, matchups]);

  /* ---- backdrop ---- */
  const saveBackdrop = async next => {
    setBackdrop(next);
    try {
      // stored as null rather than deleted, so "remove" survives a reload
      await window.storage.set(IMG_KEY, JSON.stringify(next), true);
      setImgNote(next ? "Backdrop shared with the group." : "");
    } catch {
      setImgNote("Too large to share — showing on this device only. Try an image under 2 MB.");
    }
  };
  const pickImage = file => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setImgNote("That isn't an image file.");
    setImgNote("Reading image…");
    const reader = new FileReader();
    reader.onload = () => saveBackdrop({
      src: reader.result,
      x: 0,
      y: 0,
      scale: 1,
      opacity: 1
    });
    reader.onerror = () => setImgNote("Couldn't read that file.");
    reader.readAsDataURL(file);
  };
  const adjust = (field, value) => backdrop && saveBackdrop({
    ...backdrop,
    [field]: value
  });
  const editGeneral = (id, field, value) => commit(c => ({
    ...c,
    generals: c.generals.map(g => g.id === id ? {
      ...g,
      [field]: value
    } : g)
  }));

  /* ---- undo ---- */
  const undo = entry => {
    if (!entry.revert || entry.undone) return;
    commit(c => {
      const marked = {
        ...c,
        log: c.log.map(e => e.id === entry.id ? {
          ...e,
          undone: true
        } : e)
      };
      const r = entry.revert;
      if (r.kind === "round") return {
        ...marked,
        round: r.value
      };
      if (r.kind === "muster") return {
        ...marked,
        muster: r.value
      };
      if (r.kind === "retinue") return {
        ...marked,
        retinue: {
          ...(marked.retinue || {}),
          [r.generalId]: r.before
        }
      };
      if (r.kind === "waaagh") return {
        ...marked,
        waaagh: {
          ...(marked.waaagh || {}),
          [r.generalId]: r.before
        }
      };
      if (r.kind === "roll") return {
        ...marked,
        roll: {
          ...(marked.roll || {}),
          [r.generalId]: r.before
        }
      };
      if (r.kind === "glory") return {
        ...marked,
        glory: {
          ...(marked.glory || {}),
          [r.generalId]: r.before
        }
      };

      /* A state revert names only the parts it changed; anything it
         leaves out is left alone. */
      if (r.kind === "state") return {
        ...marked,
        armies: r.armies !== undefined ? r.armies : marked.armies,
        effects: r.effects !== undefined ? r.effects : marked.effects,
        ownership: r.ownership !== undefined ? r.ownership : marked.ownership,
        stats: r.stats !== undefined ? r.stats : marked.stats,
        idle: r.idle !== undefined ? r.idle : marked.idle,
        capitals: r.capitals !== undefined ? r.capitals : marked.capitals,
        favour: r.favour !== undefined ? r.favour : marked.favour,
        waaagh: r.waaagh !== undefined ? r.waaagh : marked.waaagh
      };
      if (r.kind === "armies") return {
        ...marked,
        armies: r.before,
        effects: r.beforeEffects || {}
      };
      if (r.kind === "routes") return {
        ...marked,
        routes: r.before
      };
      if (r.kind === "capital") return {
        ...marked,
        capitals: {
          ...(marked.capitals || {}),
          [r.generalId]: r.before
        }
      };
      if (r.kind === "territories") return {
        ...marked,
        territories: r.before,
        ownership: r.ownership || {},
        stats: r.stats !== undefined ? r.stats : marked.stats
      };
      if (r.kind === "split") {
        const list = (marked.territories || BUILTIN).filter(t => !r.newIds.includes(t.id));
        list.splice(Math.min(r.index, list.length), 0, r.before);
        const ownership = {
          ...marked.ownership
        };
        for (const id of r.newIds) delete ownership[id];
        if (r.owner) ownership[r.before.id] = r.owner;
        return {
          ...marked,
          territories: list,
          ownership
        };
      }
      if (r.kind === "territory") {
        const list = [...(marked.territories || BUILTIN)];
        const at = list.findIndex(t => t.id === r.id);
        if (r.before === null) {
          if (at >= 0) list.splice(at, 1);
        } else if (at >= 0) {
          list[at] = r.before;
        } else {
          list.splice(Math.min(r.index, list.length), 0, r.before);
        }
        const ownership = {
          ...marked.ownership
        };
        if (r.owner) ownership[r.id] = r.owner;
        return {
          ...marked,
          territories: list,
          ownership
        };
      }
      let generals = marked.generals;
      if (r.kind === "general" && !generals.some(x => x.id === r.general.id)) {
        generals = [...generals];
        generals.splice(Math.min(r.index, generals.length), 0, r.general);
      }
      const ownership = {
        ...marked.ownership
      };
      for (const [tid, owner] of Object.entries(r.patch || {})) {
        if (owner) ownership[tid] = owner;else delete ownership[tid];
      }
      return {
        ...marked,
        generals,
        ownership
      };
    }, {
      text: `Undone: ${entry.text}`,
      revert: null
    });
  };

  /* ---- derived ---- */
  const colorOf = tid => campaign.generals.find(g => g.id === campaign.ownership[tid])?.color || INK.land;
  const countFor = gid => Object.values(campaign.ownership).filter(v => v === gid).length;
  const unclaimed = territories.length - Object.keys(campaign.ownership).length;

  /* The leaderboard, recounted from the battle records every time
     rather than kept as running totals — so correcting one battle
     corrects the table. */
  const standings = useMemo(() => {
    const rows = campaign.generals.map(g => ({
      id: g.id,
      name: g.name,
      color: g.color,
      faction: g.faction,
      regions: Object.values(campaign.ownership).filter(v => v === g.id).length,
      fought: 0,
      won: 0,
      slain: 0,
      lost: 0,
      vp: 0,
      warlords: 0,
      banners: 0
    }));
    const by = Object.fromEntries(rows.map(r => [r.id, r]));
    for (const rec of campaign.stats || []) {
      for (const [gid, l] of Object.entries(rec.lines || {})) {
        const r = by[gid];
        if (!r) continue;
        r.fought += 1;
        if ((rec.victors || []).includes(gid)) r.won += 1;
        r.slain += l.slain || 0;
        r.lost += l.lost || 0;
        r.vp += l.vp || 0;
        r.banners += l.banners || 0;
      }
      /* A felled general is a mark against the army that lost them,
         and credit to whoever held the field. */
      for (const [gid, l] of Object.entries(rec.lines || {})) {
        if (!l.warlord) continue;
        for (const v of rec.victors || []) if (v !== gid && by[v]) by[v].warlords += 1;
      }
    }
    rows.forEach(r => {
      r.ratio = r.lost > 0 ? r.slain / r.lost : r.slain > 0 ? Infinity : 0;
    });
    return rows;
  }, [campaign.generals, campaign.ownership, campaign.stats]);
  const selRoute = routes.find(r => r.id === selectedRoute) || null;
  const selRouteGeom = selRoute ? routeGeom[selRoute.id] || null : null;
  const crossingRoutes = routes.filter(r => routeGeom[r.id] && !routeGeom[r.id].clean);
  const shortOfRoutes = territories.filter(t => routeCount(t.id) < 2);
  const overRoutes = territories.filter(t => routeCount(t.id) > 3);
  const activeId = editing ? selected || hover : hover;
  const activeT = territories.find(t => t.id === activeId) || null;

  /* Map units to a percentage across the frame. Follows the zoom, so a
     panel still points at its region when zoomed in. */
  const onScreen = (p, padX = 18, padY = 22) => [Math.min(Math.max((p[0] - pan[0]) / viewW * 100, padX), 100 - padX), Math.min(Math.max((p[1] - pan[1]) / viewH * 100, padY), 100 - padY)];
  const claimingT = !editing && !routing && !armySel && !march ? territories.find(t => t.id === claiming) || null : null;
  const claimPos = claimingT ? onScreen(centroid(claimingT.points), 18, 22) : [50, 50];

  /* On a phone every panel becomes a sheet pinned to the bottom of the
     viewport; on a larger screen it keeps its place on the map. */
  /* This map is built for a PC. Overlays float over it; there is no
     phone layout to fall back to. */
  const sheet = desktop => desktop;
  const overlayBusy = !!(armySel || claiming || march || battleAt);
  const statusLine = status === "loading" ? "Loading campaign…" : status === "saving" ? "Saving…" : status === "offline" ? "" : loadedSaved === false ? "No saved campaign here — this is the starter map. Restore a backup to bring yours in." : "";
  const footHint = march ? `Confirm the march to ${territoryName(march.to)}, or cancel to choose again.` : armySel ? marchNote || (armies[armySel] ? `${campaign.generals.find(g => g.id === armySel)?.name}'s army selected — march it, hold, or claim the ground it stands on. Escape to close.` : `${campaign.generals.find(g => g.id === armySel)?.name}'s army isn't on the map. Click any region to place it.`) : routing ? routePick ? `${territoryName(routePick)} picked — tap the territory it connects to.` : "Tap two territories to link them. The number on each is how many routes it has." : selRoute ? `${ROUTE_STYLES[selRoute.kind].label}: ${territoryName(selRoute.a)} to ${territoryName(selRoute.b)}. Escape to deselect.` : splitting ? splitting.length === 0 ? "Tap where the cut starts — just outside the territory." : "Now tap the far side. The line runs straight between the two." : drawing ? `Tap to drop corners — ${drawing.length} placed. Three or more, then Finish. Escape cancels.` : pending ? "Give the territory a name in the panel, then save it." : editing ? selectedT ? `${selectedT.name} — drag a corner to reshape, double-tap one to remove it.` : "Tap a territory to reshape or rename it, or start a new one." : hover ? `${territoryName(hover)} — held by ${nameOf(campaign.ownership[hover])}` : isHost ? "Tap a territory, then choose who holds it." : turn.running ? "Click an army to see where it could march. Yours moves on your turn." : `Waiting for Grand Duke ${hostName} to set the board and start the round.`;
  return _jsx("div", {
    className: "w-full p-2 md:p-3",
    style: {
      backgroundColor: INK.night,
      color: INK.paper,
      ...sans,
      /* Fills the window on a desktop and never scrolls the page:
         the map takes the room that is left and each panel scrolls
         inside itself. A phone goes back to an ordinary tall page. */
      height: flow ? "auto" : "100dvh",
      minHeight: flow ? undefined : "100%",
      overflow: flow ? "visible" : "hidden"
    },
    children: _jsxs("div", {
      className: "flex flex-col lg:flex-row gap-4 mx-auto",
      style: {
        height: flow ? "auto" : "100%",
        maxWidth: 1800
      },
      children: [_jsxs("div", {
        className: "flex-1 min-w-0 flex flex-col",
        style: {
          minHeight: 0
        },
        children: [_jsxs("div", {
          className: "flex items-center gap-x-3 gap-y-1 mb-1.5 flex-wrap",
          children: [_jsx("input", {
            value: campaign.title,
            onChange: e => commit(c => ({
              ...c,
              title: e.target.value
            })),
            className: "bg-transparent border-none outline-none shrink-0",
            style: {
              ...serif,
              fontSize: "1.15rem",
              color: INK.paper,
              width: "23ch",
              maxWidth: "min(38%, 100%)",
              minWidth: 0,
              flex: "1 1 auto"
            },
            "aria-label": "Campaign name"
          }), _jsx("p", {
            className: "text-xs flex-1 min-w-0 truncate",
            style: {
              color: INK.muted
            },
            children: statusLine
          }), _jsxs("button", {
            onClick: () => {
              const next = window.prompt("Campaign code — everyone who types the same code plays the same campaign.", campaignCode());
              if (next && next.trim().toLowerCase() !== campaignCode()) setCampaignCode(next);
            },
            title: shared ? "Shared with everyone using this code" : "Not shared — this screen only",
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: {
              ...ghost,
              color: shared ? INK.accent : INK.muted
            },
            children: [_jsxs("span", {
              style: {
                opacity: 0.7
              },
              children: [shared ? "shared" : "local", " ·"]
            }), " ", campaignCode()]
          }), _jsx("button", {
            onClick: () => setMuted(sfx.toggleMute()),
            "aria-label": muted ? "Turn sound on" : "Turn sound off",
            title: muted ? "Turn sound on" : "Turn sound off",
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: ghost,
            children: muted ? "♪ off" : "♪ on"
          }), meLoaded && !me && _jsx("button", {
            onClick: () => {
              setSkipMe(false);
              setShowCampaign(true);
            },
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: {
              backgroundColor: INK.accent,
              color: INK.night,
              border: "none",
              cursor: "pointer"
            },
            children: "Pick your general"
          }), _jsx("button", {
            onClick: () => setRulesOpen(true),
            "aria-label": "How the campaign works",
            title: "How the campaign works",
            className: "text-xs rounded shrink-0",
            style: {
              ...ghost,
              color: INK.accent,
              width: 30,
              height: 30,
              borderRadius: 999,
              lineHeight: 1,
              padding: 0,
              ...serif,
              fontSize: 14
            },
            children: "i"
          }), !!me && _jsx("button", {
            onClick: () => setBuilderFor(me),
            "aria-label": "List builder",
            title: "Write your muster list",
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: {
              ...ghost,
              color: builderFor ? INK.accent : INK.muted
            },
            children: "▤ list builder"
          }), isHost && _jsx("button", {
            onClick: () => setPanelOpen(v => !v),
            "aria-label": "Generals and armies",
            title: "Generals, armies and admin",
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: {
              ...ghost,
              color: panelOpen ? INK.accent : INK.muted
            },
            children: "☰ generals"
          }), _jsx("button", {
            onClick: () => setFitMap(v => !v),
            "aria-label": fitMap ? "Show the map full width" : "Fit the whole map on screen",
            title: fitMap ? "Full width — bigger map, the page scrolls" : "Fit the whole map on one screen",
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: {
              ...ghost,
              color: fitMap ? INK.accent : INK.muted
            },
            children: fitMap ? "▣ whole map" : "▭ full width"
          }), _jsx("button", {
            onClick: async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();
              } catch {
                // refused, or not supported — the button simply does nothing
              }
            },
            "aria-label": isFull ? "Leave full screen" : "Fill the screen",
            title: isFull ? "Leave full screen" : "Fill the screen",
            className: "text-xs rounded px-2 py-1.5 shrink-0",
            style: {
              ...ghost,
              color: isFull ? INK.accent : INK.muted
            },
            children: isFull ? "⤡ exit" : "⤢ full screen"
          })]
        }), _jsxs("div", {
          className: "rounded overflow-hidden relative",
          style: {
            border: `1px solid ${editing ? INK.accent : INK.rule}`,
            /* On a desktop the map takes whatever height is left over,
               so the whole campaign fits the window with no scrolling.
               The frame keeps the map's own proportions and sits in the
               middle, rather than being a wide box with the map adrift
               in the centre of it. */
            flex: flow ? undefined : "1 1 auto",
            minHeight: 0,
            display: "flex",
            aspectRatio: flow ? undefined : `${VB_W} / ${VB_H}`,
            maxWidth: "100%",
            margin: flow ? undefined : "0 auto"
          },
          children: [_jsxs("svg", {
            ref: svgRef,
            viewBox: `${pan[0]} ${pan[1]} ${viewW} ${viewH}`,
            className: "block",
            style: {
              width: "100%",
              height: flow ? "auto" : "100%",
              cursor: drawing ? "crosshair" : panDrag.current ? "grabbing" : (zoom > 1 || flow) && !editing && !routing ? "grab" : "default",
              touchAction: dragIdx !== null || zoom > 1 ? "none" : "auto"
            },
            onClick: onSvgClick,
            onPointerDown: onPointerDown,
            onPointerMove: onPointerMoveMap,
            onPointerUp: onPointerUpMap,
            onPointerCancel: onPointerUpMap,
            onPointerLeave: onPointerUpMap,
            role: "img",
            "aria-label": "Campaign map of the Old World",
            children: [_jsx("rect", {
              x: "0",
              y: "0",
              width: VB_W,
              height: VB_H,
              fill: backdrop ? INK.night : INK.sea
            }), backdrop && _jsx("image", {
              href: backdrop.src,
              x: backdrop.x,
              y: backdrop.y,
              width: VB_W * backdrop.scale,
              height: VB_H * backdrop.scale,
              opacity: backdrop.opacity,
              preserveAspectRatio: "xMidYMid meet",
              pointerEvents: "none"
            }), !backdrop && _jsxs(_Fragment, {
              children: [_jsx("text", {
                x: "720",
                y: "520",
                textAnchor: "middle",
                fill: INK.seaLine,
                style: {
                  ...serif,
                  fontSize: 30,
                  fontStyle: "italic",
                  letterSpacing: "0.16em"
                },
                children: "Sea of Claws"
              }), _jsx("text", {
                x: "330",
                y: "900",
                textAnchor: "middle",
                fill: INK.seaLine,
                style: {
                  ...serif,
                  fontSize: 28,
                  fontStyle: "italic",
                  letterSpacing: "0.16em"
                },
                children: "The Great Ocean"
              }), _jsx("text", {
                x: "1420",
                y: "1240",
                textAnchor: "middle",
                fill: INK.seaLine,
                style: {
                  ...serif,
                  fontSize: 28,
                  fontStyle: "italic",
                  letterSpacing: "0.16em"
                },
                children: "The Black Gulf"
              })]
            }), backdrop && territories.map(t => _jsx("path", {
              d: toPath(dragPts && selected === t.id ? dragPts : t.points),
              fill: "none",
              stroke: "#f2ead6",
              strokeOpacity: "0.38",
              strokeWidth: u(5),
              strokeLinejoin: "round",
              pointerEvents: "none"
            }, `edge-${t.id}`)), territories.map(t => {
              const pts = dragPts && selected === t.id ? dragPts : t.points;
              const isHover = hover === t.id;
              const isSel = editing && selected === t.id;
              const isReach = reachable.includes(t.id);
              const owned = !!campaign.ownership[t.id];
              const fillOpacity = editing ? owned ? 0.45 : 0.16 : backdrop ? owned ? 0.5 : 0 : owned ? 0.92 : 1;
              return _jsx("path", {
                d: toPath(pts),
                fill: colorOf(t.id),
                fillOpacity: fillOpacity,
                pointerEvents: drawing || splitting ? "none" : "all",
                stroke: isSel ? INK.accent : isReach ? "#8fd18a" : isHover ? INK.paper : INK.stroke,
                strokeWidth: u(isSel ? 5 : isReach ? 6 : isHover ? 4.5 : 2.6),
                strokeDasharray: isReach ? `${u(20)} ${u(12)}` : undefined,
                strokeOpacity: backdrop && !isHover && !isSel && !isReach ? 0.7 : 1,
                strokeLinejoin: "round",
                tabIndex: 0,
                role: "button",
                "aria-label": `${t.name}, held by ${nameOf(campaign.ownership[t.id])}`,
                style: {
                  cursor: "pointer",
                  outline: "none"
                },
                onClick: () => handleTerritoryClick(t.id),
                onKeyDown: e => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    editing ? setSelected(t.id) : handleTerritoryClick(t.id);
                  }
                },
                onMouseEnter: () => setHover(t.id),
                onMouseLeave: () => setHover(h => h === t.id ? null : h),
                onFocus: () => setHover(t.id),
                onBlur: () => setHover(h => h === t.id ? null : h)
              }, t.id);
            }), Object.entries(campaign.capitals || {}).map(([gid, tid]) => {
              const g = campaign.generals.find(x => x.id === gid);
              const c = cent[tid];
              if (!g || !c) return null;
              /* Lifted clear of the region label and any shields. */
              return _jsx(Keep, {
                uid: `cap-${gid}`,
                x: c[0] + u(26),
                y: c[1] - u(20),
                w: u(26),
                color: g.color,
                heraldry: heraldry[gid],
                initial: g.name.trim().charAt(0).toUpperCase()
              }, `cap-${gid}`);
            }), supplyTrail.edges.length > 0 && _jsxs("g", {
              pointerEvents: "none",
              children: [supplyTrail.edges.map(([a2, b2], i) => {
                const A = cent[a2];
                const B = cent[b2];
                if (!A || !B) return null;
                return _jsx("line", {
                  x1: A[0],
                  y1: A[1],
                  x2: B[0],
                  y2: B[1],
                  stroke: supplyTrail.color,
                  strokeWidth: u(4),
                  strokeOpacity: "0.75",
                  strokeLinecap: "round",
                  strokeDasharray: `${u(2)} ${u(9)}`
                }, `sup-${i}`);
              }), supplyTrail.nodes.map(id => {
                const C = cent[id];
                if (!C) return null;
                return _jsx("circle", {
                  cx: C[0],
                  cy: C[1],
                  r: u(4),
                  fill: supplyTrail.color,
                  fillOpacity: "0.85",
                  stroke: INK.night,
                  strokeWidth: u(1.2)
                }, `supn-${id}`);
              })]
            }), visibleRoutes.map(r => {
              const A = cent[r.a];
              const B = cent[r.b];
              if (!A || !B) return null;
              const st = ROUTE_STYLES[r.kind] || ROUTE_STYLES.land;
              const geom = bowDrag && bowDrag.id === r.id ? routeCurve(A, B, obstacles.filter(o => o.id !== r.a && o.id !== r.b), territories.find(t => t.id === r.a)?.points, territories.find(t => t.id === r.b)?.points, endStyle, bowDrag.offset) : routeGeom[r.id];
              if (!geom) return null;
              const {
                d,
                apex
              } = geom;
              const isSel = selectedRoute === r.id;
              const isHov = hoverRoute === r.id && !isSel;
              return _jsxs("g", {
                children: [_jsx("path", {
                  d: d,
                  fill: "none",
                  stroke: "transparent",
                  strokeWidth: u(routing ? 30 : 18),
                  pointerEvents: "stroke",
                  style: {
                    cursor: "pointer"
                  },
                  onClick: e => {
                    e.stopPropagation();
                    if (armySel && armies[armySel] && (r.a === armies[armySel] || r.b === armies[armySel])) {
                      attemptMarch(armySel, r.a === armies[armySel] ? r.b : r.a);
                      return;
                    }
                    setRoutePick(null);
                    setClaiming(null);
                    setSelectedRoute(r.id === selectedRoute ? null : r.id);
                  },
                  onMouseEnter: () => setHoverRoute(r.id),
                  onMouseLeave: () => setHoverRoute(h => h === r.id ? null : h)
                }), _jsx("path", {
                  d: d,
                  fill: "none",
                  stroke: INK.night,
                  strokeOpacity: "0.5",
                  strokeWidth: u(isSel ? 17 : isHov ? 16 : 14),
                  strokeLinecap: "round",
                  pointerEvents: "none"
                }), _jsx("path", {
                  d: d,
                  fill: "none",
                  stroke: isSel ? INK.paper : st.color,
                  strokeWidth: u(isSel ? 9 : isHov ? 8 : 6.5),
                  strokeDasharray: st.dash,
                  strokeLinecap: "round",
                  pointerEvents: "none"
                }), st.glyph === "mountain" && _jsx("path", {
                  d: `M ${apex[0] - u(13)} ${apex[1] + u(9)} L ${apex[0]} ${apex[1] - u(11)} L ${apex[0] + u(13)} ${apex[1] + u(9)} Z`,
                  fill: st.color,
                  stroke: INK.night,
                  strokeWidth: u(2.5),
                  pointerEvents: "none"
                }), st.glyph === "sea" && _jsx("circle", {
                  cx: apex[0],
                  cy: apex[1],
                  r: u(9),
                  fill: st.color,
                  stroke: INK.night,
                  strokeWidth: u(2.5),
                  pointerEvents: "none"
                }), routing && selectedRoute === r.id && _jsx("circle", {
                  cx: apex[0],
                  cy: apex[1],
                  r: u(bowDrag && bowDrag.id === r.id ? 20 : 15),
                  fill: INK.paper,
                  stroke: INK.accent,
                  strokeWidth: u(4),
                  style: {
                    cursor: "grab"
                  },
                  onPointerDown: e => {
                    e.stopPropagation();
                    setBowDrag({
                      id: r.id,
                      offset: r.bow ?? 0
                    });
                  }
                })]
              }, r.id);
            }), routing && territories.map(t => {
              const [cx, cy] = cent[t.id];
              const n = routeCount(t.id);
              const ok = n >= 2 && n <= 3;
              const picked = routePick === t.id;
              return _jsxs("g", {
                pointerEvents: "none",
                children: [_jsx("circle", {
                  cx: cx,
                  cy: cy,
                  r: u(picked ? 26 : 20),
                  fill: picked ? INK.accent : INK.night,
                  fillOpacity: picked ? 1 : 0.85,
                  stroke: ok ? "#6f9f6a" : "#d0a04a",
                  strokeWidth: u(4)
                }), _jsx("text", {
                  x: cx,
                  y: cy + u(9),
                  textAnchor: "middle",
                  fill: picked ? INK.night : INK.paper,
                  style: {
                    ...sans,
                    fontSize: u(24),
                    fontWeight: 600
                  },
                  children: n
                })]
              }, `rc-${t.id}`);
            }), selRoute && selRouteGeom && !routing && (() => {
              const st = ROUTE_STYLES[selRoute.kind] || ROUTE_STYLES.land;
              const ends = [selRoute.a, selRoute.b].map(id => ({
                name: territoryName(id),
                owner: campaign.ownership[id] || null,
                color: colorOf(id)
              }));
              const NAME = u(26);
              const w = Math.max(st.label.length * u(19) * 0.6, ...ends.map(e => e.name.length * NAME * 0.56 + u(30))) + u(46);
              const h = u(142);
              const x = Math.min(Math.max(selRouteGeom.apex[0] - w / 2, 10), VB_W - w - 10);
              const y = Math.min(Math.max(selRouteGeom.apex[1] - h / 2, 10), VB_H - h - 10);
              return _jsxs("g", {
                pointerEvents: "none",
                children: [_jsx("rect", {
                  x: x,
                  y: y,
                  width: w,
                  height: h,
                  rx: u(12),
                  fill: INK.night,
                  fillOpacity: "0.92",
                  stroke: st.color,
                  strokeOpacity: "0.7",
                  strokeWidth: u(2.5)
                }), _jsx("text", {
                  x: x + w / 2,
                  y: y + u(34),
                  textAnchor: "middle",
                  fill: st.color,
                  style: {
                    ...sans,
                    fontSize: u(19),
                    letterSpacing: "0.09em"
                  },
                  children: st.label
                }), ends.map((e, i) => _jsxs("g", {
                  children: [_jsx("circle", {
                    cx: x + u(26),
                    cy: y + u(70) + i * u(40),
                    r: u(9),
                    fill: e.owner ? e.color : INK.muted
                  }), _jsx("text", {
                    x: x + u(44),
                    y: y + u(78) + i * u(40),
                    fill: INK.paper,
                    style: {
                      ...serif,
                      fontSize: NAME
                    },
                    children: e.name
                  })]
                }, i))]
              });
            })(), showLabels && territories.map(t => {
              const pts = dragPts && selected === t.id ? dragPts : t.points;
              const [cx, cy] = centroid(pts);
              return _jsx("text", {
                x: cx,
                y: cy,
                textAnchor: "middle",
                fill: INK.stroke,
                pointerEvents: "none",
                style: {
                  ...serif,
                  fontSize: u(t.fs || 22),
                  letterSpacing: "0.05em"
                },
                children: t.name
              }, `l-${t.id}`);
            }), !showLabels && activeT && !drawing && !splitting && !selRoute && (() => {
              const pts = dragPts && selected === activeT.id ? dragPts : activeT.points;
              const [cx, cy] = centroid(pts);
              const owner = campaign.ownership[activeT.id];
              const holder = owner ? nameOf(owner) : "Unclaimed";

              /* Small enough to name the region without covering it.
                 These are map units: the plaque scales with the map,
                 so a number that looks modest here is what it stays
                 at any zoom. */
              const FS = u(18);
              const SUB = u(11);
              const nameW = activeT.name.length * FS * 0.52;
              const holderW = holder.length * SUB * 0.55 + u(14); // swatch + gap
              const w = Math.max(nameW, holderW) + u(22);
              const h = u(48);
              // Armies sit at the centre too, so lift the plaque clear of them.
              const armiesHere = Object.values(armies).filter(tid => tid === activeT.id).length;
              const lift = armiesHere ? u(50) : 0;
              const x = Math.min(Math.max(cx - w / 2, 10), VB_W - w - 10);
              const y = Math.min(Math.max(cy - h / 2 - lift, 10), VB_H - h - 10);
              const midX = x + w / 2;
              const holderStart = midX - holderW / 2;
              return _jsxs("g", {
                pointerEvents: "none",
                children: [_jsx("rect", {
                  x: x,
                  y: y,
                  width: w,
                  height: h,
                  rx: u(6),
                  fill: INK.night,
                  fillOpacity: "0.88",
                  stroke: INK.paper,
                  strokeOpacity: "0.3",
                  strokeWidth: u(1.5)
                }), _jsx("text", {
                  x: midX,
                  y: y + u(21),
                  textAnchor: "middle",
                  fill: INK.paper,
                  style: {
                    ...serif,
                    fontSize: FS,
                    letterSpacing: "0.03em"
                  },
                  children: activeT.name
                }), _jsx("circle", {
                  cx: holderStart + u(4.5),
                  cy: y + u(35),
                  r: u(4.5),
                  fill: owner ? colorOf(activeT.id) : INK.muted
                }), _jsx("text", {
                  x: holderStart + u(14),
                  y: y + u(39),
                  fill: INK.paper,
                  fillOpacity: owner ? 0.9 : 0.55,
                  style: {
                    ...sans,
                    fontSize: SUB
                  },
                  children: holder
                })]
              });
            })(), showArmies && Object.entries(Object.entries(armies).reduce((acc, [gid, tid]) => {
              if (!cent[tid]) return acc;
              (acc[tid] = acc[tid] || []).push(gid);
              return acc;
            }, {})).map(([tid, gids]) => {
              const [cx, cy] = cent[tid];
              const W = SHIELD_W;
              return gids.map((gid, i) => {
                const g = campaign.generals.find(x => x.id === gid);
                if (!g) return null;
                /* While the reveal plays, an army rides along its road
                   instead of standing in the region it has reached —
                   and one stopped on a road stays out there. */
                const live = armyAt(gid);
                const marching = cine && cine.phase === "march" && (cine.moved || []).some(m => m.generalId === gid);
                const offMap = !!live && (marching || !!roadClash(gid));
                const sx = offMap ? live[0] : cx + (i - (gids.length - 1) / 2) * (W + u(10));
                const cyy = offMap ? live[1] : cy;
                const picked = armySel === gid;
                return _jsxs("g", {
                  children: [picked && _jsx("circle", {
                    cx: sx,
                    cy: cyy,
                    r: W * 0.86,
                    fill: "none",
                    stroke: INK.accent,
                    strokeWidth: u(5),
                    strokeDasharray: `${u(10)} ${u(8)}`
                  }), _jsx(Shield, {
                    uid: gid,
                    x: sx,
                    y: cyy,
                    w: W,
                    color: g.color,
                    heraldry: heraldry[gid],
                    initial: g.name.trim().charAt(0).toUpperCase()
                  }), (campaign.effects || {})[gid] && _jsxs("g", {
                    pointerEvents: "none",
                    children: [_jsx("circle", {
                      cx: sx + W * 0.42,
                      cy: cyy + W * 0.5,
                      r: W * 0.28,
                      fill: INK.night,
                      stroke: BAND_COLOR[bandOf(campaign.effects[gid].n)],
                      strokeWidth: "3"
                    }), _jsx("text", {
                      x: sx + W * 0.42,
                      y: cyy + W * 0.5 + W * 0.11,
                      textAnchor: "middle",
                      fill: BAND_COLOR[bandOf(campaign.effects[gid].n)],
                      style: {
                        ...sans,
                        fontSize: W * 0.3,
                        fontWeight: 600
                      },
                      children: campaign.effects[gid].n
                    })]
                  }), !editing && !routing && _jsx("circle", {
                    cx: sx,
                    cy: cyy,
                    r: W * 0.62,
                    fill: "transparent",
                    style: {
                      cursor: "pointer"
                    },
                    onClick: e => {
                      e.stopPropagation();
                      setClaiming(null);
                      setSelectedRoute(null);
                      setMarchNote("");
                      setArmySel(picked ? null : gid);
                    }
                  })]
                }, `army-${gid}`);
              });
            }), drawing && drawing.length > 0 && _jsxs(_Fragment, {
              children: [_jsx("polyline", {
                points: drawing.map(p => p.join(",")).join(" "),
                fill: "none",
                stroke: INK.accent,
                strokeWidth: "4",
                strokeDasharray: "12 8",
                pointerEvents: "none"
              }), drawing.map((p, i) => _jsx("circle", {
                cx: p[0],
                cy: p[1],
                r: "9",
                fill: INK.accent,
                stroke: INK.night,
                strokeWidth: "2",
                pointerEvents: "none"
              }, i))]
            }), pending && _jsx("path", {
              d: toPath(pending),
              fill: INK.accent,
              fillOpacity: "0.3",
              stroke: INK.accent,
              strokeWidth: "5",
              pointerEvents: "none"
            }), splitting && selectedT && _jsxs(_Fragment, {
              children: [_jsx("path", {
                d: toPath(selectedT.points),
                fill: INK.accent,
                fillOpacity: "0.18",
                stroke: INK.accent,
                strokeWidth: "5",
                pointerEvents: "none"
              }), splitting.map((p, i) => _jsx("circle", {
                cx: p[0],
                cy: p[1],
                r: "11",
                fill: INK.accent,
                stroke: INK.night,
                strokeWidth: "3",
                pointerEvents: "none"
              }, i))]
            }), editing && selectedT && !drawing && !splitting && (dragPts || selectedT.points).map((p, i) => _jsx("circle", {
              cx: p[0],
              cy: p[1],
              r: dragIdx === i ? 16 : 12,
              fill: INK.paper,
              stroke: INK.accent,
              strokeWidth: "4",
              style: {
                cursor: "grab"
              },
              onPointerDown: e => {
                e.stopPropagation();
                setDragIdx(i);
              },
              onDoubleClick: e => {
                e.stopPropagation();
                dropPoint(i);
              }
            }, i))]
          }), cine && cine.phase === "battle" && _jsx("div", {
            className: "absolute inset-0 flex items-center justify-center",
            style: {
              zIndex: 20,
              pointerEvents: "none",
              backgroundColor: `rgba(120,20,20,${0.4 * Math.max(0, 1 - cine.t * 1.3)})`
            },
            children: _jsx("p", {
              style: {
                ...serif,
                color: "#f2e4d0",
                textAlign: "center",
                fontSize: `${3 + cine.t * 0.8}rem`,
                opacity: Math.min(1, cine.t * 5) * Math.max(0, 1 - Math.pow(cine.t, 3)),
                textShadow: "0 2px 22px rgba(0,0,0,0.95)"
              },
              children: cine.battles.length === 1 ? "Battle is joined" : `${cine.battles.length} battles are joined`
            })
          }), _jsx("button", {
            onClick: () => setBoardOpen(o => !o),
            "aria-label": "Leaderboard",
            title: "Leaderboard",
            className: "absolute rounded px-3",
            style: {
              /* Left of the round card, which owns the top-right corner. */
              top: 14,
              right: 352,
              zIndex: 12,
              height: 34,
              backgroundColor: boardOpen ? INK.accent : "rgba(16,26,31,0.86)",
              color: boardOpen ? INK.night : INK.paper,
              border: `1px solid ${boardOpen ? INK.accent : INK.rule}`,
              backdropFilter: "blur(2px)",
              cursor: "pointer",
              ...sans,
              fontSize: 13,
              letterSpacing: "0.04em"
            },
            children: "Standings"
          }), boardOpen && (() => {
            const fought = standings.some(r => r.fought > 0);
            const lead = key => {
              const top = Math.max(...standings.map(r => Number.isFinite(r[key]) ? r[key] : -1));
              return top > 0 ? top : null;
            };
            const bests = {
              regions: lead("regions"),
              won: lead("won"),
              slain: lead("slain"),
              vp: lead("vp"),
              warlords: lead("warlords")
            };
            const rows = [...standings].sort((a, b) => b.regions - a.regions || b.won - a.won || b.slain - a.slain || a.name.localeCompare(b.name));
            const cell = (v, best) => _jsx("td", {
              className: "text-right tabular-nums py-2 pl-3",
              style: {
                color: best && v === best ? INK.accent : INK.paper,
                ...sans,
                fontSize: 14
              },
              children: v
            });
            return [_jsx("div", {
              className: "fixed inset-0",
              style: {
                zIndex: 46
              },
              onClick: () => setBoardOpen(false)
            }, "scrim"), _jsxs("div", {
              className: "absolute rounded",
              style: {
                top: 56,
                right: 14,
                zIndex: 47,
                width: 470,
                maxWidth: "calc(100vw - 28px)",
                maxHeight: "72vh",
                overflowY: "auto",
                backgroundColor: INK.night,
                border: `1px solid ${INK.rule}`,
                boxShadow: "0 16px 40px rgba(0,0,0,0.6)"
              },
              children: [_jsxs("div", {
                className: "px-4 pt-3 pb-2",
                style: {
                  borderBottom: `1px solid ${INK.rule}`
                },
                children: [_jsx("div", {
                  style: {
                    ...serif,
                    fontSize: "1.25rem",
                    color: INK.paper
                  },
                  children: "Standings"
                }), _jsxs("div", {
                  className: "text-xs",
                  style: {
                    color: INK.muted
                  },
                  children: ["Round ", campaign.round, " · ", unclaimed, " region", unclaimed === 1 ? "" : "s", " still unclaimed"]
                })]
              }), _jsxs("table", {
                className: "w-full px-4",
                style: {
                  borderCollapse: "collapse"
                },
                children: [_jsx("thead", {
                  children: _jsxs("tr", {
                    style: {
                      borderBottom: `1px solid ${INK.rule}`
                    },
                    children: [_jsx("th", {
                      className: "text-left py-2 pl-4 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted,
                        letterSpacing: "0.08em"
                      },
                      children: "GENERAL"
                    }), _jsx("th", {
                      className: "text-right py-2 pl-3 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted
                      },
                      title: "Territories held",
                      children: "LAND"
                    }), _jsx("th", {
                      className: "text-right py-2 pl-3 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted
                      },
                      title: "Battles won / fought",
                      children: "WON"
                    }), _jsx("th", {
                      className: "text-right py-2 pl-3 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted
                      },
                      title: "Enemy units slain",
                      children: "SLAIN"
                    }), _jsx("th", {
                      className: "text-right py-2 pl-3 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted
                      },
                      title: "Slain for every one lost",
                      children: "RATIO"
                    }), _jsx("th", {
                      className: "text-right py-2 pl-3 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted
                      },
                      title: "Victory points",
                      children: "VP"
                    }), _jsx("th", {
                      className: "text-right py-2 pl-3 pr-4 font-normal",
                      style: {
                        ...sans,
                        fontSize: 11,
                        color: INK.muted
                      },
                      title: "Enemy generals felled",
                      children: "GEN"
                    })]
                  })
                }), _jsx("tbody", {
                  children: rows.map(r => _jsxs("tr", {
                    style: {
                      borderBottom: `1px solid ${INK.rule}`
                    },
                    children: [_jsx("td", {
                      className: "py-2 pl-4",
                      children: _jsxs("span", {
                        className: "flex items-center gap-2 min-w-0",
                        children: [_jsx("span", {
                          className: "rounded-sm shrink-0",
                          style: {
                            width: 12,
                            height: 12,
                            backgroundColor: r.color,
                            border: `1px solid ${INK.stroke}`
                          }
                        }), _jsxs("span", {
                          className: "min-w-0",
                          children: [_jsx("span", {
                            className: "block truncate",
                            style: {
                              ...serif,
                              fontSize: 15,
                              color: INK.paper
                            },
                            children: r.name
                          }), r.faction && _jsx("span", {
                            className: "block truncate text-xs",
                            style: {
                              color: INK.muted
                            },
                            children: r.faction
                          })]
                        })]
                      })
                    }), cell(r.regions, bests.regions), _jsxs("td", {
                      className: "text-right tabular-nums py-2 pl-3",
                      style: {
                        color: bests.won && r.won === bests.won ? INK.accent : INK.paper,
                        ...sans,
                        fontSize: 14
                      },
                      children: [r.won, _jsxs("span", {
                        style: {
                          color: INK.muted
                        },
                        children: ["/", r.fought]
                      })]
                    }), cell(r.slain, bests.slain), _jsx("td", {
                      className: "text-right tabular-nums py-2 pl-3",
                      style: {
                        ...sans,
                        fontSize: 14,
                        color: INK.muted
                      },
                      children: r.lost === 0 && r.slain === 0 ? "—" : r.lost === 0 ? "∞" : r.ratio.toFixed(2)
                    }), cell(r.vp, bests.vp), _jsx("td", {
                      className: "text-right tabular-nums py-2 pl-3 pr-4",
                      style: {
                        color: bests.warlords && r.warlords === bests.warlords ? INK.accent : INK.paper,
                        ...sans,
                        fontSize: 14
                      },
                      children: r.warlords
                    })]
                  }, r.id))
                })]
              }), !fought && _jsx("p", {
                className: "px-4 py-3 text-xs",
                style: {
                  color: INK.muted
                },
                children: "No battles fought yet — only the land count means anything so far."
              })]
            }, "board")];
          })(), _jsxs("div", {
            className: "absolute flex flex-col rounded overflow-hidden",
            style: {
              top: 10,
              left: 10,
              zIndex: 12,
              backgroundColor: "rgba(16,26,31,0.86)",
              border: `1px solid ${INK.rule}`,
              backdropFilter: "blur(2px)"
            },
            children: [_jsx("button", {
              onClick: () => zoomBy(1.5),
              disabled: zoom >= MAX_ZOOM,
              "aria-label": "Zoom in",
              title: "Zoom in",
              style: {
                width: 34,
                height: 34,
                lineHeight: 1,
                fontSize: 19,
                backgroundColor: "transparent",
                border: "none",
                color: zoom >= MAX_ZOOM ? INK.rule : INK.paper,
                cursor: zoom >= MAX_ZOOM ? "default" : "pointer"
              },
              children: "+"
            }), _jsx("div", {
              style: {
                height: 1,
                backgroundColor: INK.rule
              }
            }), _jsx("button", {
              onClick: () => zoomBy(1 / 1.5),
              disabled: zoom <= 1,
              "aria-label": "Zoom out",
              title: "Zoom out",
              style: {
                width: 34,
                height: 34,
                lineHeight: 1,
                fontSize: 19,
                backgroundColor: "transparent",
                border: "none",
                color: zoom <= 1 ? INK.rule : INK.paper,
                cursor: zoom <= 1 ? "default" : "pointer"
              },
              children: "−"
            }), zoom > 1 && _jsxs(_Fragment, {
              children: [_jsx("div", {
                style: {
                  height: 1,
                  backgroundColor: INK.rule
                }
              }), _jsxs("button", {
                onClick: resetView,
                "aria-label": "Fit the whole map",
                title: "Fit the whole map",
                style: {
                  width: 34,
                  height: 26,
                  lineHeight: 1,
                  fontSize: 10,
                  backgroundColor: "transparent",
                  border: "none",
                  color: INK.muted,
                  cursor: "pointer",
                  ...sans
                },
                children: [zoom.toFixed(1).replace(/\.0$/, ""), "×"]
              })]
            })]
          }), march && (() => {
            const g = campaign.generals.find(x => x.id === march.generalId);
            const st = ROUTE_STYLES[march.kind] || ROUTE_STYLES.land;
            const c = cent[march.to] || [VB_W / 2, VB_H / 2];
            const [left, top] = onScreen(c, 22, 24);
            return _jsxs(_Fragment, {
              children: [_jsx("div", {
                className: "absolute inset-0",
                style: {
                  zIndex: 7,
                  backgroundColor: "rgba(8,12,15,0.5)"
                },
                onClick: () => setMarch(null)
              }), _jsxs("div", {
                className: "absolute rounded",
                style: {
                  ...sheet({
                    position: "absolute",
                    zIndex: 8,
                    left: `${left}%`,
                    top: `${top}%`,
                    transform: "translate(-50%, -50%)",
                    width: 320
                  }),
                  backgroundColor: INK.panel,
                  border: `1px solid ${st.color}`,
                  boxShadow: "0 14px 40px rgba(0,0,0,0.6)"
                },
                children: [_jsxs("div", {
                  className: "flex items-center gap-3 px-4 pt-4 pb-3",
                  children: [_jsx("svg", {
                    width: "34",
                    height: "42",
                    viewBox: "0 0 46 56",
                    className: "shrink-0",
                    children: _jsx(Shield, {
                      uid: `march-${g?.id}`,
                      x: 23,
                      y: 28,
                      w: 44,
                      color: g?.color || INK.land,
                      heraldry: heraldry[march.generalId],
                      initial: (g?.name || "?").trim().charAt(0).toUpperCase()
                    })
                  }), _jsxs("div", {
                    className: "min-w-0",
                    children: [_jsxs("div", {
                      style: {
                        ...serif,
                        fontSize: "1.05rem",
                        color: INK.paper
                      },
                      children: ["You are moving your army to ", territoryName(march.to)]
                    }), _jsx("div", {
                      className: "text-xs",
                      style: {
                        color: st.color
                      },
                      children: st.label
                    })]
                  })]
                }), march.result ? _jsxs(_Fragment, {
                  children: [_jsxs("div", {
                    className: "px-4 pb-4 pt-1",
                    children: [_jsx("div", {
                      style: {
                        ...serif,
                        fontSize: "1.35rem",
                        color: BAND_COLOR[bandOf(march.result.n)],
                        marginBottom: 6
                      },
                      children: march.result.title
                    }), _jsx("p", {
                      className: "text-sm leading-relaxed",
                      style: {
                        color: INK.paper,
                        opacity: 0.85
                      },
                      children: march.result.effect
                    }), _jsxs("p", {
                      className: "text-xs mt-3",
                      style: {
                        color: INK.muted
                      },
                      children: ["Applies to any battle fought in ", territoryName(march.result.region), ", until this army marches again."]
                    })]
                  }), _jsx("div", {
                    className: "p-3",
                    style: {
                      borderTop: `1px solid ${INK.rule}`
                    },
                    children: _jsx("button", {
                      onClick: () => setMarch(null),
                      className: "w-full rounded py-2 text-sm",
                      style: {
                        backgroundColor: BAND_COLOR[bandOf(march.result.n)],
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "So be it"
                    })
                  })]
                }) : _jsxs(_Fragment, {
                  children: [_jsx("div", {
                    className: "px-4 pb-4",
                    children: _jsx("p", {
                      className: "text-sm leading-relaxed",
                      style: {
                        ...serif,
                        color: INK.paper,
                        opacity: 0.85,
                        fontStyle: "italic"
                      },
                      children: march.peril
                    })
                  }), _jsxs("div", {
                    className: "p-3 flex gap-2",
                    style: {
                      borderTop: `1px solid ${INK.rule}`
                    },
                    children: [_jsx("button", {
                      onClick: confirmMarch,
                      className: "flex-1 rounded py-2 text-sm",
                      style: {
                        backgroundColor: st.color,
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: turn.running ? "Give the order" : "March"
                    }), _jsx("button", {
                      onClick: () => setMarch(null),
                      className: "rounded py-2 px-4 text-sm",
                      style: ghost,
                      children: "Cancel"
                    })]
                  })]
                })]
              })]
            });
          })(), armySel && !march && (() => {
            const g = campaign.generals.find(x => x.id === armySel);
            if (!g) return null;
            const fx = (campaign.effects || {})[armySel];
            const at = armies[armySel];
            /* Full screen: giving orders is the thing you are doing,
               not something to squint at in a corner of the map. */
            return _jsx("div", {
              className: "fixed inset-0 flex items-center justify-center px-4 py-5",
              style: {
                zIndex: 55,
                backgroundColor: "rgba(6,10,13,0.9)"
              },
              onClick: e => {
                if (e.target === e.currentTarget) {
                  setArmySel(null);
                  setMarchNote("");
                }
              },
              children: _jsxs("div", {
                className: "rounded w-full flex flex-col",
                style: {
                  backgroundColor: INK.panel,
                  border: `1px solid ${g.color}`,
                  boxShadow: "0 12px 34px rgba(0,0,0,0.55)",
                  maxWidth: 880,
                  maxHeight: "94vh"
                },
                children: [_jsxs("div", {
                  className: "flex items-center gap-3 px-4 pt-3 pb-3",
                  style: {
                    borderBottom: `1px solid ${INK.rule}`
                  },
                  children: [_jsx("svg", {
                    width: "38",
                    height: "47",
                    viewBox: "0 0 46 56",
                    className: "shrink-0",
                    children: _jsx(Shield, {
                      uid: `card-${g.id}`,
                      x: 23,
                      y: 28,
                      w: 44,
                      color: g.color,
                      heraldry: heraldry[g.id],
                      initial: g.name.trim().charAt(0).toUpperCase()
                    })
                  }), _jsxs("div", {
                    className: "min-w-0 flex-1",
                    children: [_jsx("div", {
                      className: phone ? "" : "truncate",
                      style: {
                        ...serif,
                        fontSize: "1.5rem",
                        color: INK.paper
                      },
                      children: g.name
                    }), _jsxs("div", {
                      className: `text-sm${phone ? "" : " truncate"}`,
                      style: {
                        color: INK.muted
                      },
                      children: [at ? territoryName(at) : "Not deployed", actingForOther(g.id) && _jsxs("span", {
                        style: {
                          color: "#d0a04a"
                        },
                        children: [" · you are ordering this army for ", g.name]
                      })]
                    }), at && biomeOf(at) && _jsxs("div", {
                      className: `text-xs mt-0.5${phone ? "" : " truncate"}`,
                      style: {
                        color: INK.muted
                      },
                      children: [biomeOf(at).name, landClass(at) && ` · ${landClass(at)}`]
                    }), ((campaign.retinue || {})[g.id] || []).some(k => (k.honours || []).length || (k.disgraces || []).length) && _jsx("div", {
                      className: "text-xs mt-0.5",
                      style: {
                        color: INK.muted
                      },
                      children: ((campaign.retinue || {})[g.id] || []).filter(k => (k.honours || []).length || (k.disgraces || []).length).map(k => _jsxs("span", {
                        className: "mr-2",
                        children: [boundName(campaign, g.id, k.unitId, k.name), (k.honours || []).length > 0 && _jsxs("span", {
                          style: {
                            color: "#d0a04a"
                          },
                          children: [" +", (k.honours || []).length]
                        }), (k.disgraces || []).length > 0 && _jsxs("span", {
                          style: {
                            color: "#c9683f"
                          },
                          children: [" −", (k.disgraces || []).length]
                        })]
                      }, k.id))
                    }), isChaos(g) && (() => {
                      const gl = gloryOf(campaign, g.id);
                      if (!gl.champion) return null;
                      const p = patronOf(g);
                      return _jsxs("div", {
                        className: "text-xs mt-0.5",
                        style: {
                          color: INK.muted
                        },
                        children: [gl.unitId ? _jsx("span", {
                          style: {
                            color: g.color
                          },
                          children: boundName(campaign, g.id, gl.unitId, gl.champion)
                        }) : canOrderFor(g.id) ? _jsx("input", {
                          defaultValue: gl.champion,
                          onBlur: e => renameChampion(g.id, e.target.value),
                          "aria-label": "This champion's name",
                          className: "bg-transparent",
                          style: {
                            color: g.color,
                            border: "none",
                            borderBottom: `1px dashed ${INK.rule}`,
                            padding: 0,
                            width: "11em"
                          }
                        }, gl.champion) : _jsx("span", {
                          style: {
                            color: g.color
                          },
                          children: gl.champion
                        }), _jsxs("span", {
                          children: [" · ", gl.gifts.length, " ", p.gifts]
                        }), gl.pending > 0 && _jsxs("span", {
                          style: {
                            color: g.color
                          },
                          children: [" · ", gl.pending, " to answer"]
                        }), gl.husks.length > 0 && _jsxs("span", {
                          children: [" · ", gl.husks.length, " taken before him"]
                        })]
                      });
                    })(), isHighElf(g) && (() => {
                      const r = rollOf(campaign, g.id);
                      if (!r.name && !r.inscribed.length && !r.broken.length && !r.declared) return null;
                      const d = r.declared && DEEDS.find(x => x.n === r.declared.deed);
                      return _jsxs("div", {
                        className: "text-xs mt-0.5",
                        style: {
                          color: INK.muted
                        },
                        children: [r.unitId ? _jsx("span", {
                          style: {
                            color: "#6fb3c9"
                          },
                          children: boundName(campaign, g.id, r.unitId, r.name)
                        }) : r.name && canOrderFor(g.id) ? _jsx("input", {
                          defaultValue: r.name,
                          onBlur: e => renamePrince(g.id, e.target.value),
                          "aria-label": "This prince's name",
                          className: "bg-transparent",
                          style: {
                            color: "#6fb3c9",
                            border: "none",
                            borderBottom: `1px dashed ${INK.rule}`,
                            padding: 0,
                            width: "11em"
                          }
                        }, r.name) : r.name ? _jsx("span", {
                          style: {
                            color: "#6fb3c9"
                          },
                          children: r.name
                        }) : null, r.inscribed.length > 0 && _jsxs("span", {
                          style: {
                            color: "#6fb3c9"
                          },
                          children: [" · ", r.inscribed.length, " Glorious Honour", r.inscribed.length === 1 ? "" : "s"]
                        }), r.broken.length > 0 && _jsxs("span", {
                          style: {
                            color: "#c9683f"
                          },
                          children: [" · ", r.broken.length, " Mark", r.broken.length === 1 ? "" : "s", " of Shame"]
                        }), d && _jsxs("span", {
                          children: [" · declared ", d.name]
                        })]
                      });
                    })(), isGreenskin(g) && (() => {
                      const w = waaaghOf(campaign, g.id);
                      const t = WAAAGH_TIERS[tierIndex(w.size)];
                      const close = w.restless >= CHALLENGE_AFTER - 1 && w.size >= CHALLENGE_FROM_SIZE;
                      return _jsxs("div", {
                        className: "text-xs mt-0.5",
                        style: {
                          color: w.size >= 6 ? "#6f9c57" : INK.muted
                        },
                        children: [w.unitId ? _jsx("span", {
                          style: {
                            color: "#6f9c57"
                          },
                          children: boundName(campaign, g.id, w.unitId, w.boss)
                        }) : w.boss && canOrderFor(g.id) ? _jsx("input", {
                          defaultValue: w.boss,
                          onBlur: e => renameBoss(g.id, e.target.value),
                          "aria-label": "The warboss's name",
                          className: "bg-transparent",
                          style: {
                            color: "#6f9c57",
                            border: "none",
                            borderBottom: `1px dashed ${INK.rule}`,
                            padding: 0,
                            width: "11em"
                          }
                        }, w.boss) : w.boss ? w.boss : null, w.unitId || w.boss ? " — " : "", t.name, _jsxs("span", {
                          style: {
                            color: close ? "#c9683f" : INK.muted
                          },
                          children: [" · ", w.restless === 0 ? "fresh from a scrap" : close ? `${w.restless} rounds without a fight, and the lads are talking` : `${w.restless} round${w.restless === 1 ? "" : "s"} without a fight`]
                        })]
                      });
                    })(), isWoodElf(g) && (() => {
                      const st = favourStep(favourOf(campaign, g.id));
                      const lean = favourLean(campaign.ownership, g.id);
                      return _jsxs("div", {
                        className: "text-xs mt-0.5",
                        style: {
                          color: st.n > 0 ? "#6f9c57" : st.n < 0 ? "#c9683f" : INK.muted
                        },
                        children: [st.name, _jsxs("span", {
                          style: {
                            color: INK.muted
                          },
                          children: [" · ", lean > 0 ? st.n >= FAVOUR_MAX ? "the wilds are yours, and it can go no further" : "the wilds are yours; it rises at the reveal" : lean < 0 ? st.n <= FAVOUR_MIN ? "field and blight, and it can fall no further" : "field and blight; it falls at the reveal" : "nothing you hold moves it either way"]
                        })]
                      });
                    })(), at && (() => {
                      const line = supplyLine(at, g.id);
                      const cap = (campaign.capitals || {})[g.id];
                      const sat = (campaign.idle || {})[g.id] || 0;
                      /* Clamped to one line where there is width for
                         one line. On a phone the clamp ate half the
                         sentence — "Supplied from Lyonesse thro…" —
                         so there it wraps instead. */
                      return _jsxs("div", {
                        className: `text-xs mt-0.5${phone ? "" : " truncate"}`,
                        children: [_jsx("span", {
                          style: {
                            color: line.connected ? g.color : "#c9683f"
                          },
                          children: line.connected ? `Supplied from ${territoryName(line.capital)} through ${line.length} region${line.length === 1 ? "" : "s"}${line.length >= SUPPLY_CAP ? " — maximum bonus achieved" : ""}` : !cap ? "No capital yet — supply begins when the campaign does" : campaign.ownership[cap] !== g.id ? `Stranded — ${territoryName(cap)} has fallen and the line home with it` : "Stranded — no unbroken road home"
                        }), sat >= 1 && _jsxs("span", {
                          style: {
                            color: sat >= 2 ? "#c9683f" : "#d0a04a"
                          },
                          children: [" · ", sat === 1 ? "stood still a round — hold again and the camp starts to rot" : `camped ${sat} rounds — the rot is setting in`]
                        })]
                      });
                    })()]
                  }), _jsx("button", {
                    onClick: () => {
                      setArmySel(null);
                      setMarchNote("");
                    },
                    "aria-label": "Close",
                    className: "shrink-0 bg-transparent border-none text-2xl leading-none px-2",
                    style: {
                      color: INK.muted,
                      cursor: "pointer"
                    },
                    children: "×"
                  })]
                }), _jsxs("div", {
                  className: "flex min-h-0",
                  style: {
                    flexDirection: phone ? "column" : "row",
                    flex: "1 1 auto"
                  },
                  children: [at && destinations.length > 0 && (() => {
                    const ids = [at, ...destinations.map(d => d.id)];
                    const pts = ids.flatMap(id => territories.find(t => t.id === id)?.points || []);
                    if (!pts.length) return null;
                    const xs = pts.map(p => p[0]),
                      ys = pts.map(p => p[1]);
                    const pad = 26;
                    const x0 = Math.max(0, Math.min(...xs) - pad),
                      y0 = Math.max(0, Math.min(...ys) - pad);
                    const x1 = Math.min(VB_W, Math.max(...xs) + pad),
                      y1 = Math.min(VB_H, Math.max(...ys) + pad);
                    const w = x1 - x0,
                      h = y1 - y0;
                    /* Line weights are in map units, so they must shrink
                       as the crop tightens or they swamp the picture. */
                    const k = Math.max(w, h) / 320;
                    return _jsx("div", {
                      className: "flex items-center justify-center shrink-0",
                      style: {
                        width: phone ? "100%" : "44%",
                        padding: 8,
                        [phone ? "borderBottom" : "borderRight"]: `1px solid ${INK.rule}`
                      },
                      children: _jsxs("svg", {
                        viewBox: `${x0} ${y0} ${w} ${h}`,
                        style: {
                          width: "100%",
                          display: "block",
                          maxHeight: phone ? "34vh" : "68vh"
                        },
                        children: [_jsx("rect", {
                          x: x0,
                          y: y0,
                          width: w,
                          height: h,
                          fill: INK.night
                        }), backdrop && _jsx("image", {
                          href: backdrop.src,
                          x: backdrop.x,
                          y: backdrop.y,
                          width: VB_W * backdrop.scale,
                          height: VB_H * backdrop.scale,
                          opacity: 0.85,
                          preserveAspectRatio: "xMidYMid meet"
                        }), ids.map(id => {
                          const t = territories.find(x => x.id === id);
                          if (!t) return null;
                          const here = id === at;
                          /* Hovering a choice in the list lights the
                             region here, which is what tells you which
                             of the crowded names is which. */
                          const lit = destinations.some(d => d.id === id && d.route.id === hoverRoute);
                          return _jsx("path", {
                            d: `M${t.points.map(p => p.join(",")).join("L")}Z`,
                            fill: here ? `${g.color}44` : lit ? "rgba(214,187,120,0.3)" : "rgba(12,20,25,0.42)",
                            stroke: here ? g.color : lit ? "#e8d9a8" : INK.paper,
                            strokeOpacity: here || lit ? 1 : 0.5,
                            strokeWidth: (here || lit ? 3.5 : 2) * k
                          }, id);
                        }), destinations.map(d => {
                          const geom = routeGeom[d.route.id];
                          const st = ROUTE_STYLES[d.route.kind] || ROUTE_STYLES.land;
                          if (!geom) return null;
                          return [
                          /* A dark casing first, or a pale road
                             vanishes into pale parchment. */
                          _jsx("path", {
                            d: geom.d,
                            fill: "none",
                            stroke: INK.night,
                            strokeOpacity: "0.5",
                            strokeWidth: 9 * k,
                            strokeLinecap: "round"
                          }, `c-${d.route.id}`), _jsx("path", {
                            d: geom.d,
                            fill: "none",
                            stroke: st.stroke,
                            strokeWidth: 5.5 * k,
                            strokeLinecap: "round",
                            strokeDasharray: st.dash ? st.dash.split(" ").map(n => +n * k).join(" ") : undefined
                          }, d.route.id)];
                        }), ids.map(id => {
                          const c = cent[id];
                          if (!c) return null;
                          return _jsx("text", {
                            x: c[0],
                            y: c[1],
                            textAnchor: "middle",
                            style: {
                              ...serif,
                              fontSize: 15 * k
                            },
                            fill: INK.paper,
                            stroke: INK.night,
                            strokeWidth: 4 * k,
                            paintOrder: "stroke",
                            pointerEvents: "none",
                            children: territoryName(id)
                          }, `n-${id}`);
                        })]
                      })
                    });
                  })(), _jsxs("div", {
                    className: "px-4 py-3 overflow-y-auto flex-1",
                    style: {
                      minHeight: 0
                    },
                    children: [fx ? _jsxs(_Fragment, {
                      children: [_jsx("div", {
                        className: "flex items-baseline gap-2 mb-1",
                        children: _jsx("span", {
                          style: {
                            ...serif,
                            fontSize: "1.15rem",
                            color: BAND_COLOR[bandOf(fx.n)]
                          },
                          children: fx.title
                        })
                      }), _jsx("p", {
                        className: "text-sm leading-snug",
                        style: {
                          color: INK.paper,
                          opacity: 0.85
                        },
                        children: fx.effect
                      }), _jsx("p", {
                        className: "text-xs mt-2",
                        style: {
                          color: INK.muted
                        },
                        children: fx.stagnation ? `The camp at ${territoryName(fx.region)} has rotted — ${fx.idle} rounds in the same place. In force for the next battle.` : `In force for battles in ${territoryName(fx.region)}${fx.kind ? `, after the ${ROUTE_STYLES[fx.kind]?.label.toLowerCase()}` : ""}.`
                      })]
                    }) : _jsx("p", {
                      className: "text-sm leading-snug",
                      style: {
                        color: INK.muted
                      },
                      children: "No effect in force. This army hasn't taken to the road yet."
                    }), at && destinations.length > 0 && _jsxs("div", {
                      className: "mt-3",
                      children: [_jsx("p", {
                        className: "text-sm mb-2",
                        style: {
                          ...caps,
                          color: INK.muted,
                          letterSpacing: "0.08em"
                        },
                        children: canOrderFor(g.id) ? "March to" : "Roads out"
                      }), _jsx("div", {
                        style: {
                          display: "grid",
                          /* Two across needs the width of two. A
                             phone has the width of one, and a road
                             whose name runs off the edge is worse
                             than a road you have to scroll to. */
                          gridTemplateColumns: phone || destinations.length < 5 ? "1fr" : "1fr 1fr",
                          gap: 8
                        },
                        children: destinations.map(d => {
                          const st = ROUTE_STYLES[d.route.kind] || ROUTE_STYLES.land;
                          const mine = canOrderFor(g.id);
                          return _jsxs("button", {
                            disabled: !mine,
                            onClick: () => mine && attemptMarch(armySel, d.id),
                            onMouseEnter: () => setHoverRoute(d.route.id),
                            onMouseLeave: () => setHoverRoute(h => h === d.route.id ? null : h),
                            className: "w-full rounded px-3 py-2 text-left flex items-start gap-2",
                            style: {
                              backgroundColor: hoverRoute === d.route.id ? "rgba(255,255,255,0.07)" : "transparent",
                              border: `1px solid ${hoverRoute === d.route.id ? st.stroke : INK.rule}`,
                              cursor: mine ? "pointer" : "default"
                            },
                            children: [_jsx("span", {
                              className: "shrink-0 rounded-sm mt-1.5",
                              style: {
                                width: 10,
                                height: 10,
                                backgroundColor: st.stroke
                              }
                            }), _jsxs("span", {
                              className: "min-w-0 flex-1",
                              children: [_jsx("span", {
                                className: "block truncate",
                                style: {
                                  color: INK.paper,
                                  fontSize: "1rem"
                                },
                                children: d.name
                              }), _jsxs("span", {
                                className: "block text-xs",
                                style: {
                                  color: INK.muted
                                },
                                children: [st.label, d.holder ? ` · held by ${d.holder.name}` : " · unclaimed", biomeOf(d.id) ? ` · ${biomeOf(d.id).name.toLowerCase()}` : ""]
                              }), d.standing.length > 0 && _jsxs("span", {
                                className: "block text-xs mt-0.5",
                                style: {
                                  color: "#e08a6a"
                                },
                                children: [d.standing.map(s => s.name).join(", "), " standing here"]
                              })]
                            })]
                          }, d.id);
                        })
                      })]
                    }), marchNote && _jsx("p", {
                      className: "text-xs mt-2 leading-snug",
                      style: {
                        color: "#d0a04a"
                      },
                      children: marchNote
                    }), !marchNote && !canOrderFor(g.id) && _jsx("p", {
                      className: "text-xs mt-2 leading-snug",
                      style: {
                        color: INK.muted
                      },
                      children: turn.running && currentGeneral && currentGeneral.id !== g.id ? `Viewing only, it is ${currentGeneral.name}'s turn` : "Not your army — you can look, but not move it."
                    })]
                  })]
                }), _jsxs("div", {
                  className: "p-2 flex gap-2 items-center",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: [at && canOrderFor(g.id) && (() => {
                    const cs = claimState(g.id);
                    const sat = (campaign.idle || {})[g.id] || 0;
                    return _jsx("button", {
                      onClick: () => holdAndClaim(g.id),
                      className: "flex-1 rounded py-2 text-sm",
                      style: cs.takeable ? {
                        backgroundColor: g.color,
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      } : {
                        ...ghost,
                        color: INK.paper,
                        borderColor: g.color
                      },
                      title: cs.contested ? "There is an enemy army here — fight the battle first." : sat >= 1 ? "This army has already stood still. Another round and the camp starts to rot." : undefined,
                      children: cs.takeable ? cs.from ? `Take ${territoryName(at)} from ${cs.from.name}` : `Claim ${territoryName(at)}` : "Hold position"
                    });
                  })(), at && canOrderFor(g.id) && isBretonnian(g) && (() => {
                    const ts = tourneyState(g.id);
                    return _jsx("button", {
                      onClick: () => ts.can && holdAndClaim(g.id, true),
                      disabled: !ts.can,
                      className: "rounded py-2 px-4 text-sm",
                      style: {
                        ...ghost,
                        color: ts.can ? "#d0a04a" : INK.muted,
                        borderColor: ts.can ? "#d0a04a" : INK.rule,
                        cursor: ts.can ? "pointer" : "default"
                      },
                      title: ts.why || "Hold the ground and call a tourney. The camp will not rot this round.",
                      children: "Call a tourney"
                    });
                  })(), at && canOrderFor(g.id) && _jsx("button", {
                    onClick: () => {
                      moveArmy(g.id, null);
                      setArmySel(null);
                    },
                    className: "rounded py-2 px-4 text-sm",
                    style: ghost,
                    children: "Withdraw"
                  }), _jsx("button", {
                    onClick: () => {
                      setArmySel(null);
                      setMarchNote("");
                    },
                    className: "rounded py-2 px-4 text-sm",
                    style: ghost,
                    children: "Close"
                  })]
                })]
              })
            });
          })(), askPass && _jsx("div", {
            className: "fixed inset-0 flex items-center justify-center px-4",
            style: {
              zIndex: 80,
              backgroundColor: "rgba(6,10,13,0.93)"
            },
            children: _jsxs("div", {
              className: "rounded p-6 w-full",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${INK.rule}`,
                maxWidth: 420
              },
              children: [_jsxs("h2", {
                style: {
                  ...serif,
                  fontSize: "1.4rem",
                  color: INK.paper
                },
                children: [hostName, "’s passphrase"]
              }), _jsxs("p", {
                className: "text-sm mt-2 mb-4",
                style: {
                  color: INK.muted
                },
                children: ["Running the campaign needs it. Without it you can still play as ", hostName, ", but not start rounds or change the board."]
              }), _jsxs("form", {
                onSubmit: e => {
                  e.preventDefault();
                  submitPassphrase();
                },
                children: [_jsx("input", {
                  type: "password",
                  value: passInput,
                  autoFocus: true,
                  onChange: e => {
                    setPassInput(e.target.value);
                    setPassErr("");
                  },
                  className: "w-full rounded px-3 py-2 text-sm",
                  style: {
                    backgroundColor: INK.night,
                    color: INK.paper,
                    border: `1px solid ${passErr ? "#c9683f" : INK.rule}`
                  },
                  "aria-label": "Host passphrase"
                }), passErr && _jsx("p", {
                  className: "text-xs mt-2",
                  style: {
                    color: "#c9683f"
                  },
                  children: passErr
                }), _jsxs("div", {
                  className: "flex gap-2 mt-4",
                  children: [_jsx("button", {
                    type: "submit",
                    className: "flex-1 rounded py-2 text-sm",
                    style: {
                      backgroundColor: INK.accent,
                      color: INK.night,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: "Unlock"
                  }), _jsx("button", {
                    type: "button",
                    onClick: () => {
                      setAskPass(false);
                      setPassInput("");
                      setPassErr("");
                    },
                    className: "rounded py-2 px-4 text-sm",
                    style: ghost,
                    children: "Not now"
                  })]
                })]
              })]
            })
          }), rulesOpen && _jsx("div", {
            className: "fixed inset-0 flex items-start justify-center px-4 py-6 overflow-y-auto",
            style: {
              zIndex: 75,
              backgroundColor: "rgba(6,10,13,0.93)"
            },
            onClick: e => {
              if (e.target === e.currentTarget) setRulesOpen(false);
            },
            children: _jsxs("div", {
              className: "rounded w-full",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${INK.rule}`,
                maxWidth: 760,
                boxShadow: "0 18px 50px rgba(0,0,0,0.6)"
              },
              children: [_jsxs("div", {
                className: "flex items-start gap-3 px-6 pt-5 pb-4",
                style: {
                  borderBottom: `1px solid ${INK.rule}`
                },
                children: [_jsxs("div", {
                  className: "flex-1 min-w-0",
                  children: [_jsx("h2", {
                    style: {
                      ...serif,
                      fontSize: "1.8rem",
                      color: INK.paper
                    },
                    children: "How the campaign works"
                  }), _jsx("p", {
                    className: "text-sm mt-1",
                    style: {
                      color: INK.muted
                    },
                    children: "Everything a general needs. The map is shared — everyone sees the same one, as it stands now."
                  })]
                }), _jsx("button", {
                  onClick: () => setRulesOpen(false),
                  "aria-label": "Close",
                  className: "shrink-0 bg-transparent border-none text-2xl leading-none px-2",
                  style: {
                    color: INK.muted,
                    cursor: "pointer"
                  },
                  children: "×"
                })]
              }), _jsx("div", {
                className: "px-6 py-5",
                children: RULES.map(sec => _jsxs("section", {
                  className: "mb-6",
                  children: [_jsx("h3", {
                    style: {
                      ...serif,
                      fontSize: "1.25rem",
                      color: INK.accent,
                      marginBottom: 6
                    },
                    children: sec.h
                  }), sec.p.map((line, i) => _jsx("p", {
                    className: "text-sm leading-relaxed mb-2",
                    style: {
                      color: INK.paper
                    },
                    children: line
                  }, i)), sec.rows && _jsx("table", {
                    className: "text-sm mt-1",
                    style: {
                      borderCollapse: "collapse"
                    },
                    children: _jsx("tbody", {
                      children: sec.rows.map(([cry, needs]) => _jsxs("tr", {
                        children: [_jsx("td", {
                          className: "pr-3 align-baseline",
                          style: {
                            color: INK.accent,
                            whiteSpace: "nowrap",
                            paddingBottom: 3
                          },
                          children: cry
                        }), _jsx("td", {
                          className: "align-baseline",
                          style: {
                            color: INK.paper,
                            paddingBottom: 3
                          },
                          children: needs
                        })]
                      }, cry))
                    })
                  })]
                }, sec.h))
              }), _jsx("div", {
                className: "px-6 py-4 flex justify-end",
                style: {
                  borderTop: `1px solid ${INK.rule}`
                },
                children: _jsx("button", {
                  onClick: () => setRulesOpen(false),
                  className: "rounded py-2 px-5 text-sm",
                  style: ghost,
                  children: "Close"
                })
              })]
            })
          }), myTurnCall && !cine && _jsx("div", {
            className: "fixed inset-0 flex items-center justify-center px-4",
            style: {
              zIndex: 70,
              backgroundColor: "rgba(6,10,13,0.9)"
            },
            onClick: () => setMyTurnCall(null),
            children: _jsxs("div", {
              className: "text-center",
              style: {
                maxWidth: 560
              },
              children: [_jsx("p", {
                style: {
                  ...serif,
                  fontSize: "3.2rem",
                  lineHeight: 1.1,
                  color: INK.paper
                },
                children: "Your turn"
              }), _jsxs("p", {
                className: "mt-3 text-lg",
                style: {
                  color: INK.muted
                },
                children: ["Round ", campaign.round, ". Select your army to march it, hold, or claim the ground it stands on. No one sees your order until the reveal."]
              }), _jsx("button", {
                onClick: () => setMyTurnCall(null),
                className: "mt-6 rounded px-7 py-3",
                style: {
                  backgroundColor: INK.accent,
                  color: INK.night,
                  border: "none",
                  cursor: "pointer",
                  fontSize: "1.05rem"
                },
                children: "Give my orders"
              })]
            })
          }), matchups && !cine && (() => {
            const {
              battles,
              moves
            } = matchups;
            const byId = id => campaign.generals.find(g => g.id === id);
            const rollOf = gid => (moves.find(m => m.generalId === gid) || {}).roll;
            const fighting = new Set(battles.flatMap(b => b.generals || []));
            const unopposed = moves.filter(m => !m.held && m.to && !fighting.has(m.generalId));

            /* One army in a column: shield, name, and the road it had. */
            const Side = ({
              gid
            }) => {
              const g = byId(gid);
              const r = rollOf(gid);
              const band = r ? BAND_COLOR[bandOf(r.n)] : INK.muted;
              return _jsxs("div", {
                className: "flex-1 min-w-0",
                style: {
                  minWidth: 190
                },
                children: [_jsxs("div", {
                  className: "flex items-center gap-2 mb-1",
                  children: [_jsx("span", {
                    className: "rounded-sm shrink-0",
                    style: {
                      width: 16,
                      height: 20,
                      backgroundColor: g?.color || INK.rule,
                      border: `1px solid ${INK.rule}`
                    }
                  }), _jsx("span", {
                    className: "truncate",
                    style: {
                      ...serif,
                      fontSize: "1.3rem",
                      color: INK.paper
                    },
                    children: g?.name || "?"
                  })]
                }), _jsx("p", {
                  className: "text-xs mb-2",
                  style: {
                    color: INK.muted
                  },
                  children: g?.faction
                }), r ? _jsxs("div", {
                  className: "rounded px-3 py-2",
                  style: {
                    backgroundColor: "rgba(255,255,255,0.03)",
                    borderLeft: `3px solid ${band}`
                  },
                  children: [_jsx("p", {
                    style: {
                      ...serif,
                      color: band,
                      fontSize: "1.25rem"
                    },
                    children: r.title
                  }), _jsx("p", {
                    className: "text-xs mt-1",
                    style: {
                      color: INK.muted
                    },
                    children: r.effect
                  })]
                }) : _jsx("p", {
                  className: "text-xs",
                  style: {
                    color: INK.muted
                  },
                  children: "Held its ground — no roll."
                })]
              });
            };
            return _jsx("div", {
              className: "fixed inset-0 flex items-center justify-center px-4 py-6",
              style: {
                zIndex: 60,
                backgroundColor: "rgba(6,10,13,0.92)"
              },
              onClick: e => {
                if (e.target === e.currentTarget) setMatchups(null);
              },
              children: _jsxs("div", {
                className: "rounded w-full flex flex-col",
                style: {
                  backgroundColor: INK.night,
                  border: `1px solid ${INK.rule}`,
                  maxWidth: 940,
                  maxHeight: "92vh"
                },
                children: [_jsxs("div", {
                  className: "px-6 py-4 flex items-baseline gap-3",
                  style: {
                    borderBottom: `1px solid ${INK.rule}`
                  },
                  children: [_jsx("h2", {
                    style: {
                      ...serif,
                      fontSize: "1.7rem",
                      color: INK.paper
                    },
                    children: battles.length === 0 ? "No battles this round" : battles.length === 1 ? "One battle to fight" : `${battles.length} battles to fight`
                  }), _jsxs("span", {
                    className: "text-sm",
                    style: {
                      color: INK.muted
                    },
                    children: ["Round ", campaign.round]
                  })]
                }), _jsxs("div", {
                  className: "px-6 py-4 overflow-y-auto",
                  style: {
                    minHeight: 0
                  },
                  children: [battles.map(b => _jsxs("div", {
                    className: "mb-5 rounded",
                    style: {
                      border: `1px solid ${INK.rule}`
                    },
                    children: [_jsxs("div", {
                      className: "px-4 py-2",
                      style: {
                        borderBottom: `1px solid ${INK.rule}`
                      },
                      children: [_jsx("p", {
                        style: {
                          ...serif,
                          fontSize: "1.45rem",
                          color: INK.accent
                        },
                        children: battleLabel(b)
                      }), motiveOf(b) && _jsxs("p", {
                        className: "text-sm",
                        style: {
                          color: "#d0a04a"
                        },
                        children: [motiveOf(b).name, whyOf(b) && _jsxs("span", {
                          style: {
                            color: INK.paper,
                            opacity: 0.75
                          },
                          children: [" — ", whyOf(b)]
                        })]
                      }), scenarioOf(b) && (() => {
                        const sc = scenarioOf(b);
                        const bio = b.region ? biomeOf(b.region) : null;
                        /* In a pass the ground and the deployment
                           share a name; saying it twice in one
                           line reads like a mistake. */
                        const same = bio && bio.name.toLowerCase() === sc.deployment.name.toLowerCase();
                        return _jsx("p", {
                          className: "text-xs mt-1",
                          style: {
                            color: INK.muted
                          },
                          children: [`${sc.points} pts`, `${sc.rounds} rounds`, bio ? bio.name : null, same ? null : sc.deployment.name, sc.rolled ? `${sc.happening.name}: ${sc.rolled.name}` : sc.happening.name].filter(Boolean).join(" · ")
                        });
                      })()]
                    }), _jsx("div", {
                      className: "px-4 py-4 flex flex-wrap items-start",
                      style: {
                        gap: 20
                      },
                      children: (b.generals || []).map((gid, i) => [i > 0 ? _jsx("span", {
                        className: "self-center shrink-0",
                        style: {
                          ...serif,
                          color: INK.muted,
                          fontSize: "1.2rem"
                        },
                        children: "v"
                      }, `v-${gid}`) : null, _jsx(Side, {
                        gid: gid
                      }, gid)])
                    })]
                  }, battleKey(b))), unopposed.length > 0 && _jsxs("div", {
                    className: "mt-1",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: INK.muted,
                        letterSpacing: "0.08em"
                      },
                      children: "Marched unopposed"
                    }), unopposed.map(m => {
                      const g = byId(m.generalId);
                      const r = m.roll;
                      return _jsxs("p", {
                        className: "text-sm mb-1 flex items-center gap-2 flex-wrap",
                        children: [_jsx("span", {
                          className: "rounded-sm shrink-0",
                          style: {
                            width: 11,
                            height: 14,
                            backgroundColor: g?.color || INK.rule
                          }
                        }), _jsx("span", {
                          style: {
                            color: INK.paper
                          },
                          children: g?.name
                        }), _jsxs("span", {
                          style: {
                            color: INK.muted
                          },
                          children: ["took ", territoryName(m.to)]
                        }), r && _jsxs("span", {
                          style: {
                            color: BAND_COLOR[bandOf(r.n)]
                          },
                          children: ["· ", r.title]
                        })]
                      }, m.generalId);
                    })]
                  }), ((turn.reveal || {}).challenges || []).length > 0 && _jsxs("div", {
                    className: "mb-5",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: "#6f9c57",
                        letterSpacing: "0.08em"
                      },
                      children: "Trouble in the tribe"
                    }), (turn.reveal.challenges || []).map(ch => {
                      const g = campaign.generals.find(x => x.id === ch.generalId);
                      const w = waaaghOf(campaign, ch.generalId);
                      return _jsxs("p", {
                        className: "text-sm mb-1",
                        style: {
                          color: INK.paper
                        },
                        children: [_jsx("span", {
                          style: {
                            color: g?.color
                          },
                          children: "■"
                        }), " ", ch.challenger, " reckons he could do a better job than ", w.boss || `${g?.name}'s boss`, " — ", ch.restless, " rounds without a scrap is long enough for anyone to start thinking."]
                      }, ch.generalId);
                    })]
                  }), ((turn.reveal || {}).calledTourneys || []).length > 0 && _jsxs("div", {
                    className: "mb-5",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: "#d0a04a",
                        letterSpacing: "0.08em"
                      },
                      children: "The tiltyards"
                    }), (turn.reveal.calledTourneys || []).map(tn => {
                      const g = campaign.generals.find(x => x.id === tn.generalId);
                      return _jsxs("p", {
                        className: "text-sm mb-1",
                        style: {
                          color: INK.paper
                        },
                        children: [_jsx("span", {
                          style: {
                            color: g?.color
                          },
                          children: "■"
                        }), " ", g?.name, " calls a tourney at", " ", territoryName(tn.region), " — the camp does not rot, and three knights ride."]
                      }, tn.generalId);
                    })]
                  }), ((turn.reveal || {}).favourMoves || []).length > 0 && _jsxs("div", {
                    className: "mb-5",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: "#6f9c57",
                        letterSpacing: "0.08em"
                      },
                      children: "The favour of Athel Loren"
                    }), (turn.reveal.favourMoves || []).map(fm => {
                      const g = campaign.generals.find(x => x.id === fm.generalId);
                      const st = favourStep(fm.to);
                      const up = fm.to > fm.from;
                      return _jsxs("div", {
                        className: "mb-2",
                        children: [_jsxs("p", {
                          className: "text-sm",
                          style: {
                            color: INK.paper
                          },
                          children: [_jsx("span", {
                            style: {
                              color: g?.color
                            },
                            children: "■"
                          }), " ", g?.name, " —", " ", up ? "the wild places answer, and the forest leans closer" : "tilled and blighted ground, and the forest draws back"]
                        }), _jsx("p", {
                          className: "text-sm mt-1",
                          style: {
                            ...serif,
                            fontSize: "1.1rem",
                            color: up ? "#6f9c57" : "#c9683f"
                          },
                          children: st.name
                        }), _jsx("p", {
                          className: "text-sm leading-snug",
                          style: {
                            color: INK.muted
                          },
                          children: st.table
                        })]
                      }, fm.generalId);
                    })]
                  }), ((turn.reveal || {}).rotted || []).length > 0 && _jsxs("div", {
                    className: "mb-5",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: "#c9683f",
                        letterSpacing: "0.08em"
                      },
                      children: "The idle camps"
                    }), (turn.reveal.rotted || []).map(rt => {
                      const g = campaign.generals.find(x => x.id === rt.generalId);
                      return _jsxs("div", {
                        className: "mb-3",
                        children: [_jsxs("p", {
                          className: "text-sm",
                          style: {
                            color: INK.paper
                          },
                          children: [_jsx("span", {
                            style: {
                              color: g?.color
                            },
                            children: "■"
                          }), " ", g?.name, "’s camp at", " ", territoryName(rt.region), " — ", rt.idle, " rounds in the same place"]
                        }), _jsx("p", {
                          className: "text-sm mt-1",
                          style: {
                            ...serif,
                            fontSize: "1.1rem",
                            color: "#c9683f"
                          },
                          children: rt.roll.title
                        }), _jsx("p", {
                          className: "text-sm leading-snug",
                          style: {
                            color: INK.muted
                          },
                          children: rt.roll.effect
                        })]
                      }, rt.generalId);
                    })]
                  }), ((turn.reveal || {}).tookGround || []).length > 0 && _jsxs("div", {
                    className: "mb-5",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: INK.muted,
                        letterSpacing: "0.08em"
                      },
                      children: "Ground taken"
                    }), (turn.reveal.tookGround || []).map(tg => {
                      const g = campaign.generals.find(x => x.id === tg.generalId);
                      const was = tg.from ? campaign.generals.find(x => x.id === tg.from) : null;
                      return _jsxs("p", {
                        className: "text-sm leading-snug mb-1",
                        style: {
                          color: INK.paper
                        },
                        children: [_jsx("span", {
                          style: {
                            color: g?.color
                          },
                          children: "■"
                        }), " ", g?.name, " takes ", territoryName(tg.region), was ? ` from ${was.name}` : " — it was unclaimed", "."]
                      }, tg.generalId + tg.region);
                    })]
                  }), ((turn.reveal || {}).brokenClaims || []).length > 0 && _jsxs("div", {
                    className: "mb-5",
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: INK.muted,
                        letterSpacing: "0.08em"
                      },
                      children: "Claims contested"
                    }), (turn.reveal.brokenClaims || []).map(bc => {
                      const g = campaign.generals.find(x => x.id === bc.generalId);
                      return _jsxs("p", {
                        className: "text-sm leading-snug mb-1",
                        style: {
                          color: INK.paper
                        },
                        children: [_jsx("span", {
                          style: {
                            color: g?.color
                          },
                          children: "■"
                        }), " ", g?.name, "’s claim on ", territoryName(bc.region), " fails —", " ", bc.by.map(id => campaign.generals.find(x => x.id === id)?.name || "someone").join(" and "), " ", "marched in. The ground stays where it was; the battle decides it."]
                      }, bc.generalId);
                    })]
                  }), battles.length === 0 && unopposed.length === 0 && ((turn.reveal || {}).tookGround || []).length === 0 && ((turn.reveal || {}).rotted || []).length === 0 && ((turn.reveal || {}).calledTourneys || []).length === 0 && ((turn.reveal || {}).challenges || []).length === 0 && ((turn.reveal || {}).favourMoves || []).length === 0 && ((turn.reveal || {}).brokenClaims || []).length === 0 && _jsx("p", {
                    className: "text-sm",
                    style: {
                      color: INK.muted
                    },
                    children: "Every general held their ground."
                  })]
                }), _jsx("div", {
                  className: "px-6 py-3 flex justify-end",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: _jsx("button", {
                    onClick: () => setMatchups(null),
                    className: "rounded px-5 py-2 text-sm",
                    style: ghost,
                    children: "Close"
                  })
                })]
              })
            });
          })(), meLoaded && !me && !skipMe && !editing && !routing && _jsx("div", {
            className: "absolute inset-0 flex items-center justify-center px-4",
            style: {
              zIndex: 30,
              backgroundColor: "rgba(8,12,15,0.93)"
            },
            children: _jsxs("div", {
              className: "w-full",
              style: {
                maxWidth: 420
              },
              children: [_jsx("p", {
                style: {
                  ...serif,
                  fontSize: "1.5rem",
                  color: INK.paper,
                  marginBottom: 4
                },
                children: "Who's playing on this device?"
              }), _jsx("p", {
                className: "text-sm mb-5",
                style: {
                  color: INK.muted
                },
                children: "Pick once and this device remembers you. It's how the map knows whose turn it is."
              }), _jsx("div", {
                className: "flex flex-col gap-2 overflow-y-auto",
                style: {
                  maxHeight: "58vh"
                },
                children: campaign.generals.map(g => _jsxs("button", {
                  onClick: () => chooseMe(g.id),
                  className: "flex items-center gap-3 rounded px-3 py-2 text-left bg-transparent",
                  style: {
                    border: `1px solid ${g.color}`,
                    cursor: "pointer"
                  },
                  children: [_jsx("svg", {
                    width: "30",
                    height: "37",
                    viewBox: "0 0 46 56",
                    className: "shrink-0",
                    children: _jsx(Shield, {
                      uid: `pick-me-${g.id}`,
                      x: 23,
                      y: 28,
                      w: 44,
                      color: g.color,
                      heraldry: heraldry[g.id],
                      initial: g.name.trim().charAt(0).toUpperCase()
                    })
                  }), _jsxs("span", {
                    className: "min-w-0",
                    children: [_jsx("span", {
                      className: "block text-sm truncate",
                      style: {
                        color: INK.paper
                      },
                      children: g.name
                    }), g.faction && _jsx("span", {
                      className: "block text-xs truncate",
                      style: {
                        color: INK.muted
                      },
                      children: g.faction
                    })]
                  })]
                }, g.id))
              }), _jsx("button", {
                onClick: () => setSkipMe(true),
                className: "w-full rounded py-2 text-xs mt-4",
                style: ghost,
                children: "Not playing — just looking"
              })]
            })
          }), !editing && !routing && _jsxs("div", {
            className: "absolute rounded",
            style: {
              ...sheet(phone && showCampaign ? {
                /* On a phone there is no room to float a box
                   over the map and no second column to share
                   an edge with, so it takes the screen while
                   it is open. Folded shut it is a bar across
                   the top, or there would be no way back to
                   the map. */
                position: "fixed",
                zIndex: 40,
                inset: 0,
                width: "auto",
                maxWidth: "none",
                maxHeight: "none",
                borderRadius: 0,
                overflowY: "auto"
              } : phone ? {
                position: "fixed",
                zIndex: 40,
                top: 0,
                left: 0,
                right: 0,
                width: "auto",
                maxWidth: "none",
                borderRadius: 0
              } : {
                position: "absolute",
                zIndex: 6,
                right: 14,
                top: 14,
                width: 330,
                maxWidth: "calc(100% - 28px)",
                /* Share the right-hand edge with the army panel
                   below: this keeps to the top portion so the two
                   never overlap. */
                maxHeight: armySel && !march ? "38%" : "calc(100% - 28px)",
                overflowY: "auto"
              }),
              backgroundColor: INK.panel,
              border: `1px solid ${turn.running ? INK.accent : INK.rule}`,
              boxShadow: "0 12px 34px rgba(0,0,0,0.5)"
            },
            children: [_jsxs("div", {
              className: "flex items-center justify-between px-3 py-2",
              style: {
                borderBottom: showCampaign ? `1px solid ${INK.rule}` : "none"
              },
              children: [_jsxs("span", {
                style: {
                  ...serif,
                  fontSize: "1rem",
                  color: INK.paper
                },
                children: ["Round ", campaign.round, turn.running && _jsx("span", {
                  className: "text-xs",
                  style: {
                    color: INK.muted
                  },
                  children: " · in play"
                })]
              }), _jsx("button", {
                onClick: () => setShowCampaign(v => !v),
                className: "text-sm bg-transparent border-none",
                style: {
                  color: INK.muted,
                  cursor: "pointer",
                  minWidth: 32,
                  minHeight: 32,
                  padding: 0
                },
                "aria-label": "Toggle campaign panel",
                children: showCampaign ? "▾" : "▸"
              })]
            }), showCampaign && _jsxs("div", {
              className: "px-3 py-3 flex flex-col gap-3",
              children: [_jsxs("div", {
                children: [_jsx("div", {
                  className: "text-xs mb-1",
                  style: {
                    color: INK.muted
                  },
                  children: !me ? "Who is on this device?" : isHost ? "You are playing as — tap to change" : "You are playing as"
                }), me && !canPickAgain ? _jsxs("div", {
                  className: "flex items-center gap-2",
                  children: [_jsx("span", {
                    className: "rounded px-2 py-1 text-xs",
                    style: {
                      backgroundColor: meGeneral?.color || INK.rule,
                      color: INK.night,
                      border: `1px solid ${meGeneral?.color || INK.rule}`
                    },
                    children: meGeneral?.name || "—"
                  }), _jsx("button", {
                    onClick: () => {
                      const ok = window.confirm(`You are signed in as ${meGeneral?.name}.`);
                      if (ok) {
                        setSkipMe(false);
                        chooseMe(null);
                      }
                    },
                    className: "text-xs bg-transparent border-none p-0",
                    style: {
                      color: INK.muted,
                      cursor: "pointer",
                      textDecoration: "underline"
                    },
                    children: "not you?"
                  })]
                }) : _jsx("div", {
                  className: "flex gap-1 flex-wrap",
                  children: campaign.generals.map(g => _jsx("button", {
                    onClick: () => {
                      setSkipMe(false);
                      if (released.includes(me)) release(me, false);
                      chooseMe(me === g.id ? null : g.id);
                    },
                    className: "rounded px-2 py-1 text-xs",
                    style: {
                      backgroundColor: me === g.id ? g.color : "transparent",
                      color: me === g.id ? INK.night : INK.muted,
                      border: `1px solid ${me === g.id ? g.color : INK.rule}`,
                      cursor: "pointer"
                    },
                    children: g.name
                  }, g.id))
                })]
              }), !turn.running ? _jsxs(_Fragment, {
                children: [_jsx("div", {
                  className: "text-xs",
                  style: {
                    color: INK.paper
                  },
                  children: campaign.generals.map((g, i) => _jsxs("span", {
                    children: [i > 0 && _jsx("span", {
                      style: {
                        color: INK.muted
                      },
                      children: " → "
                    }), _jsx("span", {
                      style: {
                        color: g.color
                      },
                      children: "■"
                    }), " ", g.name]
                  }, g.id))
                }), _jsx("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: "Turn order. Change it with the arrows in the Armies panel."
                }), isHost ? _jsxs("button", {
                  onClick: startCampaign,
                  className: "w-full rounded py-2 text-sm",
                  style: {
                    backgroundColor: INK.accent,
                    color: INK.night,
                    border: "none",
                    cursor: "pointer"
                  },
                  children: ["Start round ", campaign.round]
                }) : _jsxs("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: ["Waiting for ", hostName, " to start round ", campaign.round, "."]
                })]
              }) : battles.length > 0 || (turn.tourneys || []).length > 0 || (turn.challenges || []).length > 0 || campaign.generals.some(g => isChaos(g) && gloryOf(campaign, g.id).pending > 0) ? _jsxs(_Fragment, {
                children: [battles.length > 0 && _jsxs("div", {
                  className: "flex items-baseline gap-2 flex-wrap",
                  children: [_jsxs("p", {
                    className: "text-sm flex-1",
                    style: {
                      color: "#e08a6a"
                    },
                    children: [battles.length, " battle", battles.length === 1 ? "" : "s", " to settle."]
                  }), _jsx("button", {
                    onClick: () => setMatchups({
                      battles,
                      moves: (turn.reveal || {}).moves || []
                    }),
                    className: "text-xs rounded px-2 py-1",
                    style: ghost,
                    children: "Show the matchups"
                  })]
                }), (turn.tourneys || []).map(tn => {
                  const g = campaign.generals.find(x => x.id === tn.generalId);
                  if (!g) return null;
                  const mine = me === tn.generalId || isHost;
                  return mine ? _jsxs("button", {
                    onClick: () => setTilt(newTourney(tn.generalId, tn.region, (campaign.retinue || {})[tn.generalId])),
                    className: "w-full rounded py-2 text-sm",
                    style: {
                      backgroundColor: "transparent",
                      color: "#d0a04a",
                      border: "1px solid #d0a04a",
                      cursor: "pointer"
                    },
                    children: ["Ride the tourney at ", territoryName(tn.region), me !== tn.generalId ? ` — for ${g.name}` : ""]
                  }, `t-${tn.generalId}`) : _jsxs("p", {
                    className: "text-xs leading-snug",
                    style: {
                      color: "#d0a04a"
                    },
                    children: [g.name, " has called a tourney at ", territoryName(tn.region), "."]
                  }, `t-${tn.generalId}`);
                }), campaign.generals.filter(g => isChaos(g) && gloryOf(campaign, g.id).pending > 0).map(g => {
                  const gl = gloryOf(campaign, g.id);
                  const mine = me === g.id || isHost;
                  const p = patronOf(g);
                  return mine ? _jsxs("button", {
                    onClick: () => {
                      setGodsLog(null);
                      setGodsAt(g.id);
                    },
                    className: "w-full rounded py-2 text-sm",
                    style: {
                      backgroundColor: "transparent",
                      color: g.color,
                      border: `1px solid ${g.color}`,
                      cursor: "pointer"
                    },
                    children: [p.name, " is watching ", gl.champion, gl.pending > 1 ? ` — ${gl.pending} to answer` : "", me !== g.id ? ` — for ${g.name}` : ""]
                  }, `gods-${g.id}`) : _jsxs("p", {
                    className: "text-xs leading-snug",
                    style: {
                      color: g.color
                    },
                    children: [p.name, " is watching ", g.name, "'s champion."]
                  }, `gods-${g.id}`);
                }), (turn.challenges || []).map(ch => {
                  const g = campaign.generals.find(x => x.id === ch.generalId);
                  if (!g) return null;
                  const mine = me === ch.generalId || isHost;
                  return mine ? _jsxs("button", {
                    onClick: () => {
                      setChallengeLog(null);
                      setChallengeAt(ch.generalId);
                    },
                    className: "w-full rounded py-2 text-sm",
                    style: {
                      backgroundColor: "transparent",
                      color: "#6f9c57",
                      border: "1px solid #6f9c57",
                      cursor: "pointer"
                    },
                    children: [ch.challenger, " fancies the job", me !== ch.generalId ? ` — for ${g.name}` : ""]
                  }, `c-${ch.generalId}`) : _jsxs("p", {
                    className: "text-xs leading-snug",
                    style: {
                      color: "#6f9c57"
                    },
                    children: ["Somebody in ", g.name, "'s tribe fancies the job."]
                  }, `c-${ch.generalId}`);
                }), battles.map(b => _jsxs("button", {
                  onClick: () => {
                    setBattleAt(battleKey(b));
                    setVictors([]);
                    setRetreatPick({});
                    setTakeRegion(true);
                    setTallyStep(false);
                    setBattleNote("");
                    setTally(Object.fromEntries(b.generals.map(gid => [gid, blankLine()])));
                  },
                  className: "w-full rounded py-2 text-sm",
                  style: {
                    backgroundColor: "#9c2b2f",
                    color: INK.paper,
                    border: "none",
                    cursor: "pointer"
                  },
                  children: [battleLabel(b), " — ", b.generals.length, " armies"]
                }, battleKey(b)))]
              }) : turn.reveal ? _jsxs(_Fragment, {
                children: [turn.reveal.moves.map(m => {
                  const g = campaign.generals.find(x => x.id === m.generalId);
                  if (!g) return null;
                  return _jsxs("div", {
                    className: "text-xs leading-snug",
                    children: [_jsx("span", {
                      style: {
                        color: g.color
                      },
                      children: "■"
                    }), " ", _jsx("span", {
                      style: {
                        color: INK.paper
                      },
                      children: g.name
                    }), " ", m.held ? _jsx("span", {
                      style: {
                        color: INK.muted
                      },
                      children: "held position."
                    }) : _jsxs(_Fragment, {
                      children: [_jsxs("span", {
                        style: {
                          color: INK.muted
                        },
                        children: ["to ", territoryName(m.to), m.kind ? ` by ${ROUTE_STYLES[m.kind].label.toLowerCase()}` : "", "."]
                      }), " ", _jsx("span", {
                        style: {
                          color: BAND_COLOR[bandOf(m.roll.n)]
                        },
                        children: m.roll.title
                      })]
                    })]
                  }, m.generalId);
                }), isHost ? _jsxs("button", {
                  onClick: endRound,
                  className: "w-full rounded py-2 text-sm",
                  style: {
                    backgroundColor: INK.accent,
                    color: INK.night,
                    border: "none",
                    cursor: "pointer"
                  },
                  children: ["Begin round ", campaign.round + 1]
                }) : _jsxs("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: [hostName, " will begin round ", campaign.round + 1, "."]
                })]
              }) : allOrdered ? _jsxs(_Fragment, {
                children: [_jsx("p", {
                  className: "text-sm",
                  style: {
                    color: INK.paper
                  },
                  children: "All orders are in."
                }), isHost ? _jsx("button", {
                  onClick: revealRound,
                  className: "w-full rounded py-2 text-sm",
                  style: {
                    backgroundColor: INK.accent,
                    color: INK.night,
                    border: "none",
                    cursor: "pointer"
                  },
                  children: "Reveal the round"
                }) : _jsxs("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: ["All orders are in. ", hostName, " reveals the round."]
                })]
              }) : _jsxs(_Fragment, {
                children: [_jsx("p", {
                  className: "text-sm",
                  style: {
                    color: INK.paper
                  },
                  children: myTurn ? "Your orders" : `Waiting for ${currentGeneral?.name}`
                }), _jsx("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: myTurn ? "Select your army to march it, hold, or claim the ground it stands on. No one sees your order until the reveal." : "The map will update once all orders are in."
                }), _jsx("div", {
                  className: "flex gap-1 flex-wrap",
                  children: campaign.generals.map(g => _jsxs("span", {
                    className: "text-xs rounded px-2 py-1",
                    style: {
                      color: orders[g.id] ? INK.night : INK.muted,
                      backgroundColor: orders[g.id] ? g.color : "transparent",
                      border: `1px solid ${orders[g.id] ? g.color : INK.rule}`
                    },
                    children: [g.name, orders[g.id] ? " ✓" : ""]
                  }, g.id))
                })]
              }), turn.running && isHost && _jsx("button", {
                onClick: stopCampaign,
                className: "w-full rounded py-1 text-xs",
                style: ghost,
                children: "Stop the round"
              })]
            })]
          }), tilt && (() => {
            const t = tilt;
            const g = campaign.generals.find(x => x.id === t.generalId);
            const me = t.mine[t.j],
              them = t.theirs[t.j];
            const j = t.jousts[t.j];
            const open = ploysFor(me, j.crestGone.mine);
            const tail = t.log.slice(-9);
            const Knight = ({
              k,
              mineSide
            }) => _jsxs("div", {
              className: "flex-1 min-w-0",
              style: {
                minWidth: 190
              },
              children: [mineSide ? _jsx("input", {
                value: k.name,
                onChange: e => renameKnight(t.generalId, t.j, e.target.value),
                "aria-label": "This knight's name",
                className: "w-full bg-transparent",
                style: {
                  ...serif,
                  fontSize: "1.2rem",
                  color: g?.color || INK.paper,
                  border: "none",
                  borderBottom: `1px dashed ${INK.rule}`,
                  padding: 0
                }
              }) : _jsx("div", {
                className: "truncate",
                style: {
                  ...serif,
                  fontSize: "1.2rem",
                  color: INK.paper
                },
                children: k.name
              }), mineSide && ((k.honours || []).length > 0 || (k.disgraces || []).length > 0) && _jsxs("div", {
                className: "text-xs mt-0.5",
                children: [(k.honours || []).map((h, i) => _jsx("span", {
                  style: {
                    color: "#d0a04a"
                  },
                  className: "mr-2",
                  children: HONOURS[h - 1].name
                }, `h${i}`)), (k.disgraces || []).map((dd, i) => _jsx("span", {
                  style: {
                    color: "#c9683f"
                  },
                  className: "mr-2",
                  children: DISGRACES[dd - 1].name
                }, `d${i}`))]
              }), _jsxs("div", {
                className: "text-xs",
                style: {
                  color: "#d0a04a"
                },
                children: [VIRTUES[k.virtue - 1].name, _jsxs("span", {
                  style: {
                    color: INK.muted
                  },
                  children: [" · ", k.favours, " favour", k.favours === 1 ? "" : "s", " left"]
                })]
              }), _jsx("div", {
                className: "text-xs mt-0.5",
                style: {
                  color: INK.muted
                },
                children: VIRTUES[k.virtue - 1].note
              }), _jsxs("div", {
                className: "text-xs mt-1",
                style: {
                  color: k.out ? "#c9683f" : INK.muted
                },
                children: [k.out ? "Carried from the field" : k.wounds ? "Wounded, and still in the saddle" : "Unhurt", " · ", j.lances[mineSide ? "mine" : "theirs"], " lance", j.lances[mineSide ? "mine" : "theirs"] === 1 ? "" : "s", " broken"]
              })]
            });
            return _jsx("div", {
              className: "fixed inset-0 flex items-center justify-center px-4 py-5",
              style: {
                zIndex: 60,
                backgroundColor: "rgba(6,10,13,0.93)"
              },
              onClick: e => {
                if (e.target === e.currentTarget && t.done) endTourney(t);
              },
              children: _jsxs("div", {
                className: "rounded w-full flex flex-col",
                style: {
                  backgroundColor: INK.panel,
                  border: "1px solid #d0a04a",
                  boxShadow: "0 16px 44px rgba(0,0,0,0.65)",
                  maxWidth: 940,
                  maxHeight: "94vh"
                },
                children: [_jsxs("div", {
                  className: "px-5 pt-4 pb-3",
                  style: {
                    borderBottom: `1px solid ${INK.rule}`
                  },
                  children: [_jsxs("div", {
                    style: {
                      ...serif,
                      fontSize: "1.6rem",
                      color: INK.paper
                    },
                    children: ["The tourney at ", territoryName(t.region)]
                  }), _jsxs("div", {
                    className: "text-sm mt-1",
                    style: {
                      color: INK.muted
                    },
                    children: [g?.name, " against the knights of ", t.house, " · joust ", Math.min(t.j + 1, 3), " of 3", !t.done && ` · pass ${t.pass + 1} of 3`, " · ", t.jousts.filter(x => x.winner === "mine").length, "–", t.jousts.filter(x => x.winner === "theirs").length]
                  })]
                }), _jsxs("div", {
                  className: "px-5 py-4 overflow-y-auto",
                  style: {
                    flex: "1 1 auto",
                    minHeight: 0
                  },
                  children: [_jsxs("div", {
                    className: "flex flex-wrap items-start mb-4",
                    style: {
                      gap: 20
                    },
                    children: [_jsx(Knight, {
                      k: me,
                      mineSide: true
                    }), _jsx("span", {
                      className: "self-center shrink-0",
                      style: {
                        ...serif,
                        color: INK.muted,
                        fontSize: "1.2rem"
                      },
                      children: "v"
                    }), _jsx(Knight, {
                      k: them
                    })]
                  }), tail.length > 0 && _jsx("div", {
                    className: "rounded px-3 py-2 mb-3",
                    style: {
                      backgroundColor: INK.panelHi,
                      border: `1px solid ${INK.rule}`
                    },
                    children: tail.map((line, i) => _jsx("p", {
                      className: "text-sm leading-snug",
                      style: {
                        color: i === tail.length - 1 ? INK.paper : INK.muted
                      },
                      children: line
                    }, i))
                  }), !t.done && _jsxs(_Fragment, {
                    children: [_jsx("p", {
                      className: "text-sm mb-2",
                      style: {
                        ...caps,
                        color: INK.muted
                      },
                      children: "Level your lance"
                    }), open.map(p => _jsxs("button", {
                      onClick: () => setTilt(resolvePass(t, p.n)),
                      className: "w-full text-left rounded px-3 py-2 mb-1 bg-transparent",
                      style: {
                        border: `1px solid ${INK.rule}`,
                        cursor: "pointer"
                      },
                      children: [_jsx("span", {
                        className: "block",
                        style: {
                          ...serif,
                          fontSize: "1.1rem",
                          color: INK.paper
                        },
                        children: p.name
                      }), _jsx("span", {
                        className: "block text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: p.note
                      })]
                    }, p.n))]
                  })]
                }), _jsx("div", {
                  className: "px-5 py-3 flex items-center gap-3 flex-wrap",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: t.done ? _jsxs(_Fragment, {
                    children: [(() => {
                      const o = t.outcome || {
                        kind: "none"
                      };
                      const who = o.knight !== undefined ? t.roster[o.knight].name : null;
                      const mark = o.kind === "honour" ? HONOURS[o.mark - 1] : o.kind === "disgrace" || o.kind === "redeem" ? DISGRACES[o.mark - 1] : null;
                      const tone = o.kind === "disgrace" ? "#c9683f" : "#d0a04a";
                      return _jsxs("span", {
                        className: "flex-1 min-w-0 text-sm",
                        style: {
                          color: INK.paper
                        },
                        children: [_jsx("span", {
                          style: {
                            ...serif,
                            fontSize: "1.2rem",
                            color: tone
                          },
                          children: t.result === "win" ? "The day is yours." : t.result === "draw" ? "Honours even." : "The visitors take the day."
                        }), " ", o.kind === "honour" && _jsxs(_Fragment, {
                          children: [who, " is raised before the court — ", _jsx("span", {
                            style: {
                              color: tone
                            },
                            children: mark.name
                          }), ": ", mark.effect]
                        }), o.kind === "redeem" && _jsxs(_Fragment, {
                          children: [who, " rides out from under ", _jsx("span", {
                            style: {
                              color: tone
                            },
                            children: mark.name
                          }), ". The mark is struck from the rolls."]
                        }), o.kind === "disgrace" && _jsxs(_Fragment, {
                          children: [who, " is marked by it — ", _jsx("span", {
                            style: {
                              color: tone
                            },
                            children: mark.name
                          }), ": ", mark.effect, " It stands until won back at another tourney."]
                        }), o.kind === "none" && (o.full ? "Your knights are already as honoured as the lists can make them." : "Nothing is won and nothing is lost. Everyone rides home as they came.")]
                      });
                    })(), _jsx("button", {
                      onClick: () => endTourney(t),
                      className: "rounded py-2 px-4 text-sm",
                      style: {
                        backgroundColor: "#d0a04a",
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Leave the field"
                    })]
                  }) : _jsxs("span", {
                    className: "text-xs",
                    style: {
                      color: INK.muted
                    },
                    children: ["Both lances are levelled at once — choose, and the knights of ", t.house, " choose with you."]
                  })
                })]
              })
            });
          })(), briefAt && (() => {
            const b = battles.find(x => battleKey(x) === briefAt);
            if (!b) return null;
            const sc = scenarioFor(b, musterOf(campaign));
            if (!sc) return null;
            const gens = b.generals.map(gid => campaign.generals.find(g => g.id === gid)).filter(Boolean);
            const bio = b.region ? biomeOf(b.region) : null;
            const names = ids => (ids || []).map(id => campaign.generals.find(g => g.id === id)?.name).filter(Boolean).join(" and ");
            const PAPER = "#f4ecd8",
              INKD = "#2e2a24",
              FAINT = "#6b6050",
              RULE = "#cdbf9f";
            const H = ({
              children
            }) => _jsx("h3", {
              style: {
                ...serif,
                fontSize: "1.05rem",
                color: INKD,
                margin: "0 0 2px",
                borderBottom: `1px solid ${RULE}`,
                paddingBottom: 2,
                letterSpacing: "0.01em"
              },
              children: children
            });
            const P = ({
              children,
              muted
            }) => _jsx("p", {
              style: {
                fontSize: "0.86rem",
                lineHeight: 1.42,
                color: muted ? FAINT : INKD,
                margin: "3px 0"
              },
              children: children
            });
            const notesFor = g => {
              const out = [];
              if (isWoodElf(g)) {
                const st = favourStep(favourOf(campaign, g.id));
                out.push([st.name, st.table]);
              }
              if (isGreenskin(g)) {
                const w = waaaghOf(campaign, g.id);
                if (w.size >= WAAAGH_TIERS[1].at) out.push([`${w.boss} — ${WAAAGH_TIERS[tierIndex(w.size)].name}`, WAAAGH_TIERS.slice(1, tierIndex(w.size) + 1).map(t => t.gain).join(" ")]);
              }
              if (isBretonnian(g)) {
                for (const k of (campaign.retinue || {})[g.id] || []) {
                  const bits = [...(k.honours || []).map(n => `${HONOURS[n - 1].name}: ${HONOURS[n - 1].effect}`), ...(k.disgraces || []).map(n => `${DISGRACES[n - 1].name}: ${DISGRACES[n - 1].effect}`)];
                  if (bits.length) out.push([k.name, bits.join(" ")]);
                }
              }
              if (isHighElf(g)) {
                const r = rollOf(campaign, g.id);
                const d = r.declared && DEEDS.find(x => x.n === r.declared.deed);
                if (d) out.push([`Declares ${d.name}`, `${d.needs} ${r.declared.purpose === "redeem" ? "Declared to clear his name." : d.gain}`]);
                const bits = [...r.inscribed.map(n => `${DEEDS[n - 1].name}: ${DEEDS[n - 1].gain}`), ...r.broken.map(n => `${BROKEN_WORDS[n - 1].name}: ${BROKEN_WORDS[n - 1].effect}`)];
                if (bits.length) out.push([r.name || "On the Roll", bits.join(" ")]);
              }
              if (isChaos(g)) {
                const gl = gloryOf(campaign, g.id);
                if (gl.gifts.length) out.push([`${gl.champion} — ${gl.gifts.length} ${patronOf(g).gifts}`, gl.gifts.map(x => x.note).filter(Boolean).join(" · ") || "Borne from the Gaze of the Gods."]);
              }
              const eff = (campaign.effects || {})[g.id];
              if (eff) out.push([eff.title, eff.effect]);
              return out;
            };

            /* The live record. Trove and landmark values move if the
               motive or the Chaos of War says they do, so the quick
               buttons always offer what this battle is actually
               paying. */
            const lv = liveOf(campaign, briefAt);
            const tot = liveTotals(lv, b.generals);
            const rich = b.motive && b.motive.key === "lost-riches";
            const troveVP = rich ? 20 : 10;
            const markVP = rich ? 50 : 25;
            const leader = [...b.generals].sort((x, y) => tot[y].vp - tot[x].vp);
            const drawn = tot[leader[0]].vp === tot[leader[1] || leader[0]].vp;

            /* The game is over when the last round has been played
               out. Past that it is only still going because somebody
               called Drawn-out Conflict, which the rules allow and
               which has no fixed length — so the rounds keep their
               numbers and the recap simply grows. */
            const over = lv.round > sc.rounds;
            const lastRound = Math.max(sc.rounds, lv.round - 1);
            /* What each side scored in each round, and what they had
               after it. Read off the events, which carry the round
               they were scored in, so nothing extra is stored. */
            const byRound = [];
            const running = Object.fromEntries(b.generals.map(gid => [gid, 0]));
            for (let r = 1; r <= lastRound; r++) {
              const got = {},
                sum = {};
              for (const gid of b.generals) {
                got[gid] = lv.events.filter(e => e.gid === gid && (e.round || 1) === r).reduce((n, e) => n + (e.vp || 0), 0);
                running[gid] += got[gid];
                sum[gid] = running[gid];
              }
              const best = Math.max(...b.generals.map(gid => sum[gid]));
              const tied = b.generals.filter(gid => sum[gid] === best).length > 1;
              byRound.push({
                round: r,
                got,
                sum,
                ahead: tied ? null : b.generals.find(gid => sum[gid] === best)
              });
            }
            /* Who is ahead right now, said in words rather than left
               to be worked out from two numbers. */
            const aheadNow = drawn ? null : leader[0];
            const margin = drawn ? 0 : tot[leader[0]].vp - tot[leader[1] || leader[0]].vp;
            const Tab = ({
              id,
              children
            }) => _jsx("button", {
              onClick: () => setBriefTab(id),
              className: "flex-1 py-2 text-sm",
              style: {
                backgroundColor: briefTab === id ? PAPER : "transparent",
                color: briefTab === id ? INKD : "#cdbf9f",
                border: "none",
                borderBottom: briefTab === id ? "none" : `1px solid ${RULE}`,
                borderRadius: briefTab === id ? "4px 4px 0 0" : 0,
                cursor: "pointer",
                minWidth: 80
              },
              children: children
            });
            return createPortal(_jsx("div", {
              id: "briefing-portal",
              className: "fixed inset-0 overflow-y-auto",
              style: {
                zIndex: 70,
                backgroundColor: "rgba(6,10,13,0.96)",
                padding: "10px 8px 24px"
              },
              children: _jsxs("div", {
                className: "mx-auto",
                style: {
                  maxWidth: 860
                },
                children: [_jsxs("div", {
                  className: "no-print flex items-center gap-2 mb-2 flex-wrap",
                  children: [_jsxs("span", {
                    className: "flex-1 min-w-0 text-sm truncate",
                    style: {
                      color: INK.muted
                    },
                    children: [battleLabel(b), " · ", gens.map(g => g.name).join(" v ")]
                  }), _jsx("button", {
                    onClick: () => setBriefAt(null),
                    className: "rounded py-1.5 px-3 text-sm",
                    style: ghost,
                    children: "Close"
                  })]
                }), _jsxs("div", {
                  className: "no-print flex",
                  style: {
                    gap: 2
                  },
                  children: [_jsx(Tab, {
                    id: "lists",
                    children: "Lists"
                  }), _jsx(Tab, {
                    id: "army",
                    children: "Army"
                  }), _jsx(Tab, {
                    id: "scenario",
                    children: "Scenario"
                  }), _jsx(Tab, {
                    id: "game",
                    children: "The game"
                  })]
                }), briefTab === "army" && (() => {
                  /* Your own army, when you are one of the two
                     fighting: at the table the cards you reach for
                     are your own, and tapping across every time you
                     open the tab is a tax on the obvious case. A
                     choice made by hand still wins — but only while
                     it names somebody in this fight, since it can
                     be left over from a battle you looked at
                     earlier. Worked out once, so the lit button and
                     the cards below it cannot disagree. */
                  const shown = b.generals.includes(armyCardsFor) ? armyCardsFor : b.generals.includes(me) ? me : b.generals[0];
                  const gg = campaign.generals.find(x => x.id === shown);
                  return _jsxs("div", {
                    className: "sheet",
                    style: {
                      backgroundColor: PAPER,
                      color: INKD,
                      padding: "16px 14px 22px",
                      borderRadius: "0 0 2px 2px"
                    },
                    children: [_jsx("div", {
                      className: "no-print flex flex-wrap items-center",
                      style: {
                        gap: 4,
                        marginBottom: 8
                      },
                      children: b.generals.map(gid => {
                        const other = campaign.generals.find(x => x.id === gid);
                        if (!other) return null;
                        const live = shown === gid;
                        return _jsx("button", {
                          onClick: () => setArmyCardsFor(gid),
                          className: "rounded px-3 py-1 text-sm",
                          style: {
                            border: `1px solid ${RULE}`,
                            cursor: "pointer",
                            color: live ? PAPER : INKD,
                            backgroundColor: live ? other.color || INKD : "transparent"
                          },
                          children: other.name
                        }, gid);
                      })
                    }), gg && _jsx(ArmyCards, {
                      general: gg,
                      roster: rosterOf(campaign, shown),
                      catalogue: catalogueOf(campaign, gg.faction || ""),
                      items: itemsOf(campaign, gg.faction || ""),
                      lores: campaign.lores || {},
                      borne: borneBy(campaign, shown),
                      credit: campaign.catalogueCredit || ""
                    })]
                  });
                })(), briefTab === "lists" && _jsxs("div", {
                  className: "sheet",
                  style: {
                    backgroundColor: PAPER,
                    color: INKD,
                    padding: "22px 20px 26px",
                    borderRadius: "0 0 2px 2px"
                  },
                  children: [_jsx(H, {
                    children: "Army lists"
                  }), b.generals.map((gid, i) => {
                    const gg = campaign.generals.find(x => x.id === gid);
                    if (!gg) return null;
                    return _jsx("div", {
                      style: {
                        marginTop: i === 0 ? 4 : 22
                      },
                      children: _jsx(MusterList, {
                        general: gg,
                        roster: rosterOf(campaign, gid),
                        muster: sc.points,
                        catalogue: catalogueOf(campaign, gg.faction || ""),
                        editable: canEditRoster(gid),
                        onAdd: u => addUnit(gid, u),
                        onSet: (rowId, patch) => setUnit(gid, rowId, patch),
                        onDrop: rowId => dropUnit(gid, rowId),
                        tone: "paper"
                      })
                    }, gid);
                  })]
                }), briefTab === "game" && _jsxs("div", {
                  className: "sheet",
                  style: {
                    backgroundColor: PAPER,
                    color: INKD,
                    padding: "18px 16px 22px",
                    borderRadius: "0 0 2px 2px"
                  },
                  children: [_jsxs("div", {
                    className: "flex items-baseline justify-between flex-wrap",
                    style: {
                      gap: 8
                    },
                    children: [_jsxs("div", {
                      children: [_jsxs("div", {
                        style: {
                          ...serif,
                          fontSize: "1.5rem"
                        },
                        children: [over ? `After ${sc.rounds} rounds` : `Round ${lv.round} of ${sc.rounds}`, over && lv.round > sc.rounds + 1 && ` and ${lv.round - sc.rounds - 1} more`]
                      }), _jsxs("div", {
                        style: {
                          ...serif,
                          fontSize: "1.05rem",
                          marginTop: 2,
                          color: aheadNow ? (campaign.generals.find(x => x.id === aheadNow) || {}).color || INKD : INKD
                        },
                        children: [aheadNow ? `${(campaign.generals.find(x => x.id === aheadNow) || {}).name} leads by ${margin}` : `Level on ${tot[leader[0]].vp}`, _jsxs("span", {
                          style: {
                            color: FAINT,
                            fontSize: "0.82rem"
                          },
                          children: [" · ", gens.map(g => `${g.name} ${tot[g.id].vp}`).join(" · ")]
                        })]
                      }), _jsx("div", {
                        style: {
                          fontSize: "0.78rem",
                          color: FAINT
                        },
                        children: "Put points in as they are scored. The battle is filed from this, so there is no tally at the end."
                      })]
                    }), _jsxs("div", {
                      className: "flex gap-1",
                      children: [_jsx("button", {
                        onClick: () => {
                          setArmyCardsFor(me && b.generals.includes(me) ? me : b.generals[0]);
                          setBriefTab("army");
                        },
                        className: "rounded px-3 py-2 text-sm",
                        style: {
                          backgroundColor: "transparent",
                          border: `1px solid ${RULE}`,
                          color: INKD,
                          cursor: "pointer"
                        },
                        children: "View army"
                      }), _jsx("button", {
                        onClick: () => liveRound(briefAt, lv.round - 1),
                        disabled: lv.round <= 1,
                        className: "rounded px-3 py-2 text-sm",
                        style: {
                          backgroundColor: "transparent",
                          border: `1px solid ${RULE}`,
                          color: lv.round <= 1 ? "#bbb096" : INKD,
                          cursor: lv.round <= 1 ? "default" : "pointer"
                        },
                        children: "Back"
                      }), _jsx("button", {
                        onClick: () => liveRound(briefAt, lv.round + 1),
                        className: "rounded px-3 py-2 text-sm",
                        style: over ? {
                          backgroundColor: "transparent",
                          border: `1px solid ${RULE}`,
                          color: INKD,
                          cursor: "pointer"
                        } : {
                          backgroundColor: INKD,
                          color: PAPER,
                          border: "none",
                          cursor: "pointer"
                        },
                        children: over ? "Another round" : "Next round"
                      })]
                    })]
                  }), over && _jsxs("p", {
                    style: {
                      fontSize: "0.86rem",
                      color: "#9c2b2f",
                      margin: "8px 0 0"
                    },
                    children: ["That is the ", sc.rounds, " rounds gone. Settle it below — or play on if Drawn-out Conflict came up, and the recap will keep counting."]
                  }), gens.map(g => {
                    const t = tot[g.id];
                    const mineRound = lv.events.filter(e => e.gid === g.id && e.round === lv.round);
                    const draft = vpDraft[g.id] || "";
                    const addFree = () => {
                      const n = parseInt(draft, 10);
                      if (!Number.isFinite(n) || n === 0) return;
                      liveAdd(briefAt, {
                        gid: g.id,
                        vp: n,
                        label: "Points scored"
                      });
                      setVpDraft(d => ({
                        ...d,
                        [g.id]: ""
                      }));
                    };
                    const addKill = () => {
                      const n = parseInt(draft, 10);
                      liveAdd(briefAt, {
                        gid: g.id,
                        vp: Number.isFinite(n) ? n : 0,
                        slain: 1,
                        label: "Enemy unit destroyed"
                      });
                      setVpDraft(d => ({
                        ...d,
                        [g.id]: ""
                      }));
                    };
                    const Quick = ({
                      onClick,
                      children
                    }) => _jsx("button", {
                      onClick: onClick,
                      className: "rounded px-2 py-2 text-sm",
                      style: {
                        backgroundColor: "transparent",
                        border: `1px solid ${RULE}`,
                        color: INKD,
                        cursor: "pointer",
                        flex: "1 1 auto",
                        minWidth: 104
                      },
                      children: children
                    });
                    return _jsxs("div", {
                      style: {
                        marginTop: 14,
                        borderTop: `1px solid ${RULE}`,
                        paddingTop: 10
                      },
                      children: [_jsxs("div", {
                        className: "flex items-baseline justify-between",
                        style: {
                          gap: 8
                        },
                        children: [_jsxs("div", {
                          style: {
                            ...serif,
                            fontSize: "1.2rem"
                          },
                          children: [_jsx("span", {
                            style: {
                              color: g.color
                            },
                            children: "■"
                          }), " ", g.name]
                        }), _jsxs("div", {
                          style: {
                            ...serif,
                            fontSize: "1.7rem"
                          },
                          children: [t.vp, _jsx("span", {
                            style: {
                              fontSize: "0.8rem",
                              color: FAINT
                            },
                            children: " VP"
                          })]
                        })]
                      }), _jsxs("div", {
                        style: {
                          fontSize: "0.76rem",
                          color: FAINT,
                          marginBottom: 6
                        },
                        children: [t.slain, " destroyed · ", t.lost, " lost · ", t.banners, " standard", t.banners === 1 ? "" : "s", t.warlord ? " · their general down" : "", isChaos(g) ? ` · ${t.challenges} challenge${t.challenges === 1 ? "" : "s"} won` : ""]
                      }), _jsxs("div", {
                        className: "flex flex-wrap",
                        style: {
                          gap: 5
                        },
                        children: [_jsxs(Quick, {
                          onClick: () => liveAdd(briefAt, {
                            gid: g.id,
                            vp: troveVP,
                            label: "Treasure trove held"
                          }),
                          children: ["Trove +", troveVP]
                        }), sc.objective.kind === "landmark" && _jsxs(Quick, {
                          onClick: () => liveAdd(briefAt, {
                            gid: g.id,
                            vp: markVP,
                            label: "Landmark held"
                          }),
                          children: ["Landmark +", markVP]
                        }), _jsx(Quick, {
                          onClick: () => liveAdd(briefAt, {
                            gid: g.id,
                            vp: 25,
                            banners: 1,
                            label: "Standard taken"
                          }),
                          children: "Standard +25"
                        }), !t.warlord && _jsx(Quick, {
                          onClick: () => liveAdd(briefAt, {
                            gid: g.id,
                            vp: 50,
                            warlord: true,
                            label: "The King is Dead"
                          }),
                          children: "Their general +50"
                        }), isChaos(g) && _jsx(Quick, {
                          onClick: () => liveAdd(briefAt, {
                            gid: g.id,
                            challenges: 1,
                            label: "Challenge won"
                          }),
                          children: "Challenge won"
                        })]
                      }), _jsxs("div", {
                        className: "flex flex-wrap items-center",
                        style: {
                          gap: 5,
                          marginTop: 5
                        },
                        children: [_jsx("input", {
                          value: draft,
                          inputMode: "numeric",
                          placeholder: "VP",
                          onChange: e => setVpDraft(d => ({
                            ...d,
                            [g.id]: e.target.value.replace(/[^0-9-]/g, "")
                          })),
                          "aria-label": `Victory points for ${g.name}`,
                          style: {
                            width: 74,
                            padding: "9px 8px",
                            fontSize: "1rem",
                            color: INKD,
                            background: "#fffaf0",
                            border: `1px solid ${RULE}`,
                            borderRadius: 3
                          }
                        }), _jsx(Quick, {
                          onClick: addKill,
                          children: "Unit destroyed"
                        }), _jsx(Quick, {
                          onClick: addFree,
                          children: "Add points"
                        })]
                      }), mineRound.length > 0 && _jsx("div", {
                        style: {
                          marginTop: 6
                        },
                        children: mineRound.map(e => _jsxs("div", {
                          className: "flex items-center",
                          style: {
                            gap: 8,
                            fontSize: "0.8rem",
                            padding: "2px 0"
                          },
                          children: [_jsxs("span", {
                            style: {
                              flex: 1,
                              minWidth: 0
                            },
                            children: [e.label, e.vp ? ` — ${e.vp} VP` : ""]
                          }), _jsx("button", {
                            onClick: () => liveUndo(briefAt, e.id),
                            className: "bg-transparent border-none p-0",
                            style: {
                              color: "#9c2b2f",
                              cursor: "pointer",
                              fontSize: "0.78rem",
                              textDecoration: "underline"
                            },
                            children: "undo"
                          })]
                        }, e.id))
                      })]
                    }, g.id);
                  }), over && _jsxs("div", {
                    style: {
                      marginTop: 16,
                      borderTop: `2px solid ${INKD}`,
                      paddingTop: 10
                    },
                    children: [_jsx(H, {
                      children: "How it went"
                    }), _jsx("div", {
                      style: {
                        overflowX: "auto"
                      },
                      children: _jsxs("table", {
                        className: "tnum",
                        style: {
                          borderCollapse: "collapse",
                          width: "100%",
                          fontSize: "0.86rem"
                        },
                        children: [_jsxs("thead", {
                          children: [_jsxs("tr", {
                            children: [_jsx("th", {
                              style: {
                                textAlign: "left",
                                padding: "3px 6px",
                                color: FAINT,
                                fontWeight: "normal"
                              },
                              children: "Round"
                            }), gens.map(g => _jsx("th", {
                              colSpan: 2,
                              style: {
                                textAlign: "right",
                                padding: "3px 6px",
                                color: g.color,
                                ...serif
                              },
                              children: g.name
                            }, g.id))]
                          }), _jsxs("tr", {
                            children: [_jsx("th", {}), gens.map(g => _jsxs(Fragment, {
                              children: [_jsx("th", {
                                style: {
                                  textAlign: "right",
                                  padding: "0 6px 4px",
                                  color: FAINT,
                                  fontWeight: "normal",
                                  fontSize: "0.74rem"
                                },
                                children: "scored"
                              }), _jsx("th", {
                                style: {
                                  textAlign: "right",
                                  padding: "0 6px 4px",
                                  color: FAINT,
                                  fontWeight: "normal",
                                  fontSize: "0.74rem"
                                },
                                children: "after"
                              })]
                            }, g.id))]
                          })]
                        }), _jsx("tbody", {
                          children: byRound.map(r => _jsxs("tr", {
                            style: {
                              borderTop: `1px solid ${RULE}`
                            },
                            children: [_jsxs("td", {
                              style: {
                                padding: "4px 6px",
                                color: r.round > sc.rounds ? "#9c2b2f" : INKD
                              },
                              children: [r.round, r.round > sc.rounds ? " ·" : ""]
                            }), gens.map(g => _jsxs(Fragment, {
                              children: [_jsx("td", {
                                style: {
                                  textAlign: "right",
                                  padding: "4px 6px",
                                  color: r.got[g.id] ? INKD : "#bbb096"
                                },
                                children: r.got[g.id] ? `+${r.got[g.id]}` : "—"
                              }), _jsx("td", {
                                style: {
                                  textAlign: "right",
                                  padding: "4px 6px",
                                  fontWeight: r.ahead === g.id ? 700 : 400,
                                  color: r.ahead === g.id ? g.color : INKD
                                },
                                children: r.sum[g.id]
                              })]
                            }, g.id))]
                          }, r.round))
                        })]
                      })
                    }), byRound.some(r => r.round > sc.rounds) && _jsx(P, {
                      muted: true,
                      children: "Rounds marked · were played past the limit."
                    }), _jsx(H, {
                      children: "Settle it"
                    }), _jsxs(P, {
                      muted: true,
                      children: ["Remember the end-of-game points before you do:", b.motive && b.motive.key === "conquer-new-lands" && " 25 a quarter held,", b.motive && b.motive.key === "access-rights" && " 50 for holding the passage,", b.motive && b.motive.key === "border-dispute" && " 10 a unit in their half,", " ", "and 25 if their Battle Standard Bearer is down."]
                    }), _jsxs(P, {
                      children: [drawn ? "Level on points." : `${campaign.generals.find(g => g.id === leader[0])?.name} leads on points, ${tot[leader[0]].vp} to ${tot[leader[1]].vp}.`, " ", "Who held the field?"]
                    }), _jsxs("div", {
                      className: "flex flex-wrap",
                      style: {
                        gap: 5
                      },
                      children: [gens.map(g => _jsxs("button", {
                        onClick: () => settleLive(briefAt, b, [g.id], true),
                        className: "rounded px-3 py-2 text-sm",
                        style: {
                          backgroundColor: g.color,
                          color: INK.night,
                          border: "none",
                          cursor: "pointer",
                          flex: "1 1 auto"
                        },
                        children: [g.name, " did"]
                      }, g.id)), _jsx("button", {
                        onClick: () => settleLive(briefAt, b, b.generals, false),
                        className: "rounded px-3 py-2 text-sm",
                        style: {
                          backgroundColor: "transparent",
                          border: `1px solid ${RULE}`,
                          color: INKD,
                          cursor: "pointer",
                          flex: "1 1 auto"
                        },
                        children: "Nobody — a draw"
                      })]
                    })]
                  })]
                }), briefTab === "scenario" && _jsxs(_Fragment, {
                  children: [_jsx("div", {
                    className: "no-print flex justify-end mb-1",
                    children: _jsx("button", {
                      onClick: () => window.print(),
                      className: "rounded py-1.5 px-3 text-sm",
                      style: {
                        backgroundColor: "#d0a04a",
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Print or save as PDF"
                    })
                  }), _jsxs("div", {
                    className: "sheet mx-auto",
                    style: {
                      backgroundColor: PAPER,
                      color: INKD,
                      padding: "22px 20px 26px",
                      boxShadow: "0 18px 50px rgba(0,0,0,0.6)",
                      borderRadius: "0 0 2px 2px"
                    },
                    children: [_jsxs("div", {
                      style: {
                        borderBottom: `2px solid ${INKD}`,
                        paddingBottom: 6,
                        marginBottom: 10
                      },
                      children: [_jsxs("div", {
                        style: {
                          ...caps,
                          fontSize: "0.86rem",
                          letterSpacing: "0.1em",
                          color: FAINT
                        },
                        children: [campaign.title || "The Old World Campaign", " · Round ", campaign.round]
                      }), _jsx("div", {
                        style: {
                          ...serif,
                          fontSize: "1.9rem",
                          lineHeight: 1.1
                        },
                        children: battleLabel(b).charAt(0).toUpperCase() + battleLabel(b).slice(1)
                      }), _jsx("div", {
                        style: {
                          ...serif,
                          fontSize: "1.15rem",
                          color: FAINT
                        },
                        children: gens.map(g => `${g.name} (${g.faction})`).join("  v  ")
                      })]
                    }), _jsxs("div", {
                      style: {
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 18,
                        fontSize: "0.86rem",
                        marginBottom: 10
                      },
                      children: [_jsxs("span", {
                        children: [_jsxs("strong", {
                          children: [sc.points, " points"]
                        }), " a side"]
                      }), _jsx("span", {
                        children: _jsxs("strong", {
                          children: [sc.rounds, " rounds"]
                        })
                      }), _jsxs("span", {
                        children: ["Table ", _jsx("strong", {
                          children: sc.table
                        })]
                      })]
                    }), _jsxs("div", {
                      style: {
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 22
                      },
                      children: [_jsxs("div", {
                        style: {
                          flex: "1 1 320px",
                          minWidth: 240
                        },
                        children: [_jsxs(H, {
                          children: ["Why they are fighting · ", sc.motive.name]
                        }), whyOf(b) && _jsx(P, {
                          muted: true,
                          children: whyOf(b)
                        }), _jsx(P, {
                          children: sc.motive.table
                        }), _jsx("div", {
                          style: {
                            height: 10
                          }
                        }), _jsxs(H, {
                          children: ["The ground", bio ? ` · ${bio.name}` : ""]
                        }), bio ? _jsx(P, {
                          children: bio.setup
                        }) : _jsx(P, {
                          children: "Open road between two provinces."
                        }), b.region && TERRAIN_NOTES[b.region] && _jsx(P, {
                          children: TERRAIN_NOTES[b.region]
                        }), _jsx("div", {
                          style: {
                            height: 10
                          }
                        }), _jsx(H, {
                          children: "What is being fought over"
                        }), _jsxs(P, {
                          children: [_jsxs("strong", {
                            children: [sc.objective.name, "."]
                          }), " ", sc.objective.note]
                        }), sc.objective.prop && _jsxs(P, {
                          children: [_jsxs("strong", {
                            children: [sc.objective.prop.name, "."]
                          }), " ", sc.objective.prop.effect]
                        }), _jsx("div", {
                          style: {
                            height: 10
                          }
                        }), _jsx(H, {
                          children: "First turn"
                        }), _jsxs(P, {
                          children: [sc.first ? `${names(sc.first)} — ${sc.firstWhy}.` : `Roll off for it — ${sc.firstWhy}.`, b.motive && b.motive.key === "conquer-new-lands" && b.motive.defenders.length > 0 && ` ${names(b.motive.defenders)} defends.`, b.motive && b.motive.key === "nowhere-to-run" && b.motive.cornered.length === 1 && ` ${names(b.motive.cornered)} may not leave the table.`]
                        }), _jsx("div", {
                          style: {
                            height: 10
                          }
                        }), _jsxs(H, {
                          children: ["In play · ", sc.happening.name]
                        }), _jsx(P, {
                          muted: true,
                          children: sc.happening.when
                        }), sc.rolled ? _jsxs(_Fragment, {
                          children: [_jsxs(P, {
                            children: [_jsx("strong", {
                              children: sc.rolled.name
                            }), _jsxs("span", {
                              style: {
                                color: FAINT
                              },
                              children: [" · rolled a ", sc.rolled.n]
                            })]
                          }), _jsx(P, {
                            children: sc.rolled.effect
                          })]
                        }) : _jsx("ol", {
                          style: {
                            margin: "3px 0 0",
                            paddingLeft: "1.5em",
                            fontSize: "0.82rem",
                            lineHeight: 1.38,
                            listStyle: "decimal outside"
                          },
                          children: sc.happening.rolls.map(([t, d], i) => _jsxs("li", {
                            style: {
                              marginBottom: 2
                            },
                            children: [_jsxs("strong", {
                              children: [t, "."]
                            }), " ", d]
                          }, i))
                        }), _jsxs(P, {
                          muted: true,
                          children: ["Generals Companion p", sc.happening.page, "."]
                        })]
                      }), _jsxs("div", {
                        style: {
                          flex: "1 1 320px",
                          minWidth: 240
                        },
                        children: [_jsxs(H, {
                          children: ["Deployment · ", sc.deployment.name]
                        }), _jsx("div", {
                          style: {
                            margin: "6px 0"
                          },
                          children: _jsx(DeployMap, {
                            which: sc.deployKey,
                            regionId: b.region,
                            biome: b.region ? BIOME_OF[b.region] : null,
                            objective: sc.objective,
                            a: gens[0]?.color,
                            b: gens[1]?.color
                          })
                        }), _jsx(P, {
                          children: sc.deployment.note
                        }), _jsx(TerrainKey, {
                          regionId: b.region,
                          biome: b.region ? BIOME_OF[b.region] : null,
                          deployKey: sc.deployKey,
                          objective: sc.objective
                        }), _jsxs(P, {
                          muted: true,
                          children: ["One player picks the map, the other picks their zone; the winner of a roll-off puts the first unit down and you alternate from there. Generals Companion p", sc.deployment.page, "."]
                        }), _jsx("div", {
                          style: {
                            height: 10
                          }
                        }), _jsx(H, {
                          children: "Victory points"
                        }), [["The King is Dead", "+50 if the enemy General is slain, fled or fleeing at the end."], ["Trophies of War", "+25 a standard claimed, and +25 if their Battle Standard Bearer is slain, fled or fleeing."], ["Treasure troves", `+${troveVP} each at the end of each of your turns.`], ["Strategic landmark", `+${markVP} at the end of each of your turns.`]].map(([what, award]) => _jsxs(P, {
                          children: [_jsx("strong", {
                            children: what
                          }), " ", award]
                        }, what)), _jsx(P, {
                          muted: true,
                          children: "Generals Companion p27."
                        })]
                      })]
                    }), gens.some(g => notesFor(g).length) && _jsxs(_Fragment, {
                      children: [_jsx("div", {
                        style: {
                          height: 12
                        }
                      }), _jsx(H, {
                        children: "What each side brings"
                      }), _jsx("div", {
                        style: {
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 22,
                          marginTop: 4
                        },
                        children: gens.map(g => {
                          const notes = notesFor(g);
                          return _jsxs("div", {
                            style: {
                              flex: "1 1 280px",
                              minWidth: 230
                            },
                            children: [_jsxs("div", {
                              style: {
                                ...serif,
                                fontSize: "1rem"
                              },
                              children: [_jsx("span", {
                                style: {
                                  color: g.color
                                },
                                children: "■"
                              }), " ", g.name]
                            }), notes.length === 0 ? _jsx(P, {
                              muted: true,
                              children: "Nothing but the army list."
                            }) : notes.map(([t, d], i) => _jsxs(P, {
                              children: [_jsxs("strong", {
                                children: [t, "."]
                              }), " ", d]
                            }, i))]
                          }, g.id);
                        })
                      })]
                    }), _jsx("p", {
                      style: {
                        fontSize: "0.7rem",
                        color: FAINT,
                        marginTop: 14,
                        borderTop: `1px solid ${RULE}`,
                        paddingTop: 6
                      },
                      children: "Scenario, deployment maps, objectives and victory points are from the Battle March Generals Companion, pages 24 to 27, scaled from the book's own board to six by four. The proportions are the book's; the inches are what they come to on this table."
                    })]
                  })]
                })]
              })
            }), document.body);
          })(), godsAt && (() => {
            const gid = godsAt;
            const g = campaign.generals.find(x => x.id === gid);
            const p = patronOf(g);
            const gl = gloryOf(campaign, gid);
            const lg = godsLog && godsLog.generalId === gid ? godsLog : null;
            const risk = gl.gifts.length;
            return _jsx("div", {
              className: "fixed inset-0 flex items-center justify-center px-4 py-5",
              style: {
                zIndex: 60,
                backgroundColor: "rgba(6,10,13,0.94)"
              },
              children: _jsxs("div", {
                className: "rounded w-full flex flex-col",
                style: {
                  backgroundColor: INK.panel,
                  border: `1px solid ${g?.color || "#b0478f"}`,
                  boxShadow: "0 16px 44px rgba(0,0,0,0.65)",
                  maxWidth: 800,
                  maxHeight: "94vh"
                },
                children: [_jsxs("div", {
                  className: "px-5 pt-4 pb-3",
                  style: {
                    borderBottom: `1px solid ${INK.rule}`
                  },
                  children: [_jsx("div", {
                    style: {
                      ...serif,
                      fontSize: "1.6rem",
                      color: INK.paper
                    },
                    children: p.path
                  }), _jsxs("div", {
                    className: "text-sm mt-1",
                    style: {
                      color: INK.muted
                    },
                    children: [gl.champion, " · ", gl.gifts.length, " ", p.gifts, " borne", gl.pending > 0 && ` · ${gl.pending} still owed`, gl.husks.length > 0 && ` · ${gl.husks.length} before him`]
                  })]
                }), _jsxs("div", {
                  className: "px-5 py-4 overflow-y-auto",
                  style: {
                    flex: "1 1 auto",
                    minHeight: 0
                  },
                  children: [lg ? _jsxs(_Fragment, {
                    children: [lg.kind === "refused" && _jsx("p", {
                      className: "text-sm leading-snug",
                      style: {
                        color: INK.paper
                      },
                      children: p.refused
                    }), lg.kind === "given" && _jsxs(_Fragment, {
                      children: [_jsxs("p", {
                        className: "text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: ["He rolls a ", lg.roll, ", bearing ", lg.had, ". The gods are satisfied, for now."]
                      }), _jsx("p", {
                        className: "text-sm leading-snug mt-1",
                        style: {
                          color: INK.paper
                        },
                        children: "Roll on the Gaze of the Gods table and write down what it gave him. He keeps it for the rest of the campaign."
                      })]
                    }), lg.kind === "doomed" && _jsxs(_Fragment, {
                      children: [_jsxs("p", {
                        className: "text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: ["He rolls a ", lg.roll, ", bearing ", lg.had, ". It is not enough."]
                      }), _jsx("p", {
                        className: "text-sm leading-snug mt-1",
                        style: {
                          color: "#c9683f"
                        },
                        children: p.doom
                      }), _jsxs("p", {
                        className: "text-sm leading-snug mt-2",
                        style: {
                          color: INK.paper
                        },
                        children: [_jsx("span", {
                          style: {
                            ...serif,
                            fontSize: "1.2rem"
                          },
                          children: lg.heir
                        }), " takes up the march, bearing nothing."]
                      })]
                    })]
                  }) : _jsxs(_Fragment, {
                    children: [_jsx("p", {
                      className: "text-sm leading-snug mb-1",
                      style: {
                        color: INK.paper
                      },
                      children: p.offered
                    }), _jsx("p", {
                      className: "text-sm leading-snug mb-3",
                      style: {
                        color: INK.muted
                      },
                      children: risk === 0 ? "He carries nothing yet, and nothing can be taken from him. This one is free." : `He already bears ${risk}. Take another and roll a D6: a ${risk === 1 ? "1" : `1 to ${risk}`} and the gods take him instead, and everything he has won goes with him.`
                    }), _jsxs("button", {
                      onClick: () => answerGods(gid, true),
                      className: "w-full text-left rounded px-3 py-2 mb-1 bg-transparent",
                      style: {
                        border: `1px solid ${INK.rule}`,
                        cursor: "pointer"
                      },
                      children: [_jsx("span", {
                        className: "block",
                        style: {
                          ...serif,
                          fontSize: "1.1rem",
                          color: INK.paper
                        },
                        children: p.take
                      }), _jsx("span", {
                        className: "block text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: risk === 0 ? "No risk at all." : `${risk} in 6 that this is the last thing he ever does.`
                      })]
                    }), _jsxs("button", {
                      onClick: () => answerGods(gid, false),
                      className: "w-full text-left rounded px-3 py-2 bg-transparent",
                      style: {
                        border: `1px solid ${INK.rule}`,
                        cursor: "pointer"
                      },
                      children: [_jsx("span", {
                        className: "block",
                        style: {
                          ...serif,
                          fontSize: "1.1rem",
                          color: INK.paper
                        },
                        children: p.refuse
                      }), _jsx("span", {
                        className: "block text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: "Keep what he has. Nothing gained, nothing risked."
                      })]
                    })]
                  }), gl.gifts.length > 0 && _jsxs("div", {
                    className: "mt-4",
                    children: [_jsx("p", {
                      className: "text-sm mb-1",
                      style: {
                        ...caps,
                        color: INK.muted
                      },
                      children: "What he bears"
                    }), gl.gifts.map((gf, i) => _jsx("input", {
                      defaultValue: gf.note,
                      onBlur: e => noteGift(gid, i, e.target.value),
                      placeholder: `${p.gift.charAt(0).toUpperCase()}${p.gift.slice(1)} — what did the Gaze of the Gods give him?`,
                      className: "w-full bg-transparent text-sm mb-1",
                      style: {
                        color: INK.paper,
                        border: `1px solid ${INK.rule}`,
                        borderRadius: 3,
                        padding: "4px 8px"
                      }
                    }, i))]
                  }), gl.husks.length > 0 && _jsxs("p", {
                    className: "text-xs mt-3",
                    style: {
                      color: INK.muted
                    },
                    children: ["Taken before him: ", gl.husks.join(", "), "."]
                  })]
                }), _jsxs("div", {
                  className: "px-5 py-3 flex justify-end gap-2",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: [lg && gl.pending > 0 && _jsxs("button", {
                    onClick: () => setGodsLog(null),
                    className: "rounded py-2 px-4 text-sm",
                    style: ghost,
                    children: [gl.pending, " more to answer"]
                  }), _jsx("button", {
                    onClick: () => {
                      setGodsLog(null);
                      setGodsAt(null);
                    },
                    className: "rounded py-2 px-4 text-sm",
                    style: {
                      backgroundColor: g?.color || "#b0478f",
                      color: INK.night,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: gl.pending > 0 && !lg ? "Leave it for now" : "Done"
                  })]
                })]
              })
            });
          })(), challengeOpen && (() => {
            const ch = challengeOpen;
            const g = campaign.generals.find(x => x.id === ch.generalId);
            const w = waaaghOf(campaign, ch.generalId);
            const r = challengeLog && challengeLog.generalId === ch.generalId ? challengeLog : null;
            return _jsx("div", {
              className: "fixed inset-0 flex items-center justify-center px-4 py-5",
              style: {
                zIndex: 60,
                backgroundColor: "rgba(6,10,13,0.93)"
              },
              children: _jsxs("div", {
                className: "rounded w-full flex flex-col",
                style: {
                  backgroundColor: INK.panel,
                  border: "1px solid #35643c",
                  boxShadow: "0 16px 44px rgba(0,0,0,0.65)",
                  maxWidth: 760,
                  maxHeight: "94vh"
                },
                children: [_jsxs("div", {
                  className: "px-5 pt-4 pb-3",
                  style: {
                    borderBottom: `1px solid ${INK.rule}`
                  },
                  children: [_jsx("div", {
                    style: {
                      ...serif,
                      fontSize: "1.6rem",
                      color: INK.paper
                    },
                    children: "Somebody fancies the job"
                  }), _jsxs("div", {
                    className: "text-sm mt-1",
                    style: {
                      color: INK.muted
                    },
                    children: [g?.name, " · ", w.boss, " is ", WAAAGH_TIERS[tierIndex(w.size)].name.toLowerCase(), ", and the lads have gone", " ", ch.restless, " round", ch.restless === 1 ? "" : "s", " without a scrap"]
                  })]
                }), _jsx("div", {
                  className: "px-5 py-4 overflow-y-auto",
                  style: {
                    flex: "1 1 auto",
                    minHeight: 0
                  },
                  children: !r ? _jsxs(_Fragment, {
                    children: [_jsxs("p", {
                      className: "text-sm leading-snug mb-3",
                      style: {
                        color: INK.paper
                      },
                      children: [_jsx("span", {
                        style: {
                          ...serif,
                          fontSize: "1.2rem",
                          color: "#6f9c57"
                        },
                        children: ch.challenger
                      }), " ", "has been saying, loudly and to anybody who will listen, that he could do a better job of it. Enough of the lads have stopped laughing that something has to happen."]
                    }), _jsxs("button", {
                      onClick: () => resolveChallenge(ch, true),
                      className: "w-full text-left rounded px-3 py-2 mb-1 bg-transparent",
                      style: {
                        border: `1px solid ${INK.rule}`,
                        cursor: "pointer"
                      },
                      children: [_jsx("span", {
                        className: "block",
                        style: {
                          ...serif,
                          fontSize: "1.1rem",
                          color: INK.paper
                        },
                        children: "Let ’im ’ave a go"
                      }), _jsxs("span", {
                        className: "block text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: ["Settle it in front of everybody. Win and ", w.boss, " comes out of it bigger. Lose and there is a new boss, and most of what this one grew into goes with him."]
                      })]
                    }), _jsxs("button", {
                      onClick: () => resolveChallenge(ch, false),
                      className: "w-full text-left rounded px-3 py-2 bg-transparent",
                      style: {
                        border: `1px solid ${INK.rule}`,
                        cursor: "pointer"
                      },
                      children: [_jsx("span", {
                        className: "block",
                        style: {
                          ...serif,
                          fontSize: "1.1rem",
                          color: INK.paper
                        },
                        children: "Send ’im off wiv some boyz"
                      }), _jsxs("span", {
                        className: "block text-sm",
                        style: {
                          color: INK.muted
                        },
                        children: ["No risk and no argument, but he does not go alone. ", w.boss, " keeps the job and loses ", SEND_OFF_COST, " WAAAGH points."]
                      })]
                    })]
                  }) : _jsxs(_Fragment, {
                    children: [r.log.map((line, i) => _jsx("p", {
                      className: "text-sm leading-snug",
                      style: {
                        color: i === r.log.length - 1 ? INK.paper : INK.muted
                      },
                      children: line
                    }, i)), _jsx("p", {
                      className: "mt-3",
                      style: {
                        ...serif,
                        fontSize: "1.25rem",
                        color: r.kept ? "#6f9c57" : "#c9683f"
                      },
                      children: r.kept ? `${r.boss} is still the boss` : `${r.boss} is the boss now`
                    }), _jsxs("p", {
                      className: "text-sm",
                      style: {
                        color: INK.muted
                      },
                      children: [WAAAGH_TIERS[tierIndex(r.size)].name, " · ", r.from, " → ", r.size, " WAAAGH points"]
                    })]
                  })
                }), r && _jsx("div", {
                  className: "px-5 py-3 flex justify-end",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: _jsx("button", {
                    onClick: () => {
                      setChallengeLog(null);
                      setChallengeAt(null);
                    },
                    className: "rounded py-2 px-4 text-sm",
                    style: {
                      backgroundColor: "#6f9c57",
                      color: INK.night,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: "Right then"
                  })
                })]
              })
            });
          })(), battleAt && (() => {
            const b = battles.find(x => battleKey(x) === battleAt);
            if (!b) return null;
            const close = () => {
              setBattleAt(null);
              setVictors([]);
              setRetreatPick({});
              setTallyStep(false);
              setTally({});
              setBattleNote("");
            };
            const field = {
              backgroundColor: INK.night,
              border: `1px solid ${INK.rule}`,
              color: INK.paper,
              borderRadius: 3,
              padding: "5px 7px",
              width: 78,
              ...sans,
              fontSize: 14
            };
            const duel = b.generals.length === 2;
            /* In a duel every unit one side killed is a unit the other
               side lost, so the two numbers are the same number typed
               once. With three armies on the table they are not. */
            const setLine = (gid, k, v) => setTally(t => {
              const next = {
                ...t,
                [gid]: {
                  ...(t[gid] || blankLine()),
                  [k]: v
                }
              };
              if (duel && (k === "slain" || k === "lost")) {
                const other = b.generals.find(x => x !== gid);
                const mirror = k === "slain" ? "lost" : "slain";
                next[other] = {
                  ...(next[other] || blankLine()),
                  [mirror]: v
                };
              }
              return next;
            });
            return _jsx("div", {
              className: `fixed inset-0 flex items-center justify-center ${phone ? "" : "px-4 py-5"}`,
              style: {
                zIndex: 60,
                backgroundColor: "rgba(6,10,13,0.92)"
              },
              onClick: e => {
                if (e.target === e.currentTarget) close();
              },
              children: _jsxs("div", {
                className: "rounded w-full flex flex-col",
                style: {
                  backgroundColor: INK.panel,
                  border: `1px solid #9c2b2f`,
                  boxShadow: "0 16px 44px rgba(0,0,0,0.65)",
                  maxWidth: 940,
                  maxHeight: phone ? "100%" : "94vh",
                  height: phone ? "100%" : undefined,
                  minHeight: 0,
                  borderRadius: phone ? 0 : undefined
                },
                children: [_jsxs("div", {
                  className: "flex items-start gap-3 px-5 pt-4 pb-3 shrink-0",
                  style: {
                    borderBottom: `1px solid ${INK.rule}`
                  },
                  children: [_jsxs("div", {
                    className: "min-w-0 flex-1",
                    children: [_jsxs("div", {
                      style: {
                        ...serif,
                        fontSize: phone ? "1.15rem" : "1.6rem",
                        color: INK.paper
                      },
                      children: ["Battle at ", battleLabel(b)]
                    }), _jsx("div", {
                      className: "text-sm mt-1",
                      style: {
                        color: INK.muted
                      },
                      children: tallyStep ? "Write down how the game actually went. Slain and lost are needed; the rest if you tracked them." : !b.region ? "They met head-on. Choose who holds the field — the victor finishes the march, the beaten turn back." : "Choose who holds the field. The rest fall back the way they came."
                    })]
                  }), _jsx("button", {
                    onClick: close,
                    "aria-label": "Close",
                    className: "shrink-0 bg-transparent border-none text-2xl leading-none px-2",
                    style: {
                      color: INK.muted,
                      cursor: "pointer"
                    },
                    children: "×"
                  })]
                }), !tallyStep && _jsxs("div", {
                  className: "px-4 py-3 overflow-y-auto",
                  style: {
                    flex: "1 1 auto",
                    minHeight: 0
                  },
                  children: [!tallyStep && scenarioOf(b) && (() => {
                    const sc = scenarioOf(b);
                    const names = ids => (ids || []).map(id => campaign.generals.find(g => g.id === id)?.name).filter(Boolean).join(" and ");
                    const Row = ({
                      label,
                      children
                    }) => _jsxs("div", {
                      className: "mt-2",
                      children: [_jsx("div", {
                        className: "text-sm",
                        style: {
                          ...caps,
                          color: INK.muted
                        },
                        children: label
                      }), _jsx("p", {
                        className: "text-sm leading-snug",
                        style: {
                          color: INK.paper,
                          opacity: 0.88
                        },
                        children: children
                      })]
                    });
                    return _jsxs("div", {
                      className: "mt-3 rounded px-3 py-2",
                      style: {
                        backgroundColor: INK.panelHi,
                        border: `1px solid #9c2b2f`
                      },
                      children: [_jsxs("div", {
                        className: "flex items-baseline gap-2 flex-wrap",
                        children: [_jsx("span", {
                          style: {
                            ...serif,
                            fontSize: "1.15rem",
                            color: "#d0a04a"
                          },
                          children: sc.motive.name
                        }), _jsxs("span", {
                          className: "text-sm",
                          style: {
                            color: INK.muted
                          },
                          children: [sc.points, " pts · ", sc.rounds, " rounds · ", sc.table]
                        }), _jsx("button", {
                          onClick: () => setBriefAt(battleKey(b)),
                          className: "ml-auto rounded px-2 py-1 text-xs bg-transparent",
                          style: {
                            border: "1px solid #d0a04a",
                            color: "#d0a04a",
                            cursor: "pointer"
                          },
                          children: "Open at the table"
                        })]
                      }), whyOf(b) && _jsx("p", {
                        className: "text-sm leading-snug mt-1",
                        style: {
                          color: INK.paper,
                          opacity: 0.8
                        },
                        children: whyOf(b)
                      }), _jsx(Row, {
                        label: "Victory",
                        children: sc.motive.table
                      }), b.region && biomeOf(b.region) && _jsxs(Row, {
                        label: `Set-up · ${biomeOf(b.region).name}${landClass(b.region) ? ` · ${landClass(b.region)}` : ""}`,
                        children: [biomeOf(b.region).setup, TERRAIN_NOTES[b.region] && _jsxs("span", {
                          style: {
                            color: "#d0a04a"
                          },
                          children: [" ", TERRAIN_NOTES[b.region]]
                        })]
                      }), _jsxs(Row, {
                        label: `Deployment · ${sc.deployment.name}`,
                        children: [sc.deployment.note, _jsxs("span", {
                          style: {
                            color: INK.muted
                          },
                          children: [" Generals Companion p", sc.deployment.page, "."]
                        })]
                      }), _jsxs(Row, {
                        label: "First turn",
                        children: [sc.first ? `${names(sc.first)} — ${sc.firstWhy}.` : `Roll off for it — ${sc.firstWhy}.`, b.motive.key === "conquer-new-lands" && b.motive.defenders.length > 0 && _jsxs("span", {
                          style: {
                            color: INK.muted
                          },
                          children: [" ", names(b.motive.defenders), " defends."]
                        }), b.motive.key === "nowhere-to-run" && b.motive.cornered.length === 1 && _jsxs("span", {
                          style: {
                            color: "#c9683f"
                          },
                          children: [" ", names(b.motive.cornered), " is the one with nowhere to go."]
                        })]
                      }), _jsx(Row, {
                        label: `In play · ${sc.happening.name}`,
                        children: sc.rolled ? _jsxs(_Fragment, {
                          children: [_jsx("span", {
                            style: {
                              color: "#d0a04a"
                            },
                            children: sc.rolled.name
                          }), " — ", sc.rolled.effect, _jsxs("span", {
                            style: {
                              color: INK.muted
                            },
                            children: [" Rolled for this battle; it stands for the whole game. Generals Companion p", sc.happening.page, "."]
                          })]
                        }) : _jsxs(_Fragment, {
                          children: [sc.happening.when, _jsxs("span", {
                            style: {
                              color: INK.muted
                            },
                            children: [" The six results are on the briefing, and in the Generals Companion on p", sc.happening.page, "."]
                          })]
                        })
                      }), b.generals.map(gid => campaign.generals.find(g => g.id === gid)).filter(g => g && ((campaign.retinue || {})[g.id] || []).some(k => (k.honours || []).length || (k.disgraces || []).length)).map(g => _jsx(Row, {
                        label: `${g.name} · the lists`,
                        children: ((campaign.retinue || {})[g.id] || []).filter(k => (k.honours || []).length || (k.disgraces || []).length).map(k => _jsxs("span", {
                          className: "block",
                          children: [_jsx("span", {
                            style: {
                              color: INK.paper
                            },
                            children: k.name
                          }), (k.honours || []).map((h, i) => _jsxs("span", {
                            style: {
                              color: "#d0a04a"
                            },
                            children: [" · ", HONOURS[h - 1].name, ": ", HONOURS[h - 1].effect]
                          }, `h${i}`)), (k.disgraces || []).map((d, i) => _jsxs("span", {
                            style: {
                              color: "#c9683f"
                            },
                            children: [" · ", DISGRACES[d - 1].name, ": ", DISGRACES[d - 1].effect]
                          }, `d${i}`))]
                        }, k.id))
                      }, `ret-${g.id}`)), b.generals.map(gid => campaign.generals.find(g => g.id === gid)).filter(g => isChaos(g) && gloryOf(campaign, g.id).gifts.length > 0).map(g => {
                        const gl = gloryOf(campaign, g.id);
                        const p = patronOf(g);
                        return _jsx(Row, {
                          label: `${gl.champion} · ${gl.gifts.length} ${p.gifts}`,
                          children: _jsx("span", {
                            style: {
                              color: g.color
                            },
                            children: gl.gifts.map(gf => gf.note).filter(Boolean).join(" · ") || `Borne from the Gaze of the Gods, and kept.`
                          })
                        }, `gl-${g.id}`);
                      }), b.generals.map(gid => campaign.generals.find(g => g.id === gid)).filter(isHighElf).map(g => {
                        const r = rollOf(campaign, g.id);
                        const can = me === g.id || isHost;
                        const d = r.declared && DEEDS.find(x => x.n === r.declared.deed);
                        const open = deedsOpen(r);
                        return _jsxs("div", {
                          className: "mt-2",
                          children: [_jsxs("div", {
                            className: "text-sm",
                            style: {
                              ...caps,
                              color: INK.muted
                            },
                            children: [r.name || g.name, " · the Roll of Honour"]
                          }), d ? _jsxs("p", {
                            className: "text-sm leading-snug",
                            style: {
                              color: "#6fb3c9"
                            },
                            children: [d.name, " — “", d.says, "”", " ", _jsx("span", {
                              style: {
                                color: INK.paper,
                                opacity: 0.85
                              },
                              children: d.needs
                            }), " ", _jsx("span", {
                              style: {
                                color: INK.muted
                              },
                              children: r.declared.purpose === "redeem" ? `Declared as penance for ${BROKEN_WORDS[r.broken[r.broken.length - 1] - 1]?.name}.` : `Declared for a Glorious Honour: ${d.gain}`
                            }), " ", can && _jsx("button", {
                              onClick: () => declareDeed(g.id, null),
                              className: "ml-2 bg-transparent border-none p-0 text-xs",
                              style: {
                                color: INK.muted,
                                cursor: "pointer",
                                textDecoration: "underline"
                              },
                              children: "take it back"
                            })]
                          }) : can ? _jsxs(_Fragment, {
                            children: [_jsx("p", {
                              className: "text-sm leading-snug",
                              style: {
                                color: INK.paper,
                                opacity: 0.85
                              },
                              children: "Name a deed, and the Roll will hold you to it. Fail and it costs you a Mark of Shame; there is no shame in promising nothing."
                            }), open.map(dd => _jsxs("div", {
                              className: "flex gap-1 flex-wrap mt-1",
                              children: [_jsxs("button", {
                                onClick: () => declareDeed(g.id, dd.n, "inscribe"),
                                className: "flex-1 text-left rounded px-2 py-1 bg-transparent",
                                style: {
                                  border: `1px solid ${INK.rule}`,
                                  cursor: "pointer",
                                  minWidth: 220
                                },
                                children: [_jsx("span", {
                                  className: "block text-sm",
                                  style: {
                                    color: INK.paper
                                  },
                                  children: dd.name
                                }), _jsxs("span", {
                                  className: "block text-xs",
                                  style: {
                                    color: INK.muted
                                  },
                                  children: [dd.needs, " ", dd.gain]
                                })]
                              }), r.broken.length > 0 && _jsx("button", {
                                onClick: () => declareDeed(g.id, dd.n, "redeem"),
                                className: "rounded px-2 py-1 bg-transparent text-xs",
                                style: {
                                  border: `1px solid ${INK.rule}`,
                                  color: "#6fb3c9",
                                  cursor: "pointer"
                                },
                                title: "Make good on this deed to strike your most recent Mark of Shame instead of gaining a Glorious Honour",
                                children: "as penance"
                              })]
                            }, dd.n)), open.length === 0 && _jsx("p", {
                              className: "text-sm",
                              style: {
                                color: INK.muted
                              },
                              children: "Every deed on the Roll is already written down in your name."
                            })]
                          }) : _jsx("p", {
                            className: "text-sm",
                            style: {
                              color: INK.muted
                            },
                            children: "No deed declared."
                          }), (r.inscribed.length > 0 || r.broken.length > 0) && _jsxs("p", {
                            className: "text-sm leading-snug mt-1",
                            children: [r.inscribed.map(n => _jsxs("span", {
                              style: {
                                color: "#6fb3c9"
                              },
                              children: [DEEDS[n - 1].name, ": ", DEEDS[n - 1].gain, " "]
                            }, `i${n}`)), r.broken.map((n, i) => _jsxs("span", {
                              style: {
                                color: "#c9683f"
                              },
                              children: [BROKEN_WORDS[n - 1].name, ": ", BROKEN_WORDS[n - 1].effect, " "]
                            }, `b${i}`))]
                          })]
                        }, `roll-${g.id}`);
                      }), b.generals.map(gid => campaign.generals.find(g => g.id === gid)).filter(g => isGreenskin(g) && waaaghOf(campaign, g.id).size >= WAAAGH_TIERS[1].at).map(g => {
                        const w = waaaghOf(campaign, g.id);
                        const gained = WAAAGH_TIERS.slice(1, tierIndex(w.size) + 1);
                        return _jsx(Row, {
                          label: `${w.boss || g.name} · ${WAAAGH_TIERS[tierIndex(w.size)].name}`,
                          children: _jsx("span", {
                            style: {
                              color: "#6f9c57"
                            },
                            children: gained.map(t => t.gain).join(" ")
                          })
                        }, `w-${g.id}`);
                      }), b.generals.map(gid => campaign.generals.find(g => g.id === gid)).filter(isWoodElf).map(g => {
                        const st = favourStep(favourOf(campaign, g.id));
                        return _jsx(Row, {
                          label: `${g.name} · ${st.name}`,
                          children: _jsx("span", {
                            style: {
                              color: st.n > 0 ? "#6f9c57" : st.n < 0 ? "#c9683f" : INK.paper
                            },
                            children: st.table
                          })
                        }, g.id);
                      })]
                    });
                  })(), b.generals.map(gid => {
                    const g = campaign.generals.find(x => x.id === gid);
                    if (!g) return null;
                    const fx = (campaign.effects || {})[gid];
                    const won = victors.includes(gid);
                    return _jsxs("button", {
                      onClick: () => setVictors(v => v.includes(gid) ? v.filter(x => x !== gid) : [...v, gid]),
                      className: "w-full flex items-start gap-3 rounded px-3 py-3 text-left bg-transparent mb-1",
                      style: {
                        border: `1px solid ${won ? g.color : INK.rule}`,
                        backgroundColor: won ? INK.panelHi : "transparent",
                        cursor: "pointer"
                      },
                      children: [_jsx("svg", {
                        width: "34",
                        height: "42",
                        viewBox: "0 0 46 56",
                        className: "shrink-0 mt-1",
                        children: _jsx(Shield, {
                          uid: `battle-${gid}`,
                          x: 23,
                          y: 28,
                          w: 44,
                          color: g.color,
                          heraldry: heraldry[gid],
                          initial: g.name.trim().charAt(0).toUpperCase()
                        })
                      }), _jsxs("span", {
                        className: "flex-1 min-w-0",
                        children: [_jsxs("span", {
                          className: "block",
                          style: {
                            ...serif,
                            fontSize: "1.15rem",
                            color: INK.paper
                          },
                          children: [g.name, " ", won && _jsx("span", {
                            style: {
                              color: g.color
                            },
                            children: "— holds the field"
                          })]
                        }), fx ? _jsxs("span", {
                          className: "block text-sm leading-snug",
                          style: {
                            color: INK.muted
                          },
                          children: [_jsx("span", {
                            className: "text-sm mr-1",
                            style: {
                              ...caps,
                              color: INK.muted
                            },
                            children: fx.stagnation ? "the rot ·" : "the road ·"
                          }), _jsx("span", {
                            style: {
                              color: BAND_COLOR[bandOf(fx.n)]
                            },
                            children: fx.title
                          }), " — ", fx.effect]
                        }) : _jsx("span", {
                          className: "block text-sm",
                          style: {
                            color: INK.muted
                          },
                          children: "Nothing from the road or the camp — this army fights as it stands."
                        })]
                      })]
                    }, gid);
                  }), victors.length > 0 && b.generals.some(gid => !victors.includes(gid)) && _jsxs("div", {
                    className: "mt-3 pt-3",
                    style: {
                      borderTop: `1px solid ${INK.rule}`
                    },
                    children: [_jsx("div", {
                      className: "text-xs mb-2",
                      style: {
                        color: INK.muted
                      },
                      children: "The beaten fall back"
                    }), b.generals.filter(gid => !victors.includes(gid)).map(gid => {
                      const g = campaign.generals.find(x => x.id === gid);
                      if (!g) return null;
                      const opt = b.region ? retreatOptions(gid, b.region, victors) : retreatOptions(gid, b.home[gid], victors, [b.home[b.generals.find(x => x !== gid)]]);
                      const chosen = opt.options.includes(retreatPick[gid]) ? retreatPick[gid] : opt.options[0];
                      return _jsxs("div", {
                        className: "mb-2",
                        children: [_jsxs("div", {
                          className: "text-sm",
                          style: {
                            color: INK.paper
                          },
                          children: [_jsx("span", {
                            style: {
                              color: g.color
                            },
                            children: "■"
                          }), " ", g.name, " →", " ", opt.tier === "stand" ? "nowhere to go" : territoryName(chosen)]
                        }), _jsx("div", {
                          className: "text-xs",
                          style: {
                            color: opt.penalty ? "#d0a04a" : INK.muted
                          },
                          children: RETREAT_TEXT[opt.tier]
                        }), opt.options.length > 1 && _jsxs("div", {
                          className: "text-xs mt-1",
                          style: {
                            color: INK.muted
                          },
                          children: ["drawn at random from ", opt.options.length, ": ", opt.options.map(id => territoryName(id)).join(", ")]
                        })]
                      }, gid);
                    })]
                  }), victors.length === 1 && b.region && _jsxs("button", {
                    onClick: () => setTakeRegion(t => !t),
                    className: "w-full text-left mt-2 py-2 text-sm bg-transparent border-none",
                    style: {
                      color: takeRegion ? INK.paper : INK.muted,
                      cursor: "pointer"
                    },
                    children: [takeRegion ? "☑" : "☐", " The victor takes ", territoryName(b.region)]
                  })]
                }), tallyStep && _jsxs("div", {
                  className: "px-4 py-3 overflow-y-auto",
                  style: {
                    flex: "1 1 auto",
                    minHeight: 0
                  },
                  children: [b.generals.map(gid => {
                    const g = campaign.generals.find(x => x.id === gid);
                    if (!g) return null;
                    const l = tally[gid] || blankLine();
                    const won = victors.includes(gid);
                    return _jsxs("div", {
                      className: "rounded px-3 py-3 mb-2",
                      style: {
                        border: `1px solid ${won ? g.color : INK.rule}`,
                        backgroundColor: won ? INK.panelHi : "transparent"
                      },
                      children: [_jsxs("div", {
                        className: "flex items-center gap-3 mb-3",
                        children: [_jsx("svg", {
                          width: "26",
                          height: "32",
                          viewBox: "0 0 46 56",
                          className: "shrink-0",
                          children: _jsx(Shield, {
                            uid: `tally-${gid}`,
                            x: 23,
                            y: 28,
                            w: 44,
                            color: g.color,
                            heraldry: heraldry[gid],
                            initial: g.name.trim().charAt(0).toUpperCase()
                          })
                        }), _jsxs("span", {
                          style: {
                            ...serif,
                            fontSize: "1.15rem",
                            color: INK.paper
                          },
                          children: [g.name, won && _jsx("span", {
                            style: {
                              color: g.color
                            },
                            children: " — victor"
                          })]
                        })]
                      }), _jsxs("div", {
                        className: "flex flex-wrap items-end gap-4",
                        children: [_jsxs("label", {
                          className: "block",
                          children: [_jsx("span", {
                            className: "block text-xs mb-1",
                            style: {
                              color: INK.paper
                            },
                            children: "Units slain *"
                          }), _jsx("input", {
                            type: "number",
                            min: "0",
                            value: l.slain,
                            style: field,
                            onChange: e => setLine(gid, "slain", e.target.value)
                          })]
                        }), _jsxs("label", {
                          className: "block",
                          children: [_jsx("span", {
                            className: "block text-xs mb-1",
                            style: {
                              color: INK.paper
                            },
                            children: "Units lost *"
                          }), _jsx("input", {
                            type: "number",
                            min: "0",
                            value: l.lost,
                            style: field,
                            onChange: e => setLine(gid, "lost", e.target.value)
                          })]
                        }), _jsxs("label", {
                          className: "block",
                          children: [_jsx("span", {
                            className: "block text-xs mb-1",
                            style: {
                              color: INK.muted
                            },
                            children: "Victory points"
                          }), _jsx("input", {
                            type: "number",
                            value: l.vp,
                            placeholder: "—",
                            style: field,
                            onChange: e => setLine(gid, "vp", e.target.value)
                          })]
                        }), _jsxs("label", {
                          className: "block",
                          children: [_jsx("span", {
                            className: "block text-xs mb-1",
                            style: {
                              color: INK.muted
                            },
                            children: "Banners taken"
                          }), _jsx("input", {
                            type: "number",
                            min: "0",
                            value: l.banners,
                            placeholder: "—",
                            style: field,
                            onChange: e => setLine(gid, "banners", e.target.value)
                          })]
                        }), isChaos(campaign.generals.find(x => x.id === gid)) && _jsxs("label", {
                          className: "block",
                          children: [_jsx("span", {
                            className: "block text-xs mb-1",
                            style: {
                              color: "#b0478f"
                            },
                            children: "Challenges won"
                          }), _jsx("input", {
                            type: "number",
                            min: "0",
                            value: l.challenges,
                            placeholder: "—",
                            style: field,
                            onChange: e => setLine(gid, "challenges", e.target.value)
                          })]
                        }), _jsxs("button", {
                          onClick: () => setLine(gid, "warlord", !l.warlord),
                          className: "rounded px-3 py-2 text-sm bg-transparent",
                          style: {
                            border: `1px solid ${l.warlord ? "#d0a04a" : INK.rule}`,
                            color: l.warlord ? "#d0a04a" : INK.muted,
                            cursor: "pointer"
                          },
                          children: [l.warlord ? "☑" : "☐", " General felled"]
                        })]
                      })]
                    }, gid);
                  }), duel && _jsx("p", {
                    className: "text-xs mb-2",
                    style: {
                      color: INK.muted
                    },
                    children: "Two armies, so slain and lost mirror each other — type one side and the other fills itself in."
                  }), _jsxs("label", {
                    className: "block mt-1",
                    children: [_jsx("span", {
                      className: "block text-xs mb-1",
                      style: {
                        color: INK.muted
                      },
                      children: "Anything worth remembering (optional)"
                    }), _jsx("input", {
                      value: battleNote,
                      onChange: e => setBattleNote(e.target.value),
                      placeholder: "A Grail Knight charge broke the line on turn four…",
                      className: "w-full rounded",
                      style: {
                        ...field,
                        width: "100%"
                      }
                    })]
                  })]
                }), tallyStep && !tallyDone(b) && _jsx("p", {
                  className: "px-4 pb-1 text-xs",
                  style: {
                    color: "#d0a04a"
                  },
                  children: "Units slain and units lost are needed for every army before this can be settled."
                }), _jsxs("div", {
                  className: "p-3 flex gap-2 shrink-0 flex-wrap",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: [!tallyStep ? _jsx("button", {
                    onClick: () => setTallyStep(true),
                    disabled: victors.length === 0,
                    className: "flex-1 rounded py-2 text-sm",
                    style: victors.length === 0 ? {
                      ...ghost,
                      opacity: 0.5,
                      cursor: "default"
                    } : {
                      backgroundColor: "#9c2b2f",
                      color: INK.paper,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: "Record the result"
                  }) : _jsx("button", {
                    onClick: () => {
                      resolveBattle(battleKey(b), victors, takeRegion, tally);
                      close();
                    },
                    disabled: !tallyDone(b),
                    className: "flex-1 rounded py-2 text-sm",
                    style: !tallyDone(b) ? {
                      ...ghost,
                      opacity: 0.5,
                      cursor: "default"
                    } : {
                      backgroundColor: "#9c2b2f",
                      color: INK.paper,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: "Settle it"
                  }), tallyStep && _jsx("button", {
                    onClick: () => setTallyStep(false),
                    className: "rounded py-2 px-4 text-sm",
                    style: ghost,
                    children: "Back"
                  }), _jsx("button", {
                    onClick: close,
                    className: "rounded py-2 px-4 text-sm",
                    style: ghost,
                    children: "Later"
                  })]
                })]
              })
            });
          })(), claimingT && _jsxs(_Fragment, {
            children: [_jsx("div", {
              className: "absolute inset-0",
              style: {
                zIndex: 5
              },
              onClick: () => setClaiming(null)
            }), _jsxs("div", {
              className: "absolute rounded",
              style: {
                ...sheet({
                  position: "absolute",
                  zIndex: 6,
                  left: `${claimPos[0]}%`,
                  top: `${claimPos[1]}%`,
                  transform: "translate(-50%, -50%)",
                  width: 230
                }),
                backgroundColor: INK.panel,
                border: `1px solid ${INK.accent}`,
                boxShadow: "0 10px 30px rgba(0,0,0,0.55)"
              },
              children: [_jsxs("div", {
                className: "px-3 pt-3 pb-2",
                style: {
                  borderBottom: `1px solid ${INK.rule}`
                },
                children: [_jsx("div", {
                  style: {
                    ...serif,
                    fontSize: "1.05rem",
                    color: INK.paper
                  },
                  children: claimingT.name
                }), _jsx("div", {
                  className: "text-xs",
                  style: {
                    color: INK.muted
                  },
                  children: "Who holds it?"
                })]
              }), _jsx("div", {
                className: "py-1 max-h-64 overflow-y-auto",
                children: campaign.generals.map(g => {
                  const isHolder = campaign.ownership[claimingT.id] === g.id;
                  return _jsxs("button", {
                    onClick: () => claim(claimingT.id, g.id),
                    className: "w-full flex items-center gap-3 px-3 py-2 text-left bg-transparent border-none",
                    style: {
                      cursor: "pointer",
                      backgroundColor: isHolder ? INK.panelHi : "transparent"
                    },
                    children: [_jsx("span", {
                      className: "rounded-sm shrink-0",
                      style: {
                        width: 18,
                        height: 18,
                        backgroundColor: g.color,
                        border: `1px solid ${INK.stroke}`
                      }
                    }), _jsxs("span", {
                      className: "flex-1 min-w-0",
                      children: [_jsx("span", {
                        className: "block text-sm truncate",
                        style: {
                          color: INK.paper
                        },
                        children: g.name
                      }), g.faction && _jsx("span", {
                        className: "block text-xs truncate",
                        style: {
                          color: INK.muted
                        },
                        children: g.faction
                      })]
                    }), isHolder && _jsx("span", {
                      className: "text-xs shrink-0",
                      style: {
                        color: INK.accent
                      },
                      children: "holds"
                    })]
                  }, g.id);
                })
              }), _jsxs("div", {
                className: "px-3 py-2",
                style: {
                  borderTop: `1px solid ${INK.rule}`
                },
                children: [_jsx("div", {
                  className: "text-xs mb-2",
                  style: {
                    color: INK.muted
                  },
                  children: "Armies here"
                }), _jsx("div", {
                  className: "flex gap-2 flex-wrap",
                  children: campaign.generals.map(g => {
                    const here = armies[g.id] === claimingT.id;
                    return _jsx("button", {
                      onClick: () => moveArmy(g.id, here ? null : claimingT.id),
                      title: here ? `Withdraw ${g.name}` : `March ${g.name} here`,
                      "aria-label": here ? `Withdraw ${g.name}` : `March ${g.name} here`,
                      className: "bg-transparent border-none p-0",
                      style: {
                        cursor: "pointer",
                        opacity: here ? 1 : 0.4
                      },
                      children: _jsx("svg", {
                        width: "30",
                        height: "37",
                        viewBox: "0 0 46 56",
                        children: _jsx(Shield, {
                          uid: `pick-${g.id}`,
                          x: 23,
                          y: 28,
                          w: 44,
                          color: g.color,
                          heraldry: heraldry[g.id],
                          initial: g.name.trim().charAt(0).toUpperCase()
                        })
                      })
                    }, g.id);
                  })
                })]
              }), _jsxs("div", {
                className: "p-2 flex gap-2",
                style: {
                  borderTop: `1px solid ${INK.rule}`
                },
                children: [_jsx("button", {
                  onClick: () => claim(claimingT.id, null),
                  className: "flex-1 rounded py-2 text-xs",
                  style: ghost,
                  children: "Leave unclaimed"
                }), _jsx("button", {
                  onClick: () => setClaiming(null),
                  className: "rounded py-2 px-3 text-xs",
                  style: ghost,
                  children: "Close"
                })]
              })]
            })]
          })]
        }), _jsx("p", {
          className: "mt-1 text-xs truncate",
          style: {
            color: editing || hover ? INK.paper : INK.muted
          },
          children: footHint
        })]
      }), builderFor && (() => {
        const g = campaign.generals.find(x => x.id === builderFor);
        if (!g) return null;
        const others = campaign.generals.filter(x => x.id !== builderFor);
        return createPortal(_jsx("div", {
          className: "fixed inset-0 overflow-y-auto",
          style: {
            zIndex: 72,
            backgroundColor: INK.night,
            padding: phone ? "10px 0 40px" : "12px 10px 40px"
          },
          children: _jsxs("div", {
            className: "mx-auto",
            style: {
              maxWidth: phone ? "none" : 720,
              padding: 0
            },
            children: [_jsxs("div", {
              className: "flex items-center gap-2 mb-3 flex-wrap",
              style: {
                padding: phone ? "0 10px" : 0
              },
              children: [_jsx("span", {
                style: {
                  ...display,
                  fontSize: "1.5rem",
                  color: INK.paper
                },
                children: "List builder"
              }), _jsx("span", {
                className: "flex-1"
              }), _jsx("button", {
                onClick: () => {
                  setEditUnit(null);
                  setBrowsing(false);
                  setPreviewing(p => !p);
                },
                className: "rounded py-1.5 px-3 text-sm",
                style: ghost,
                children: previewing ? "Edit" : "Preview"
              }), _jsx("button", {
                onClick: () => {
                  setEditUnit(null);
                  setPreviewing(false);
                  setBrowsing(b => !b);
                },
                className: "rounded py-1.5 px-3 text-sm",
                style: ghost,
                children: browsing ? "This list" : "Army list"
              }), _jsx("button", {
                onClick: () => {
                  setEditUnit(null);
                  setBrowsing(false);
                  setPreviewing(false);
                  setBuilderFor(null);
                },
                className: "rounded py-1.5 px-3 text-sm",
                style: ghost,
                children: "Close"
              })]
            }), _jsx("div", {
              className: "flex gap-1 mb-3 flex-wrap",
              style: {
                padding: phone ? "0 10px" : 0
              },
              children: [g, ...others].map(x => _jsx("button", {
                onClick: () => {
                  setEditUnit(null);
                  setBuilderFor(x.id);
                },
                className: "text-xs rounded px-2 py-1",
                style: {
                  ...ghost,
                  color: x.id === builderFor ? INK.night : x.color || INK.muted,
                  backgroundColor: x.id === builderFor ? x.color || INK.accent : "transparent",
                  borderColor: x.color || INK.rule
                },
                children: x.name
              }, x.id))
            }), previewing ? _jsx("div", {
              className: "sheet",
              style: {
                backgroundColor: "#f4ecd8",
                color: "#2e2a24",
                padding: phone ? "14px 10px 20px" : "16px 14px 22px",
                borderRadius: phone ? 0 : 2
              },
              children: _jsx(ArmyCards, {
                general: g,
                roster: rosterOf(campaign, g.id),
                catalogue: catalogueOf(campaign, g.faction || ""),
                items: itemsOf(campaign, g.faction || ""),
                lores: campaign.lores || {},
                borne: borneBy(campaign, g.id),
                credit: campaign.catalogueCredit || ""
              })
            }) : _jsx("div", {
              className: phone ? "" : "rounded",
              style: {
                backgroundColor: INK.panel,
                padding: phone ? "12px 10px" : 14,
                border: phone ? "none" : `1px solid ${INK.rule}`,
                borderTop: phone ? `1px solid ${INK.rule}` : undefined
              },
              children: (() => {
                const roster = rosterOf(campaign, g.id);
                const unit = roster.units.find(x => x.id === editUnit);
                const col = {
                  ink: INK.paper,
                  faint: INK.muted,
                  rule: INK.rule,
                  warn: "#c9683f",
                  accent: INK.accent
                };
                if (browsing) return _jsx(CataloguePicker, {
                  faction: g.faction || "",
                  catalogue: catalogueOf(campaign, g.faction || ""),
                  col: col,
                  editable: canEditRoster(g.id),
                  onAdd: row => {
                    addUnit(g.id, row);
                    setBrowsing(false);
                  },
                  onClose: () => setBrowsing(false)
                });
                if (unit) return _jsx(UnitEditor, {
                  u: unit,
                  items: itemsOf(campaign, g.faction || ""),
                  lores: campaign.lores || {},
                  col: col,
                  editable: canEditRoster(g.id),
                  onSet: (rowId, patch) => setUnit(g.id, rowId, patch),
                  onBack: () => setEditUnit(null),
                  role: roleFor(g),
                  bound: boundRole(g.id, unit.id),
                  onBind: (rowId, on) => bindRole(g.id, rowId, on)
                });
                return _jsx(MusterList, {
                  general: g,
                  roster: roster,
                  muster: musterOf(campaign),
                  catalogue: catalogueOf(campaign, g.faction || ""),
                  editable: canEditRoster(g.id),
                  onAdd: u => addUnit(g.id, u),
                  onSet: (rowId, patch) => setUnit(g.id, rowId, patch),
                  onDrop: rowId => dropUnit(g.id, rowId),
                  onOpen: rowId => setEditUnit(rowId)
                });
              })()
            }), campaign.catalogueCredit && !previewing && _jsx("p", {
              className: "text-xs mt-3",
              style: {
                color: INK.muted
              },
              children: campaign.catalogueCredit
            }), catalogueOf(campaign, g.faction || "").length === 0 && _jsxs("p", {
              className: "text-sm mt-3",
              style: {
                color: INK.muted
              },
              children: ["No units loaded for ", factionKey(g.faction) || "this army", " yet, so every unit has to be typed by hand. The Grand Duke can load a catalogue from the generals panel."]
            })]
          })
        }), document.body);
      })(), panelOpen && isHost && _jsx("div", {
        className: "fixed inset-0",
        style: {
          zIndex: 44,
          backgroundColor: "rgba(6,10,13,0.45)"
        },
        onClick: () => setPanelOpen(false)
      }), _jsxs("div", {
        className: panelOpen && isHost ? "fixed" : "hidden",
        style: {
          /* A drawer with a sliver of map beside it wastes the only
             width a phone has. */
          zIndex: 45,
          top: 0,
          right: 0,
          bottom: 0,
          width: phone ? "100%" : 380,
          maxWidth: phone ? "none" : "92vw",
          left: phone ? 0 : undefined,
          overflowY: "auto",
          overflowX: "hidden",
          backgroundColor: INK.night,
          borderLeft: `1px solid ${INK.rule}`,
          boxShadow: "-14px 0 38px rgba(0,0,0,0.5)",
          padding: 12
        },
        children: [_jsx("div", {
          className: "flex justify-end mb-2",
          children: _jsx("button", {
            onClick: () => setPanelOpen(false),
            "aria-label": "Close the panel",
            className: "bg-transparent border-none text-2xl leading-none px-2",
            style: {
              color: INK.muted,
              cursor: "pointer",
              minHeight: 36,
              minWidth: 36
            },
            children: "×"
          })
        }), _jsxs("div", {
          className: "rounded p-4",
          style: {
            backgroundColor: INK.panel,
            border: `1px solid ${INK.rule}`
          },
          children: [_jsxs("div", {
            className: "flex items-center justify-between mb-4 pb-3",
            style: {
              borderBottom: `1px solid ${INK.rule}`
            },
            children: [_jsxs("span", {
              style: {
                ...serif,
                fontSize: "1.05rem"
              },
              children: ["Round ", campaign.round]
            }), _jsxs("div", {
              className: "flex gap-1",
              children: [_jsx(SmallBtn, {
                onClick: () => changeRound(-1),
                label: "Previous round",
                children: "–"
              }), _jsx(SmallBtn, {
                onClick: () => changeRound(1),
                label: "Next round",
                children: "+"
              })]
            })]
          }), _jsxs("div", {
            className: "flex items-center justify-between mb-4 pb-3",
            style: {
              borderBottom: `1px solid ${INK.rule}`
            },
            children: [_jsxs("span", {
              className: "min-w-0",
              children: [_jsxs("span", {
                style: {
                  ...serif,
                  fontSize: "1.05rem"
                },
                children: [musterOf(campaign), " points"]
              }), _jsxs("span", {
                className: "block text-xs",
                style: {
                  color: INK.muted
                },
                children: ["The muster every army is built to · ", formatFor(musterOf(campaign)).toLowerCase(), " on ", tableFor(musterOf(campaign))]
              })]
            }), _jsxs("div", {
              className: "flex gap-1 shrink-0",
              children: [_jsx(SmallBtn, {
                onClick: () => changeMuster(-1),
                label: "Smaller muster",
                children: "–"
              }), _jsx(SmallBtn, {
                onClick: () => changeMuster(1),
                label: "Bigger muster",
                children: "+"
              })]
            })]
          }), _jsxs("div", {
            className: "flex flex-col gap-1",
            children: [campaign.generals.map(g => {
              const held = countFor(g.id);
              if (removing === g.id) {
                return _jsxs("div", {
                  className: "rounded px-2 py-2",
                  style: {
                    backgroundColor: INK.panelHi
                  },
                  children: [_jsxs("p", {
                    className: "text-sm mb-2 leading-snug",
                    style: {
                      color: INK.paper
                    },
                    children: ["Remove ", g.name, "?", held > 0 && ` ${held} province${held === 1 ? "" : "s"} will be released.`]
                  }), _jsxs("div", {
                    className: "flex gap-2",
                    children: [_jsx("button", {
                      onClick: () => removeGeneral(g),
                      className: "flex-1 rounded py-1 text-sm",
                      style: {
                        backgroundColor: "#9c2b2f",
                        color: INK.paper,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Remove"
                    }), _jsx("button", {
                      onClick: () => setRemoving(null),
                      className: "rounded py-1 px-3 text-sm",
                      style: ghost,
                      children: "Cancel"
                    })]
                  })]
                }, g.id);
              }
              return _jsxs("div", {
                className: "flex items-center gap-3 rounded px-2 py-2",
                children: [_jsx("span", {
                  className: "rounded-sm shrink-0",
                  style: {
                    width: 20,
                    height: 20,
                    backgroundColor: g.color,
                    border: `1px solid ${INK.stroke}`
                  }
                }), _jsxs("div", {
                  className: "flex-1 min-w-0",
                  children: [_jsx("input", {
                    value: g.name,
                    onChange: e => editGeneral(g.id, "name", e.target.value),
                    className: "w-full bg-transparent border-none outline-none text-sm",
                    style: {
                      color: INK.paper,
                      padding: "4px 0",
                      minHeight: 30
                    },
                    "aria-label": "General's name"
                  }), _jsx("input", {
                    value: g.faction,
                    onChange: e => editGeneral(g.id, "faction", e.target.value),
                    placeholder: "Faction",
                    className: "w-full bg-transparent border-none outline-none text-xs",
                    style: {
                      color: INK.muted,
                      padding: "4px 0",
                      minHeight: 28
                    },
                    "aria-label": "Faction"
                  })]
                }), _jsx("button", {
                  onClick: () => commit(c => ({
                    ...c,
                    hostId: g.id
                  }), {
                    text: `${g.name} runs the campaign`,
                    revert: null
                  }),
                  "aria-label": g.id === hostId ? `${g.name} runs the campaign` : `Let ${g.name} run the campaign`,
                  title: g.id === hostId ? "Runs the campaign" : "Let them run the campaign",
                  className: "text-sm bg-transparent border-none shrink-0 leading-none",
                  style: {
                    color: g.id === hostId ? INK.accent : INK.rule,
                    cursor: "pointer",
                    minWidth: 30,
                    minHeight: 30,
                    padding: 0
                  },
                  children: "♔"
                }), _jsx("button", {
                  onClick: () => release(g.id, !released.includes(g.id)),
                  "aria-label": released.includes(g.id) ? `${g.name} can choose again` : `Let ${g.name} choose again`,
                  title: released.includes(g.id) ? "Waiting for them to choose again" : "Let this player choose a different general",
                  className: "text-sm bg-transparent border-none shrink-0 leading-none",
                  style: {
                    color: released.includes(g.id) ? INK.accent : INK.rule,
                    cursor: "pointer",
                    minWidth: 30,
                    minHeight: 30,
                    padding: 0
                  },
                  children: "↻"
                }), _jsx("span", {
                  className: "text-sm tabular-nums",
                  style: {
                    color: INK.paper
                  },
                  children: held
                }), campaign.generals.length > 1 && _jsx("button", {
                  onClick: () => setRemoving(g.id),
                  "aria-label": `Remove ${g.name}`,
                  className: "text-base bg-transparent border-none shrink-0 leading-none",
                  style: {
                    color: INK.muted,
                    cursor: "pointer",
                    minWidth: 30,
                    minHeight: 30,
                    padding: 0
                  },
                  children: "×"
                })]
              }, g.id);
            }), _jsxs("div", {
              className: "flex items-center gap-3 rounded px-2 py-2 mt-1",
              style: {
                borderTop: `1px solid ${INK.rule}`
              },
              children: [_jsx("span", {
                className: "rounded-sm shrink-0",
                style: {
                  width: 20,
                  height: 20,
                  backgroundColor: INK.land,
                  border: `1px solid ${INK.stroke}`
                }
              }), _jsx("span", {
                className: "flex-1 text-sm",
                style: {
                  color: INK.muted
                },
                children: "Unclaimed"
              }), _jsx("span", {
                className: "text-sm tabular-nums",
                style: {
                  color: INK.muted
                },
                children: unclaimed
              })]
            })]
          }), _jsxs("div", {
            className: "mt-4 pt-3 flex flex-col gap-2",
            style: {
              borderTop: `1px solid ${INK.rule}`
            },
            children: [_jsx("button", {
              onClick: addGeneral,
              className: "w-full rounded py-2 text-sm",
              style: ghost,
              children: "Add a general"
            }), confirmClear ? _jsxs("div", {
              children: [_jsxs("p", {
                className: "text-xs mb-2 leading-snug",
                style: {
                  color: "#d0a04a"
                },
                children: ["Every province is released, and with it everything the campaign has recorded: the ", (campaign.stats || []).length, " battle", (campaign.stats || []).length === 1 ? "" : "s", ", the standings, the knights' honours, the WAAAGH, and the log. Armies and their lists stay. The log goes too, so there will be nothing left to undo this with."]
              }), _jsxs("div", {
                className: "flex gap-2",
                children: [_jsx("button", {
                  onClick: clearAll,
                  className: "flex-1 rounded py-2 text-sm",
                  style: {
                    backgroundColor: "#9c2b2f",
                    color: INK.paper,
                    border: "none",
                    cursor: "pointer"
                  },
                  children: "Reset it all"
                }), _jsx("button", {
                  onClick: () => setConfirmClear(false),
                  className: "rounded py-2 px-3 text-sm",
                  style: ghost,
                  children: "Keep"
                })]
              })]
            }) : _jsx("button", {
              onClick: () => setConfirmClear(true),
              className: "w-full rounded py-2 text-sm",
              style: ghost,
              children: "Reset the campaign"
            }), _jsx("button", {
              onClick: () => {
                if (hostAuth) {
                  if (window.confirm("Remove the host passphrase? Anyone picking your name could then run the campaign.")) {
                    setHostPassphrase(null);
                  }
                  return;
                }
                const a = window.prompt("Choose a host passphrase. Only a device that has it can run the campaign.");
                if (!a) return;
                const bb = window.prompt("Type it again to be sure.");
                if (a !== bb) {
                  window.alert("Those did not match — nothing was set.");
                  return;
                }
                setHostPassphrase(a);
              },
              className: "w-full rounded py-2 text-sm mt-2",
              style: ghost,
              children: hostAuth ? "Remove the host passphrase" : "Set a host passphrase"
            })]
          })]
        }), _jsx("div", {
          className: "rounded mt-3",
          style: {
            backgroundColor: INK.panel,
            border: `1px solid ${INK.rule}`
          },
          children: _jsxs("div", {
            className: "px-4 py-3",
            children: [_jsx("span", {
              style: {
                ...serif,
                fontSize: "1.05rem"
              },
              children: "Unit catalogue"
            }), _jsx("div", {
              className: "text-sm mt-1",
              style: {
                color: INK.muted
              },
              children: catalogueCount() > 0 ? `${catalogueCount()} units across ${Object.keys(campaign.catalogue || {}).length} armies. Everyone picks from these when building a list.` : "Empty. Every unit has to be typed by hand until a catalogue is loaded."
            }), catalogueNote && _jsx("div", {
              className: "text-sm mt-2",
              style: {
                color: catalogueNote.bad ? "#c9683f" : INK.accent
              },
              children: catalogueNote.text
            }), _jsxs("label", {
              className: "rounded py-1 px-3 text-sm inline-block mt-2",
              style: {
                ...ghost,
                cursor: "pointer"
              },
              children: [catalogueCount() > 0 ? "Load a newer catalogue" : "Load a catalogue", _jsx("input", {
                type: "file",
                accept: "application/json,.json",
                className: "hidden",
                onChange: e => {
                  const f = e.target.files && e.target.files[0];
                  e.target.value = "";
                  if (f) loadCatalogue(f);
                }
              })]
            })]
          })
        }), _jsxs("div", {
          className: "rounded mt-3",
          style: {
            backgroundColor: INK.panel,
            border: `1px solid ${INK.rule}`
          },
          children: [_jsxs("div", {
            className: "flex items-center justify-between px-4 py-3",
            children: [_jsx("span", {
              style: {
                ...serif,
                fontSize: "1.05rem"
              },
              children: "Armies"
            }), _jsx("button", {
              onClick: () => setShowArmies(s => !s),
              className: "rounded py-1 px-3 text-sm",
              style: ghost,
              children: showArmies ? "Hide" : "Show"
            })]
          }), _jsxs("div", {
            className: "px-4 pb-4 flex flex-col gap-2",
            children: [campaign.generals.map((g, gi) => {
              const at = armies[g.id];
              return _jsxs("div", {
                className: "flex flex-col gap-2",
                children: [_jsxs("div", {
                  className: "flex items-center gap-3",
                  children: [_jsxs("label", {
                    style: {
                      cursor: "pointer"
                    },
                    title: "Upload heraldry",
                    children: [_jsx("svg", {
                      width: "30",
                      height: "37",
                      viewBox: "0 0 46 56",
                      children: _jsx(Shield, {
                        uid: `panel-${g.id}`,
                        x: 23,
                        y: 28,
                        w: 44,
                        color: g.color,
                        heraldry: heraldry[g.id],
                        initial: g.name.trim().charAt(0).toUpperCase()
                      })
                    }), _jsx("input", {
                      type: "file",
                      accept: "image/*",
                      className: "hidden",
                      onChange: e => pickHeraldry(g.id, e.target.files?.[0])
                    })]
                  }), _jsxs("div", {
                    className: "flex-1 min-w-0",
                    children: [_jsx("span", {
                      className: "block text-sm truncate",
                      style: {
                        color: INK.paper
                      },
                      children: g.name
                    }), _jsx("span", {
                      className: "block text-xs truncate",
                      style: {
                        color: at ? INK.paper : INK.muted
                      },
                      children: at ? territoryName(at) : "Not deployed"
                    }), _jsxs("span", {
                      className: "block text-xs truncate",
                      style: {
                        color: INK.muted
                      },
                      children: [(campaign.capitals || {})[g.id] ? `capital: ${territoryName((campaign.capitals || {})[g.id])}` : "no capital yet", at && (campaign.capitals || {})[g.id] !== at && _jsx("button", {
                        onClick: () => setCapital(g.id, at),
                        className: "ml-2 bg-transparent border-none p-0 text-xs",
                        style: {
                          color: INK.accent,
                          cursor: "pointer"
                        },
                        children: "set here"
                      })]
                    })]
                  }), !turn.running && _jsxs("span", {
                    className: "flex flex-col shrink-0",
                    children: [_jsx("button", {
                      onClick: () => moveGeneral(gi, gi - 1),
                      "aria-label": `Move ${g.name} earlier`,
                      className: "text-xs bg-transparent border-none p-0 leading-none",
                      style: {
                        color: INK.muted,
                        cursor: "pointer"
                      },
                      children: "▲"
                    }), _jsx("button", {
                      onClick: () => moveGeneral(gi, gi + 1),
                      "aria-label": `Move ${g.name} later`,
                      className: "text-xs bg-transparent border-none p-0 leading-none",
                      style: {
                        color: INK.muted,
                        cursor: "pointer"
                      },
                      children: "▼"
                    })]
                  }), heraldry[g.id] && _jsx("button", {
                    onClick: () => clearHeraldry(g.id),
                    className: "text-xs bg-transparent border-none p-0",
                    style: {
                      color: INK.muted,
                      cursor: "pointer"
                    },
                    children: "clear"
                  }), at && _jsx("button", {
                    onClick: () => moveArmy(g.id, null),
                    className: "text-xs bg-transparent border-none p-0",
                    style: {
                      color: INK.accent,
                      cursor: "pointer"
                    },
                    children: "withdraw"
                  })]
                }), (campaign.effects || {})[g.id] && _jsxs("div", {
                  className: "rounded px-3 py-2 -mt-1",
                  style: {
                    backgroundColor: INK.panelHi
                  },
                  children: [_jsx("div", {
                    className: "flex items-baseline gap-2",
                    children: _jsx("span", {
                      className: "text-sm",
                      style: {
                        ...serif,
                        color: BAND_COLOR[bandOf(campaign.effects[g.id].n)]
                      },
                      children: campaign.effects[g.id].title
                    })
                  }), _jsx("p", {
                    className: "text-xs leading-snug mt-1",
                    style: {
                      color: INK.muted
                    },
                    children: campaign.effects[g.id].effect
                  })]
                })]
              }, g.id);
            }), _jsx("p", {
              className: "text-xs leading-snug",
              style: {
                color: INK.muted
              },
              children: "Tap a shield to upload heraldry. To move an army, tap its region on the map."
            }), heraldryNote && _jsx("p", {
              className: "text-xs leading-snug",
              style: {
                color: INK.muted
              },
              children: heraldryNote
            })]
          })]
        }), _jsxs("div", {
          className: "rounded mt-3",
          style: {
            backgroundColor: INK.panel,
            border: `1px solid ${INK.rule}`
          },
          children: [_jsxs("button", {
            onClick: () => setShowAdmin(v => !v),
            className: "w-full flex items-center justify-between px-4 py-3 bg-transparent border-none",
            style: {
              color: INK.paper,
              cursor: "pointer"
            },
            "aria-expanded": showAdmin,
            children: [_jsx("span", {
              style: {
                ...serif,
                fontSize: "1.05rem"
              },
              children: "Admin"
            }), _jsx("span", {
              className: "text-sm",
              style: {
                color: INK.muted
              },
              children: showAdmin ? "▾" : "▸"
            })]
          }), showAdmin && _jsxs("div", {
            className: "px-2 pb-2",
            children: [_jsx("p", {
              className: "text-xs leading-snug px-2 pb-2",
              style: {
                color: INK.muted
              },
              children: "Setting up the map, not playing on it. Everyone sees these changes."
            }), _jsxs("div", {
              className: "rounded mt-3",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${editing ? INK.accent : INK.rule}`
              },
              children: [_jsxs("div", {
                className: "flex items-center justify-between px-4 py-3",
                children: [_jsx("span", {
                  style: {
                    ...serif,
                    fontSize: "1.05rem"
                  },
                  children: "Borders"
                }), _jsx("button", {
                  onClick: () => {
                    setEditing(s => !s);
                    setDrawing(null);
                    setPending(null);
                    setSelected(null);
                    setSplitting(null);
                    setRouting(false);
                    setRoutePick(null);
                  },
                  className: "rounded py-1 px-3 text-sm",
                  style: editing ? {
                    backgroundColor: INK.accent,
                    color: INK.night,
                    border: "none",
                    cursor: "pointer"
                  } : ghost,
                  children: editing ? "Done" : "Edit"
                })]
              }), editing && _jsx("div", {
                className: "px-4 pb-4 flex flex-col gap-3",
                children: pending ? _jsxs(_Fragment, {
                  children: [_jsx("p", {
                    className: "text-xs leading-snug",
                    style: {
                      color: INK.muted
                    },
                    children: "Name this territory."
                  }), _jsx("input", {
                    autoFocus: true,
                    value: pendingName,
                    onChange: e => setPendingName(e.target.value),
                    onKeyDown: e => e.key === "Enter" && saveShape(),
                    placeholder: "Territory name",
                    className: "w-full rounded px-2 py-2 text-sm",
                    style: {
                      backgroundColor: INK.night,
                      color: INK.paper,
                      border: `1px solid ${INK.rule}`,
                      outline: "none"
                    }
                  }), _jsxs("div", {
                    className: "flex gap-2",
                    children: [_jsx("button", {
                      onClick: saveShape,
                      className: "flex-1 rounded py-2 text-sm",
                      style: {
                        backgroundColor: INK.accent,
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Save territory"
                    }), _jsx("button", {
                      onClick: () => setPending(null),
                      className: "rounded py-2 px-3 text-sm",
                      style: ghost,
                      children: "Discard"
                    })]
                  })]
                }) : drawing ? _jsxs(_Fragment, {
                  children: [_jsxs("p", {
                    className: "text-xs leading-snug",
                    style: {
                      color: INK.muted
                    },
                    children: ["Tap the map to drop corners around the province. ", drawing.length, " placed."]
                  }), _jsxs("div", {
                    className: "flex gap-2",
                    children: [_jsx("button", {
                      onClick: finishShape,
                      disabled: drawing.length < 3,
                      className: "flex-1 rounded py-2 text-sm",
                      style: drawing.length < 3 ? {
                        ...ghost,
                        cursor: "default",
                        opacity: 0.5
                      } : {
                        backgroundColor: INK.accent,
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Finish"
                    }), _jsx("button", {
                      onClick: () => setDrawing(drawing.slice(0, -1)),
                      className: "rounded py-2 px-3 text-sm",
                      style: ghost,
                      children: "Back"
                    }), _jsx("button", {
                      onClick: () => setDrawing(null),
                      className: "rounded py-2 px-3 text-sm",
                      style: ghost,
                      children: "Cancel"
                    })]
                  })]
                }) : _jsxs(_Fragment, {
                  children: [_jsx("button", {
                    onClick: () => {
                      setSelected(null);
                      setDrawing([]);
                    },
                    className: "w-full rounded py-2 text-sm",
                    style: {
                      backgroundColor: INK.accent,
                      color: INK.night,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: "Draw a new province"
                  }), selectedT && _jsxs("div", {
                    className: "rounded p-3 flex flex-col gap-2",
                    style: {
                      backgroundColor: INK.panelHi
                    },
                    children: [_jsx("input", {
                      value: selectedT.name,
                      onChange: e => patchTerritory(selectedT.id, {
                        name: e.target.value
                      }),
                      className: "w-full rounded px-2 py-2 text-sm",
                      style: {
                        backgroundColor: INK.night,
                        color: INK.paper,
                        border: `1px solid ${INK.rule}`,
                        outline: "none"
                      },
                      "aria-label": "Territory name"
                    }), _jsx("input", {
                      value: selectedT.group || "",
                      onChange: e => patchTerritory(selectedT.id, {
                        group: e.target.value
                      }),
                      placeholder: "Territory it belongs to",
                      className: "w-full rounded px-2 py-2 text-xs",
                      style: {
                        backgroundColor: INK.night,
                        color: INK.muted,
                        border: `1px solid ${INK.rule}`,
                        outline: "none"
                      },
                      "aria-label": "Territory"
                    }), _jsx("textarea", {
                      value: (selectedT.perils || []).join("\n"),
                      onChange: e => patchTerritory(selectedT.id, {
                        perils: e.target.value.split("\n")
                      }),
                      placeholder: "Perils on the way here, one per line.\nLeave empty to use the defaults.",
                      rows: 4,
                      className: "w-full rounded px-2 py-2 text-xs",
                      style: {
                        backgroundColor: INK.night,
                        color: INK.paper,
                        border: `1px solid ${INK.rule}`,
                        outline: "none",
                        resize: "vertical"
                      },
                      "aria-label": "Peril messages for this territory"
                    }), splitting ? _jsxs(_Fragment, {
                      children: [_jsx("p", {
                        className: "text-xs leading-snug",
                        style: {
                          color: INK.accent
                        },
                        children: splitting.length === 0 ? "Tap where the cut starts, just outside the territory." : "Now tap where it ends, on the far side."
                      }), _jsx("button", {
                        onClick: () => setSplitting(null),
                        className: "w-full rounded py-2 text-sm",
                        style: ghost,
                        children: "Cancel the cut"
                      })]
                    }) : _jsx("button", {
                      onClick: () => {
                        setSplitNote("");
                        setSplitting([]);
                      },
                      className: "w-full rounded py-2 text-sm",
                      style: {
                        backgroundColor: INK.accent,
                        color: INK.night,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Split in two"
                    }), splitNote && _jsx("p", {
                      className: "text-xs leading-snug",
                      style: {
                        color: "#d08a6a"
                      },
                      children: splitNote
                    }), _jsxs("p", {
                      className: "text-xs leading-snug",
                      style: {
                        color: INK.muted
                      },
                      children: [selectedT.points.length, " corners. Drag one to move it, double-tap to remove it."]
                    }), _jsxs("div", {
                      className: "flex gap-2",
                      children: [_jsx("button", {
                        onClick: () => deleteTerritory(selectedT.id),
                        className: "flex-1 rounded py-2 text-sm",
                        style: {
                          backgroundColor: "#9c2b2f",
                          color: INK.paper,
                          border: "none",
                          cursor: "pointer"
                        },
                        children: "Delete province"
                      }), _jsx("button", {
                        onClick: () => {
                          setSelected(null);
                          setSplitting(null);
                        },
                        className: "rounded py-2 px-3 text-sm",
                        style: ghost,
                        children: "Deselect"
                      })]
                    })]
                  }), _jsx("button", {
                    onClick: () => setShowLabels(s => !s),
                    className: "w-full rounded py-2 text-sm",
                    style: ghost,
                    children: showLabels ? "Show names on selection only" : "Show every name at once"
                  }), wipeAll ? _jsxs("div", {
                    className: "flex gap-2",
                    children: [_jsxs("button", {
                      onClick: wipeTerritories,
                      className: "flex-1 rounded py-2 text-sm",
                      style: {
                        backgroundColor: "#9c2b2f",
                        color: INK.paper,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: ["Delete all ", territories.length]
                    }), _jsx("button", {
                      onClick: () => setWipeAll(false),
                      className: "rounded py-2 px-3 text-sm",
                      style: ghost,
                      children: "Keep"
                    })]
                  }) : _jsx("button", {
                    onClick: () => setWipeAll(true),
                    className: "w-full rounded py-2 text-sm",
                    style: ghost,
                    children: "Delete every province"
                  })]
                })
              })]
            }), _jsxs("div", {
              className: "rounded mt-3",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${routing ? INK.accent : INK.rule}`
              },
              children: [_jsxs("div", {
                className: "flex items-center justify-between px-4 py-3",
                children: [_jsx("span", {
                  style: {
                    ...serif,
                    fontSize: "1.05rem"
                  },
                  children: "Routes"
                }), _jsxs("div", {
                  className: "flex gap-2 items-center",
                  children: [_jsx("span", {
                    className: "text-sm",
                    style: {
                      color: INK.muted
                    },
                    children: routes.length
                  }), _jsx("button", {
                    onClick: () => {
                      setRouting(s => !s);
                      setRoutePick(null);
                      setSelectedRoute(null);
                      setEditing(false);
                      setClaiming(null);
                    },
                    className: "rounded py-1 px-3 text-sm",
                    style: routing ? {
                      backgroundColor: INK.accent,
                      color: INK.night,
                      border: "none",
                      cursor: "pointer"
                    } : ghost,
                    children: routing ? "Done" : "Edit"
                  })]
                })]
              }), routing && _jsxs("div", {
                className: "px-4 pb-4 flex flex-col gap-3",
                children: [_jsx("div", {
                  className: "flex gap-1",
                  children: Object.entries(ROUTE_STYLES).map(([k, st]) => _jsx("button", {
                    onClick: () => selectedRoute ? retypeRoute(selectedRoute, k) : setRouteKind(k),
                    className: "flex-1 rounded py-2 text-xs",
                    style: {
                      backgroundColor: !selectedRoute && routeKind === k ? INK.panelHi : "transparent",
                      color: st.color,
                      border: `1px solid ${!selectedRoute && routeKind === k ? st.color : INK.rule}`,
                      cursor: "pointer"
                    },
                    children: st.label
                  }, k))
                }), selectedRoute ? _jsxs("div", {
                  className: "rounded p-3 flex flex-col gap-2",
                  style: {
                    backgroundColor: INK.panelHi
                  },
                  children: [_jsxs("p", {
                    className: "text-sm leading-snug",
                    style: {
                      color: INK.paper
                    },
                    children: [territoryName(routes.find(r => r.id === selectedRoute)?.a), " to ", territoryName(routes.find(r => r.id === selectedRoute)?.b)]
                  }), _jsx("p", {
                    className: "text-xs",
                    style: {
                      color: INK.muted
                    },
                    children: "Tap a type above to change it. Drag the white handle on the line to bend it by hand."
                  }), routes.find(r => r.id === selectedRoute)?.bow != null && _jsx("button", {
                    onClick: () => setRouteBow(selectedRoute, null),
                    className: "w-full rounded py-2 text-xs",
                    style: ghost,
                    children: "Back to automatic curve"
                  }), _jsxs("div", {
                    className: "flex gap-2",
                    children: [_jsx("button", {
                      onClick: () => removeRoute(selectedRoute),
                      className: "flex-1 rounded py-2 text-sm",
                      style: {
                        backgroundColor: "#9c2b2f",
                        color: INK.paper,
                        border: "none",
                        cursor: "pointer"
                      },
                      children: "Close this route"
                    }), _jsx("button", {
                      onClick: () => setSelectedRoute(null),
                      className: "rounded py-2 px-3 text-sm",
                      style: ghost,
                      children: "Deselect"
                    })]
                  })]
                }) : _jsx("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: routePick ? `${territoryName(routePick)} picked — now tap the territory it connects to.` : "Tap two territories to link them, or tap a line to change or close it. The number on each is how many routes it has."
                }), confirmSuggest ? _jsxs("div", {
                  className: "flex gap-2",
                  children: [_jsx("button", {
                    onClick: suggestRoutes,
                    className: "flex-1 rounded py-2 text-sm",
                    style: {
                      backgroundColor: INK.accent,
                      color: INK.night,
                      border: "none",
                      cursor: "pointer"
                    },
                    children: "Link nearest neighbours"
                  }), _jsx("button", {
                    onClick: () => setConfirmSuggest(false),
                    className: "rounded py-2 px-3 text-sm",
                    style: ghost,
                    children: "No"
                  })]
                }) : _jsx("button", {
                  onClick: () => setConfirmSuggest(true),
                  className: "w-full rounded py-2 text-sm",
                  style: ghost,
                  children: "Fill gaps automatically"
                }), shortOfRoutes.length > 0 && _jsxs("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: "#d0a04a"
                  },
                  children: ["Under two routes: ", shortOfRoutes.map(t => t.name).join(", ")]
                }), overRoutes.length > 0 && _jsxs("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: "#d0a04a"
                  },
                  children: ["More than three: ", overRoutes.map(t => t.name).join(", ")]
                }), crossingRoutes.length > 0 && _jsxs("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: "#d0a04a"
                  },
                  children: [crossingRoutes.length, " route", crossingRoutes.length === 1 ? "" : "s", " can't avoid crossing another region:", " ", crossingRoutes.map(r => `${territoryName(r.a)}–${territoryName(r.b)}`).join(", ")]
                }), _jsx("button", {
                  onClick: clearRoutes,
                  className: "w-full rounded py-2 text-sm",
                  style: ghost,
                  children: "Close every route"
                })]
              }), !routing && routes.length > 0 && _jsxs("div", {
                className: "px-4 pb-4 flex flex-col gap-2",
                children: [_jsx("button", {
                  onClick: () => setEndStyle(s => s === "border" ? "centre" : "border"),
                  className: "w-full rounded py-2 text-sm",
                  style: ghost,
                  children: endStyle === "border" ? "Lines run border to border" : "Lines run centre to centre"
                }), _jsx("button", {
                  onClick: () => setShowRoutes(s => !s),
                  className: "w-full rounded py-2 text-sm",
                  style: ghost,
                  children: showRoutes ? "Show routes only for the chosen army" : "Show every route at once"
                })]
              })]
            }), _jsxs("div", {
              className: "rounded mt-3",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${INK.rule}`
              },
              children: [_jsxs("button", {
                onClick: () => setShowBackdropPanel(s => !s),
                className: "w-full flex items-center justify-between px-4 py-3 bg-transparent border-none",
                style: {
                  color: INK.paper,
                  cursor: "pointer"
                },
                "aria-expanded": showBackdropPanel,
                children: [_jsx("span", {
                  style: {
                    ...serif,
                    fontSize: "1.05rem"
                  },
                  children: "Map artwork"
                }), _jsxs("span", {
                  className: "text-sm",
                  style: {
                    color: INK.muted
                  },
                  children: [backdrop ? "on" : "none", " ", showBackdropPanel ? "▾" : "▸"]
                })]
              }), showBackdropPanel && _jsxs("div", {
                className: "px-4 pb-4 flex flex-col gap-3",
                children: [_jsxs("label", {
                  className: "w-full rounded py-2 text-sm text-center",
                  style: {
                    ...ghost,
                    display: "block"
                  },
                  children: [backdrop ? "Replace image" : "Choose your map image", _jsx("input", {
                    type: "file",
                    accept: "image/*",
                    className: "hidden",
                    onChange: e => pickImage(e.target.files?.[0])
                  })]
                }), imgNote && _jsx("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: imgNote
                }), backdrop && _jsxs(_Fragment, {
                  children: [_jsx(Slider, {
                    label: "Artwork opacity",
                    value: backdrop.opacity,
                    min: 0.1,
                    max: 1,
                    step: 0.05,
                    onChange: v => adjust("opacity", v),
                    display: `${Math.round(backdrop.opacity * 100)}%`
                  }), _jsx(Slider, {
                    label: "Size",
                    value: backdrop.scale,
                    min: 0.6,
                    max: 1.8,
                    step: 0.01,
                    onChange: v => adjust("scale", v),
                    display: `${Math.round(backdrop.scale * 100)}%`
                  }), _jsx(Slider, {
                    label: "Move across",
                    value: backdrop.x,
                    min: -500,
                    max: 500,
                    step: 2,
                    onChange: v => adjust("x", v),
                    display: Math.round(backdrop.x)
                  }), _jsx(Slider, {
                    label: "Move down",
                    value: backdrop.y,
                    min: -500,
                    max: 500,
                    step: 2,
                    onChange: v => adjust("y", v),
                    display: Math.round(backdrop.y)
                  }), _jsx("button", {
                    onClick: () => saveBackdrop(null),
                    className: "w-full rounded py-2 text-sm",
                    style: ghost,
                    children: "Remove artwork"
                  })]
                })]
              })]
            }), _jsxs("div", {
              className: "rounded mt-3",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${INK.rule}`
              },
              children: [_jsxs("button", {
                onClick: () => setShowLog(s => !s),
                className: "w-full flex items-center justify-between px-4 py-3 bg-transparent border-none",
                style: {
                  color: INK.paper,
                  cursor: "pointer"
                },
                "aria-expanded": showLog,
                children: [_jsx("span", {
                  style: {
                    ...serif,
                    fontSize: "1.05rem"
                  },
                  children: "Campaign log"
                }), _jsxs("span", {
                  className: "text-sm",
                  style: {
                    color: INK.muted
                  },
                  children: [campaign.log.length, " ", showLog ? "▾" : "▸"]
                })]
              }), showLog && _jsx("div", {
                className: "px-4 pb-4 max-h-96 overflow-y-auto",
                children: campaign.log.length === 0 ? _jsx("p", {
                  className: "text-sm",
                  style: {
                    color: INK.muted
                  },
                  children: "Nothing has happened yet. Every change lands here."
                }) : campaign.log.map(e => _jsxs("div", {
                  className: "py-2 flex gap-3 items-start",
                  style: {
                    borderTop: `1px solid ${INK.rule}`
                  },
                  children: [_jsx("span", {
                    className: "text-xs tabular-nums shrink-0 pt-0.5",
                    style: {
                      color: INK.muted,
                      width: 42
                    },
                    children: new Date(e.at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit"
                    })
                  }), _jsx("span", {
                    className: "flex-1 text-sm leading-snug",
                    style: {
                      color: e.undone ? INK.muted : INK.paper,
                      textDecoration: e.undone ? "line-through" : "none"
                    },
                    children: e.text
                  }), e.revert && !e.undone && _jsx("button", {
                    onClick: () => undo(e),
                    className: "text-xs shrink-0 bg-transparent border-none p-0",
                    style: {
                      color: INK.accent,
                      cursor: "pointer"
                    },
                    children: "Undo"
                  })]
                }, e.id))
              })]
            }), _jsxs("div", {
              className: "rounded mt-3",
              style: {
                backgroundColor: INK.panel,
                border: `1px solid ${INK.rule}`
              },
              children: [_jsxs("button", {
                onClick: () => setShowBackup(s => !s),
                className: "w-full flex items-center justify-between px-4 py-3 bg-transparent border-none",
                style: {
                  color: INK.paper,
                  cursor: "pointer"
                },
                "aria-expanded": showBackup,
                children: [_jsx("span", {
                  style: {
                    ...serif,
                    fontSize: "1.05rem"
                  },
                  children: "Backup"
                }), _jsx("span", {
                  className: "text-sm",
                  style: {
                    color: INK.muted
                  },
                  children: showBackup ? "▾" : "▸"
                })]
              }), showBackup && _jsxs("div", {
                className: "px-4 pb-4 flex flex-col gap-3",
                children: [_jsx("p", {
                  className: "text-xs leading-snug",
                  style: {
                    color: INK.muted
                  },
                  children: "Copy this out before moving to a new link. Everything you've drawn lives in storage, not in the app."
                }), _jsxs("label", {
                  className: "flex items-center gap-2 text-xs",
                  style: {
                    color: INK.muted
                  },
                  children: [_jsx("input", {
                    type: "checkbox",
                    checked: backupArt,
                    onChange: e => setBackupArt(e.target.checked)
                  }), "Include the map artwork (much larger)"]
                }), _jsx("button", {
                  onClick: async () => {
                    const json = JSON.stringify({
                      v: 3,
                      campaign,
                      heraldry,
                      backdrop: backupArt ? backdrop : null
                    });
                    setBackupText(json);
                    const size = json.length.toLocaleString();
                    let copied = false;
                    try {
                      await navigator.clipboard.writeText(json);
                      copied = true;
                    } catch {
                      // clipboard blocked in this frame; fall back to selecting it
                      try {
                        const el = backupRef.current;
                        if (el) {
                          el.focus();
                          el.select();
                          copied = document.execCommand("copy");
                        }
                      } catch {
                        copied = false;
                      }
                    }
                    setBackupNote(copied ? `Copied to your clipboard — ${size} characters. Paste it somewhere safe.` : `Ready — ${size} characters. The box below is selected; copy it now.`);
                  },
                  className: "w-full rounded py-2 text-sm",
                  style: {
                    backgroundColor: INK.accent,
                    color: INK.night,
                    border: "none",
                    cursor: "pointer"
                  },
                  children: "Copy the campaign out"
                }), _jsx("button", {
                  onClick: () => {
                    const json = backupText || JSON.stringify({
                      v: 3,
                      campaign,
                      heraldry,
                      backdrop: backupArt ? backdrop : null
                    });
                    try {
                      const url = URL.createObjectURL(new Blob([json], {
                        type: "application/json"
                      }));
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "old-world-campaign.json";
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      setTimeout(() => URL.revokeObjectURL(url), 2000);
                      setBackupNote(`Saved as old-world-campaign.json — ${json.length.toLocaleString()} characters.`);
                    } catch {
                      setBackupNote("Downloads are blocked here. Use the copy button instead.");
                    }
                  },
                  className: "w-full rounded py-2 text-sm",
                  style: ghost,
                  children: "Save it as a file"
                }), _jsx("textarea", {
                  ref: backupRef,
                  value: backupText,
                  onChange: e => setBackupText(e.target.value),
                  placeholder: "Your campaign appears here. Select all and copy it somewhere safe — or paste a saved one in and restore.",
                  rows: 5,
                  className: "w-full rounded px-2 py-2",
                  style: {
                    backgroundColor: INK.night,
                    color: INK.paper,
                    border: `1px solid ${INK.rule}`,
                    outline: "none",
                    fontSize: 11,
                    fontFamily: "monospace",
                    resize: "vertical"
                  },
                  "aria-label": "Campaign backup"
                }), _jsx("button", {
                  onClick: async () => {
                    try {
                      const data = JSON.parse(backupText);
                      if (!data.campaign) throw new Error("no campaign");
                      const next = {
                        ...data.campaign,
                        updatedAt: Date.now()
                      };
                      setCampaign(next);
                      await window.storage.set(STORAGE_KEY, JSON.stringify(next), true);
                      if (data.heraldry) {
                        setHeraldry(data.heraldry);
                        await window.storage.set(HERALDRY_KEY, JSON.stringify(data.heraldry), true);
                      }
                      if (data.backdrop) {
                        setBackdrop(data.backdrop);
                        await window.storage.set(IMG_KEY, JSON.stringify(data.backdrop), true);
                      }
                      setBackupNote("Restored.");
                    } catch {
                      setBackupNote("That doesn't look like a saved campaign.");
                    }
                  },
                  className: "w-full rounded py-2 text-sm",
                  style: ghost,
                  children: "Restore from what's in the box"
                }), backupNote && _jsx("p", {
                  className: "text-xs",
                  style: {
                    color: INK.muted
                  },
                  children: backupNote
                })]
              })]
            })]
          })]
        })]
      })]
    })
  });
}
function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display
}) {
  return _jsxs("div", {
    children: [_jsxs("div", {
      className: "flex justify-between text-xs mb-1",
      style: {
        color: INK.muted
      },
      children: [_jsx("span", {
        children: label
      }), _jsx("span", {
        className: "tabular-nums",
        children: display
      })]
    }), _jsx("input", {
      type: "range",
      min: min,
      max: max,
      step: step,
      value: value,
      onChange: e => onChange(parseFloat(e.target.value)),
      className: "w-full",
      "aria-label": label
    })]
  });
}
function SmallBtn({
  onClick,
  label,
  children
}) {
  return _jsx("button", {
    onClick: onClick,
    "aria-label": label,
    className: "rounded",
    style: {
      width: 28,
      height: 28,
      backgroundColor: "transparent",
      color: INK.paper,
      border: `1px solid ${INK.rule}`,
      cursor: "pointer",
      lineHeight: 1
    },
    children: children
  });
}
/* ---- start ----
   Storage is wired up before the first render, so the campaign is
   already reading from the shared database when it paints. */
import { createRoot } from "https://esm.sh/react-dom@18.3.1/client";
import { createElement } from "https://esm.sh/react@18.3.1";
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
