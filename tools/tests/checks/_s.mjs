const nextReleased = (list, from, to) => {
  const kept = (list || []).filter((x) => x !== from && x !== to);
  return to ? [...kept, to] : kept;
};
export { nextReleased };