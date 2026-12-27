// Gopinatha Temple on the mainland: a MODELLED EXTERIOR in an approximate vicinity. It says nothing about where the temple stands. The register keeps it "held" with no
// position, and it is not one of W.landmarks. The published coordinate is recorded as the centre of the village and written to one second of arc; that is how finely it is
// written, not how near the temple is. It stays in the data as provenance. The baked exterior study (20 x 8.7 x 14 m after the IGNCA dossier, long axis east) was put 7.5 m
// from it for one reason only: the ground there is free of mapped roofs and roads. Every mapped roof stays. A yard wall with an entrance and smaller shrines are reported;
// their lines and number are in no source, so none is drawn, and no path or way in either.
import { addModel } from './temple_plan.js';
export const GOPINATHA = { // buffer: kept clear of mapped roofs and roads all round; it has no part in the height of the foot
  id: 'gopinatha', name: 'Gopinatha Temple (modelled, place not confirmed)', short: 'Gopinatha (model)', pinName: 'Published village-centre coordinate', pin: [348, 24.6], c: [348, 32.1], size: [20, 8.7], buffer: .35, near: 25, zone: 14, bury: .2,
  note: 'A model in an approximate vicinity, not the known place of the temple. The published coordinate is given for the village centre, to one second of arc. The model stands beside it because no mapped roof is there. Outer size after the IGNCA dossier; details and the foundation down to the slope are made up. A yard wall with an entrance and smaller shrines are reported; their lines and number are in no source, so none is drawn. No way in is known. Walking only.',
  nearNote: 'A modelled exterior stands near here, in an approximate vicinity. The published coordinate is given for the village centre, to one second of arc; where the temple stands is not confirmed.' };
/** What the walker is told: beside the model its note; farther off, but within reach of the published coordinate, that a model stands near by. */
export const gopinathaNear = () => ['Near the Gopinatha Temple model', GOPINATHA.nearNote];
/** Map marks [text, point, colour]. The model is the one mark from afar, with a short name so that it takes no room from other places; the published coordinate has its own, named as what it is, once the two can be told apart. */
export const gopinathaMarks = z => [[z < .6 ? GOPINATHA.short : GOPINATHA.name, GOPINATHA.c, '#6a4b00'], ...(z >= 2 ? [[GOPINATHA.pinName, GOPINATHA.pin, '#333']] : [])];
/** Joint outline of the three lowest blocks of the baked model about its centre, counter-clockwise. */
export const FOOT = [[-10, -3.05], [-3.9, -3.05], [-3.9, -4.35], [4.8, -4.35], [4.8, -3.35], [10, -3.35], [10, 3.35], [4.8, 3.35], [4.8, 4.35], [-3.9, 4.35], [-3.9, 3.05], [-10, 3.05]];
/** A small kerb, made up, on the empty ledge round the south-west corner: it fills the .10 m between the edge of the .40 m course and the face of the course above, .06 m high.
 *  Beside that corner the ground passes the height from which the .40 m course is just a step (.45 m), so a walker went in and was pushed out again. With the kerb it is a wall
 *  from all ground there. The kerb stays inside the model's own outline, and is drawn and solid as the same shape. */
export const KERB = { p: [[-10, -3.05], [-6.2, -3.05], [-6.2, -2.95], [-9.9, -2.95], [-9.9, 1.7], [-10, 1.7]], y0: .4, y1: .46 };
/** Highest ground in a rectangle. Exact: the ground is flat in every drawn triangle, so it lies on a corner, a grid point, or a crossing of an edge with a grid line or cell diagonal. */
export function highest(W, x0, y0, x1, y1) {
  const { x0: gx, y0: gy, cell: s } = W.grid, C = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; let hi = -1e9;
  for (let i = 0; i < 4; i++) for (const p of along(W, C[i], C[(i + 1) % 4])) hi = Math.max(hi, W.ground(...p));
  for (let i = Math.ceil((x0 - gx) / s); gx + i * s <= x1; i++) for (let j = Math.ceil((y0 - gy) / s); gy + j * s <= y1; j++) hi = Math.max(hi, W.ground(gx + i * s, gy + j * s));
  return hi;
}
/** Points on a straight edge where the slope of the drawn ground changes, with both ends. */
export function along(W, a, b) {
  const { x0: gx, y0: gy, cell: s } = W.grid, dx = b[0] - a[0], dy = b[1] - a[1], T = [0, 1], cut = (u, d) => { if (Math.abs(d) < 1e-9) return; const [p, q] = d > 0 ? [u, u + d] : [u + d, u]; for (let k = Math.ceil(p / s); k * s <= q; k++) T.push((k * s - u) / d); };
  cut(a[0] - gx, dx); cut(a[1] - gy, dy); cut(a[0] - gx - a[1] + gy, dx - dy); T.sort((p, q) => p - q); const L = Math.hypot(dx, dy);
  return T.filter((t, i) => t >= 0 && t <= 1 && (!i || (t - T[i - 1]) * L > 1e-6)).map(t => [a[0] + dx * t, a[1] + dy * t]);
}
/** Where it stands: the foot of the model on the highest ground under its own 20 x 8.7 m, so that no ground comes through. */
export function gopinathaPlan(W) {
  const model = W.assets?.models[GOPINATHA.id]; if (!model) return null; const [cx, cy] = GOPINATHA.c, [u, v] = GOPINATHA.size.map(q => q / 2);
  return { id: GOPINATHA.id, cx, cy, h: highest(W, cx - u, cy - v, cx + u, cy + v), model, outline: FOOT.map(([x, y]) => [x + cx, y + cy]), kerb: KERB.p.map(([x, y]) => [x + cx, y + cy]) };
}
/** What stops a walker: the solids of the baked model, and the kerb. Its lowest blocks reach .6 m below the foot (addModel), further down than the drawn strip. */
export const addGopinatha = (S, p) => { if (!p) return; const tag = { k: 'gopinatha', id: p.id }; addModel(S, p.model, p.cx, p.cy, p.h, tag); S.add(p.kerb, p.h + KERB.y0, p.h + KERB.y1, tag, { floor: true }); };
export const atGopinatha = (x, y, r = GOPINATHA.near) => Math.hypot(x - GOPINATHA.c[0], y - GOPINATHA.c[1]) < r;
