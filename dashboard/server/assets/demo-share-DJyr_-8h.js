function parseDemoShareIds(raw) {
  return (raw ?? "").split(",").map((id) => id.trim()).filter(Boolean);
}
function isDemoShare(shareId, demoShareIds) {
  return Boolean(shareId) && (demoShareIds ?? []).includes(shareId);
}
export {
  isDemoShare as i,
  parseDemoShareIds as p
};
//# sourceMappingURL=demo-share-DJyr_-8h.js.map
