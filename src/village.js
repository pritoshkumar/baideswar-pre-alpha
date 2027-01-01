// What stands about the houses and who is out of doors: read from data/derived/village.json, which pipeline/place_village.mjs works out by rules.
// Everything here is MODELLED: no source shows a yard, a stall, a board or a person of Baideswar. It keeps off the formed roads, the straight ways to the
// fronts, water, ponds (old outlines too), mapped houses, and the places where a temple may stand. Pure data; drawing and collision both take it from here.
export const row = (names, r) => ({ name: names[r[0]], x: r[1] / 100, y: r[2] / 100, a: r[3] * Math.PI / 180, s: (r[4] ?? 100) / 100, tint: r[5] ?? 0, up: (r[6] ?? 0) / 100 });
/** From the frame of a model (x right, z front) to the map; a = the angle about the vertical, as in the scene. */
export const lay = (t, u, w) => { const c = Math.cos(t.a) * t.s, s = Math.sin(t.a) * t.s; return [t.x + c * u + s * w, t.y + s * u - c * w]; };
export const facingOf = t => [Math.sin(t.a), -Math.cos(t.a)];
export const angleTo = (fx, fy) => Math.atan2(fx, -fy);
export const box = (t, x, z, hx, hz) => [lay(t, x - hx, z + hz), lay(t, x + hx, z + hz), lay(t, x + hx, z - hz), lay(t, x - hx, z - hz)];
// Only two invented household decorations adjoining a roof of unknown use near
// the user-marked western Ramnath approach. This is not identification as a gate.
// Preserve all original indices, mapped roofs, religious/plant objects and geometry.
const RAMNATH_ROOF = ['7MG7994V+R9PX',[1408.87,8.53,1408.76,10.89,1406.4,14.25,1404.09,14.14,1404.35,8.33]];
const RAMNATH_DOMESTIC = [[7382,'stack_1',[23,140076,1146,11,86,0,0]],[7383,'washing',[3,140599,1583,3,100,0,0]]];
export function omittedRamnathRows(W){
 const b=W.buildings[4330],J=W.village;
 if(!b||b[0]!==RAMNATH_ROOF[0]||JSON.stringify(b[2])!==JSON.stringify(RAMNATH_ROOF[1])||!J) return new Set();
 if(!RAMNATH_DOMESTIC.every(([n,name,r])=>JSON.stringify(J.things[n])===JSON.stringify(r)&&J.names[r[0]]===name&&!J.wires.some(w=>w.includes(n))))return new Set();
 return new Set(RAMNATH_DOMESTIC.map(r=>r[0]));
}
const DRAPED = new Set(['paddy', 'jhoti_0', 'jhoti_1', 'jhoti_2']), memo = new WeakMap(), CELL = 40;
export function village(W) {
  if (!W.village || !W.life) return null; let V = memo.get(W); if (V) return V; const J = W.village, L = W.life.json.things, omit = omittedRamnathRows(W), list = J.things.map((r,n) => { const t=row(J.names,r); if(omit.has(n))t.omit=true; return t; }); for (const t of list) { t.h = W.ground(t.x, t.y) + t.up; t.flat = DRAPED.has(t.name); if (!L[t.name]) throw new Error('no such thing: ' + t.name); }
  const garden = new Map(); for (const [k, x, y, s, a] of J.plants) { const X = x / 100, Y = y / 100, q = { x: X, y: Y, h: W.ground(X, Y) - .05, kind: J.kinds[k], s: s / 100, a: a * Math.PI / 180, r: { shade: .38, coconut: .24, broad: .24, palm: .24 }[J.kinds[k]] || 0 }, c = Math.floor(X / CELL) + ',' + Math.floor(Y / CELL); if (!garden.has(c)) garden.set(c, []); garden.get(c).push(q); }
  const none = []; V = { things: list, wires: J.wires, walks: J.walks, stands: J.stands, garden: (i, j) => garden.get(i + ',' + j) || none, parts: L }; memo.set(W, V); return V;
}
/** Boxes that stop a walker. A low thing on a slope, or below a veranda, must not count as a step: the mover steps over what ends less than `step` above the feet, so a
 *  box reaches at least that far above the highest ground or floor from which a body can touch it. Only the collision box; the drawn thing keeps its height. */
export function solids(W, S, step, reach) { const V = village(W); if (!V) return; const floors = S.all.filter(s => s.floor), near = new Map(); for (const f of floors) for (const [x, y] of f.poly) { const k = Math.floor(x / 16) * 100003 + Math.floor(y / 16); near.has(k) ? near.get(k).add(f) : near.set(k, new Set([f])); }
  V.things.forEach((t, n) => { if(t.omit)return; for (const [x, z, hx, hz, h] of V.parts[t.name].solid) { const q = box(t, x, z, hx, hz), far = reach + .15, wide = box(t, x, z, hx + far / t.s, hz + far / t.s), low = h * t.s < 1.6; let top = -1e9, base = t.h;
    if (low) { const m = Math.ceil(2 * (hx * t.s + far) / .3), l = Math.ceil(2 * (hz * t.s + far) / .3), at = (i, j) => [0, 1].map(k => wide[0][k] + (wide[1][k] - wide[0][k]) * i / m + (wide[3][k] - wide[0][k]) * j / l); for (let i = 0; i <= m; i++) for (let j = 0; j <= l; j++) { const g = W.ground(...at(i, j)); if (g > top) top = g; if (g < base) base = g; }
      const seen = new Set(), ci = Math.floor(t.x / 16), cj = Math.floor(t.y / 16); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of near.get((ci + i) * 100003 + cj + j) || []) if (!seen.has(f)) { seen.add(f); if (f.y1 > top && meet(f.poly, wide)) top = f.y1; } }
    S.add(q, base - 1, Math.max(t.h + h * t.s, top + step + .05), { k: 'thing', n }); } }); }
/** Do two convex outlines touch? */
const meet = (A, B) => { for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0], span = R => { let lo = 1e18, hi = -1e18; for (const [x, y] of R) { const d = x * nx + y * ny; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; }, [p, q] = span(A), [r, s] = span(B); if (q < r || s < p) return false; } return true; };
