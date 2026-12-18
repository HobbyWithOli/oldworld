export const unopposedOf = (moves, battles) => {
  const fighting = new Set(battles.flatMap((x) => x.generals || []));
const endedIn = (m) => (m.held ? m.from : m.to);
              const crowded = {};
              for (const m of moves) {
                const r = endedIn(m);
                if (r) (crowded[r] = crowded[r] || []).push(m.generalId);
              }
              const contested = new Set(
                Object.values(crowded).filter((ids) => ids.length > 1).flat()
              );
              const unopposed = moves.filter(
                (m) => !m.held && m.to && !fighting.has(m.generalId) && !contested.has(m.generalId)
              );
  return unopposed.map((m) => m.generalId);
};