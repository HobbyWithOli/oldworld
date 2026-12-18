const DEPLOYMENTS = {
  "pitched-battle": {
    name: "Pitched Battle",
    note: "A zone along each long edge, 12 inches deep. Nothing clever: a straight fight across open ground.",
    page: 26,
  },
  "close-encounter": {
    name: "Close Encounter",
    note: "Opposed quarters with a 24 inch circle of open ground at the centre. You begin almost on top of one another.",
    page: 26,
  },
  "opposed-flanks": {
    name: "Opposed Flanks",
    note: "Two long diagonal wedges, 29 inches at the deep end. One of your flanks starts in the enemy's lap and the other a long way from the fighting.",
    page: 26,
  },
  "meeting-engagement": {
    name: "Meeting Engagement",
    note: "Two offset blocks, each 18 inches in from one end and 12 inches off the centre line. Two columns running into each other at an angle.",
    page: 27,
  },
  "mountain-pass": {
    name: "Mountain Pass",
    note: "Upright zones 18 inches either side of the centre. A short frontage and no way round.",
    page: 27,
  },
  outflank: {
    name: "Outflank",
    note: "A 36 inch diagonal band across the table. Everything arrives at a slant and the corners decide it.",
    page: 27,
  },
  /* The six above are the Generals Companion's, and all six are drawn
     for two armies. The book has nothing for three: the Old World's
     multi-player rules are about armies sharing a side as allied
     contingents, and say nothing about laying out a table for rivals.
     Three generals marching into the same province are not allies, so
     the campaign draws its own. No page number, because there is no
     page. */
  "three-roads": {
    name: "Three Roads Meet",
    note: "A zone apiece, 24 inches by 16: two at one end of the table and one at the other, each about the same march from both the others. Nobody here has a friend.",
  },
  "four-quarters": {
    name: "The Four Quarters",
    note: "A corner each, 24 inches by 16. The middle of the table belongs to whoever is willing to walk into it first.",
  },
  melee: {
    name: "A General Melee",
    note: "A zone each along the two long edges, 20 inches by 13. With this many armies on one field the table is the least of your problems.",
  },
};

/* Every game is played on six by four, so the maps are held as
   fractions of the table rather than as inches. The Generals
   Companion draws them on its own smaller board; the proportions are
   the book's and the inches below are what those proportions come to
   here, which is why Pitched Battle lands on the familiar 12".

   The dimension labels are worked out from the drawing itself, so a
   figure on the diagram can never drift away from the shape it
   measures. Maps: Generals Companion pp26-27. */
const TBL = { w: 72, h: 48 };
/* Zones are written as rectangles far more often than not. */
const box = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const MELEE_RING = [
  box(0.02, 0, 0.3, 0.28), box(0.36, 0, 0.64, 0.28), box(0.7, 0, 0.98, 0.28),
  box(0.02, 0.72, 0.3, 1), box(0.36, 0.72, 0.64, 1), box(0.7, 0.72, 0.98, 1),
];
const DEPLOY_GEOM = {
  "pitched-battle": {
    zones: [[[0, 0], [1, 0], [1, 0.25], [0, 0.25]], [[0, 0.75], [1, 0.75], [1, 1], [0, 1]]],
    dims: [{ x1: 0.18, y1: 0, x2: 0.18, y2: 0.25 }, { x1: 0.82, y1: 0.75, x2: 0.82, y2: 1 }],
  },
  "close-encounter": {
    zones: [[[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1]]],
    circle: { cx: 0.5, cy: 0.5, r: 0.25 },
    dims: [],
  },
  "opposed-flanks": {
    zones: [[[0, 0], [1, 0], [1, 0.6]], [[0, 0.4], [1, 1], [0, 1]]],
    dims: [{ x1: 0.94, y1: 0, x2: 0.94, y2: 0.6 }, { x1: 0.06, y1: 0.4, x2: 0.06, y2: 1 }],
  },
  "meeting-engagement": {
    zones: [[[0, 0], [0.75, 0], [0.75, 0.25], [0, 0.25]], [[0.25, 0.75], [1, 0.75], [1, 1], [0.25, 1]]],
    dims: [
      { x1: 0.75, y1: 0.06, x2: 1, y2: 0.06 },
      { x1: 0, y1: 0.94, x2: 0.25, y2: 0.94 },
      { x1: 0.5, y1: 0.25, x2: 0.5, y2: 0.5 },
      { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.75 },
    ],
  },
  "mountain-pass": {
    zones: [[[0, 0], [0.25, 0], [0.25, 1], [0, 1]], [[0.75, 0], [1, 0], [1, 1], [0.75, 1]]],
    dims: [{ x1: 0.25, y1: 0.5, x2: 0.5, y2: 0.5 }, { x1: 0.5, y1: 0.5, x2: 0.75, y2: 0.5 }],
  },
  outflank: {
    zones: [[[0.5, 0], [1, 0], [1, 1]], [[0, 0], [0.5, 1], [0, 1]]],
    dims: [{ x1: 0, y1: 0.06, x2: 0.5, y2: 0.06 }, { x1: 0, y1: 0.94, x2: 0.5, y2: 0.94 }],
  },
  /* A third of the width and a third of the depth is 24 by 16 on a six
     by four. Three of them cannot sit evenly on a rectangle, but two at
     one end and one at the other comes close: 48 inches between the
     pair and 43 from either of them to the third. */
  "three-roads": {
    /* Pulled in from the side edges so the three sit on an even
       triangle. Only 32 inches of depth separates the ends of a six by
       four, so the pair at the top have to come within about 37 of each
       other to be no further apart than either is from the third. Flush
       to the edges they would start 48 apart and 40 from the odd one
       out, which hands the third general the middle of the table. */
    zones: [box(0.08, 0, 0.41, 1 / 3), box(0.59, 0, 0.92, 1 / 3), box(1 / 3, 2 / 3, 2 / 3, 1)],
    dims: [{ x1: 0.08, y1: 0.37, x2: 0.41, y2: 0.37 }, { x1: 0.3, y1: 0, x2: 0.3, y2: 1 / 3 }],
  },
  "four-quarters": {
    zones: [box(0, 0, 1 / 3, 1 / 3), box(2 / 3, 0, 1, 1 / 3),
            box(2 / 3, 2 / 3, 1, 1), box(0, 2 / 3, 1 / 3, 1)],
    dims: [{ x1: 0, y1: 0.37, x2: 1 / 3, y2: 0.37 }, { x1: 0.3, y1: 0, x2: 0.3, y2: 1 / 3 }],
  },
  /* Five or six armies in one province is a thing the campaign allows
     rather than a thing it expects, so this is a ring of six along the
     long edges with the unused ones left off. */
  melee: {
    zones: MELEE_RING.slice(0, 6),
    dims: [{ x1: 0.02, y1: 0.32, x2: 0.3, y2: 0.32 }],
  },
};

const inPoly = (x, y, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

export { DEPLOYMENTS, DEPLOY_GEOM, TBL, inPoly };
