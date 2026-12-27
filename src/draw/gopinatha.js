// Draws src/gopinatha.js: the baked exterior as it is, and below its foot a narrow strip of foundation that follows the ground. The strip lies on the outline of the
// model's own lowest blocks, never outside it; it is made up. The ground itself is not changed.
import { T, Geo, rgb } from './geo.js'; import { modelGroup } from './models.js'; import { GOPINATHA, KERB, along } from '../gopinatha.js';
const STONE = rgb(0xa59d8f);
export function skirt(W, p) {
  const g = new Geo('plaster_stained').on('plaster_stained', .5), low = q => W.ground(...q) - GOPINATHA.bury;
  p.outline.forEach((a, i) => { const pts = along(W, a, p.outline[(i + 1) % p.outline.length]); let u = 0;
    for (let k = 1; k < pts.length; k++) { const q = pts[k - 1], r = pts[k], l = low(q), m = low(r), v = u + Math.hypot(r[0] - q[0], r[1] - q[1]); g.quad([...q, l], [...r, m], [...r, p.h], [...q, p.h], STONE, 2, [.6, .6, .8, .8], [[u, l - p.h], [v, m - p.h], [v, 0], [u, 0]]); u = v; } });
  return g;
}
/** The kerb: its top, the two sides that lie in the outline, and its two ends. The other sides lie against the baked course and are not seen. Colour of the course it stands on. */
export function kerb(p) {
  const g = new Geo('plaster_stained').on('plaster_stained', .3), q = p.kerb, a = p.h + KERB.y0, b = p.h + KERB.y1, c = [1.0375, 1.0125, .9125]; g.cap(q, b, c, 2);
  for (const i of [0, 1, 4, 5]) { const u = q[i], v = q[(i + 1) % 6]; g.quad([...u, a], [...v, a], [...v, b], [...u, b], c, 2); } return g;
}
export function makeGopinatha(W, P, M) {
  const p = P.gopinatha; if (!p) return []; const g = new T.Group(), m = modelGroup(W.assets, p.id, M), b = new T.Mesh(skirt(W, p).build(), M.solid), k = new T.Mesh(kerb(p).build(), M.solid);
  g.name = 'modelled exterior, place approximate: ' + p.id; b.name = 'modelled foundation strip: ' + p.id; b.castShadow = b.receiveShadow = true; k.name = 'modelled kerb on the plinth ledge: ' + p.id; k.castShadow = k.receiveShadow = true; m.position.set(p.cx, p.h, -p.cy); g.add(m, b, k); return [g];
}
