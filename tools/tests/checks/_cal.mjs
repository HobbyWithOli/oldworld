const MONTHS = [
  { name: "Jahrdrung",  gloss: "Year-Turn",      season: "Spring" },
  { name: "Pflugzeit",  gloss: "Plough-Tide",    season: "Spring" },
  { name: "Sigmarzeit", gloss: "Sigmar-Tide",    season: "Spring" },
  { name: "Sommerzeit", gloss: "Summer-Tide",    season: "Summer" },
  { name: "Vorgeheim",  gloss: "Fore-Mystery",   season: "Summer" },
  { name: "Nachgeheim", gloss: "After-Mystery",  season: "Summer" },
  { name: "Erntezeit",  gloss: "Harvest-Tide",   season: "Autumn" },
  { name: "Brauzeit",   gloss: "Brew-Month",     season: "Autumn" },
  { name: "Kaldezeit",  gloss: "Chill-Month",    season: "Autumn" },
  { name: "Ulriczeit",  gloss: "Ulric-Tide",     season: "Winter" },
  { name: "Vorhexen",   gloss: "Fore-Witching",  season: "Winter" },
  { name: "Nachexen",   gloss: "After-Witching", season: "Winter" },
];
const FIRST_YEAR = 2276;
const dateOf = (round) => {
  const i = Math.max(0, (Number(round) || 1) - 1);
  const m = MONTHS[i % MONTHS.length];
  const year = FIRST_YEAR + Math.floor(i / MONTHS.length) + (i % MONTHS.length === 11 ? 1 : 0);
  return { ...m, year, month: m.name };
};
const dateLabel = (round) => {
  const d = dateOf(round);
  return `${d.name} ${d.year} IC`;
};

const hashOf = (s) => {
  let h = 2166136261;
  for (let i = 0; i < (s || "").length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
};

const draftOrder = (generals, seed) => {
  const ids = (generals || []).map((g) => g.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = hashOf(`draft:${seed}:${i}`) % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
};
const draftTurn = (draft) =>
  !draft || !draft.order || draft.index >= draft.order.length
    ? null
    : draft.order[draft.index];
const draftLeft = (draft) =>
  !draft || !draft.order ? 0 : Math.max(0, draft.order.length - draft.index);

export { dateOf, dateLabel, MONTHS, draftOrder, draftTurn, draftLeft };