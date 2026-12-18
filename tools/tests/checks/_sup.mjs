const SUPPLY_CAP = 10;
const STRANDED_PENALTY = -10;
const supplyBonus = (line, cap = SUPPLY_CAP) =>
  line && line.connected ? Math.min(cap, line.length) : STRANDED_PENALTY;


let neighboursOf = {};
let campaign = { ownership: {}, capitals: {} };
let _shut = new Set();
const stepShut = (a, b) => _shut.has(`${a}|${b}`);
let _ups = new Set();
const hasUpgrade = (c, gid, id) => _ups.has(id);
let _forts = {};
export const supplyLine = (regionId, generalId, ownership = campaign.ownership, capitals = campaign.capitals || {}) => {
    const capital = capitals[generalId];
    /* Where a line may run home to. The capital, and any fort standing
       in ground this general holds — a fort is a second seat, which is
       the campaign's one answer to losing a capital. A fort belongs to
       whoever holds the region it stands in, so it is read off the
       ownership rather than off who paid for it. */
    const homes = [];
    if (capital && ownership[capital] === generalId) homes.push(capital);
    for (const rid of Object.keys(campaign.forts || {}))
      if (ownership[rid] === generalId && rid !== capital) homes.push(rid);
    const isHome = (id) => homes.includes(id);

    const miss = { connected: false, length: 0, path: [], fedPath: [], capital: capital || null };
    if (!regionId || !generalId || !capital) return miss;
    if (!homes.length) return miss;   // the capital has fallen and no fort stands
    if (isHome(regionId))
      return { connected: true, length: 1, path: [regionId], fedPath: [regionId], capital: regionId };

    /* Standing on ground that is not yours does not cut you off by
       itself. The wagons still reach one territory beyond the border,
       so an army on the shoulder of its own supplied country draws on
       the line behind it — counted from the region that feeds it, not
       from the foreign ground it is standing on. Push a second
       territory out and there is nothing behind you. */
    if (ownership[regionId] !== generalId) {
      /* The best line reachable from a given square of foreign ground:
         whichever of its own-held neighbours has the longest run home.
         Nothing comes over a shut pass, so an army on the wrong side of
         one draws nothing — though it is not cut off, and the road will
         open in the spring. */
      const bestFrom = (here) => {
        let best = null;
        for (const n of neighboursOf[here] || []) {
          if (ownership[n] !== generalId) continue;
          const behind = supplyLine(n, generalId, ownership, capitals);
          if (!behind.connected) continue;
          const reach = stepShut(here, n) ? 0 : behind.length;
          if (!best || reach > best.reach) best = { reach, behind };
        }
        return best;
      };

      let fed = bestFrom(regionId);
      let mid = null;
      /* The Quartermaster sends the wagons one region further, across
         ground that is nobody's, to reach the country behind it. */
      if (!fed && hasUpgrade(campaign, generalId, "quarter")) {
        for (const step of neighboursOf[regionId] || []) {
          if (ownership[step] === generalId) continue;   // already tried above
          if (stepShut(regionId, step)) continue;
          const got = bestFrom(step);
          if (got && (!fed || got.reach > fed.reach)) { fed = got; mid = step; }
        }
      }
      if (!fed) return miss;
      const tail = fed.behind.fedPath || fed.behind.path;
      return {
        connected: true,
        length: fed.reach,
        path: mid ? [regionId, mid, ...fed.behind.path] : [regionId, ...fed.behind.path],
        fedPath: fed.reach
          ? (mid ? [regionId, mid, ...tail] : [regionId, ...tail])
          : [regionId],
        capital, forward: true,
      };
    }

    /* The run is scored on what actually feeds the army rather than on
       its raw length: a shut pass part way along means only the ground
       on the army's own side of it counts. So the search looks for the
       line that feeds best, which is not always the longest one —
       a short line home with no pass in it beats a long one that is
       stopped at the snow. `cut` carries the counted length once a
       shut pass has been crossed, and 0 while none has. */
    let best = null;
    let budget = 60000;
    const path = [regionId];
    const onPath = new Set(path);

    const walk = (here, cut) => {
      if (budget-- <= 0) return true; // out of time; keep the best found
      for (const n of neighboursOf[here] || []) {
        if (onPath.has(n) || ownership[n] !== generalId) continue;
        const c = cut || (stepShut(here, n) ? path.length : 0);
        path.push(n);
        onPath.add(n);
        /* Reaching a home is a line, but not necessarily the best
           one: the road may run on through a fort to the capital
           beyond it, and that is longer. So record it and keep
           walking. A fort must never shorten a line that would have
           reached further without it. */
        if (isHome(n)) {
          const score = c || path.length;
          if (!best || score > best.score) best = { score, cut: c, path: [...path] };
        }
        if ((!best || best.score < SUPPLY_CAP) && walk(n, c)) {
          path.pop(); onPath.delete(n);
          return true;
        }
        if (best && best.score >= SUPPLY_CAP) { path.pop(); onPath.delete(n); return true; }
        path.pop();
        onPath.delete(n);
      }
      return false;
    };
    walk(regionId, 0);

    return best
      ? { connected: true, length: best.score, path: best.path,
          fedPath: best.cut ? best.path.slice(0, best.cut) : best.path,
          /* Named for the end the line actually reached, which may be a
             fort rather than the palace. */
          capital: best.path[best.path.length - 1] }
      : { ...miss, capital };
  };


export const setMap = (n) => { neighboursOf = n; };
export const setUpgrades = (ids) => { _ups = new Set(ids); };
export const setForts = (f) => { _forts = f; campaign = { ...campaign, forts: f }; };
export const setShut = (pairs) => { _shut = new Set(pairs.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`])); };
export { supplyBonus, SUPPLY_CAP, STRANDED_PENALTY };