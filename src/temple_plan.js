// Temples drawn on the map. Only Durga: provisional, exactly at the published coordinate. Others are held (data/landmark_register.json)
// and can be walked round in the detached study area (src/study.js).
export function templePlans(W) {
  return Object.entries(W.landmarks).map(([id, l]) => ({ id, l, cx: l.c[0], cy: l.c[1], h: l.h, zone: 4.5, model: W.assets.models[id] }));
}
// solids of a baked model, moved to its place; parts lower than a person's reach upwards can be stood on
export function addModel(S, model, cx, cy, h, tag) {
  for (const s of model.solids) S.add(s.p.map(([x, y]) => [x + cx, y + cy]), h + s.y0 - (s.y0 < .05 ? .6 : 0), h + s.y1, tag, { floor: s.y1 <= 1.3 });
}
