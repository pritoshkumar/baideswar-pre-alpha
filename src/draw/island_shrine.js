// Two of the four mapped roofs on the island, drawn as a provisional likeness of the two blocks of Singhanath Temple: a dark coursed square tower
// with a ribbed crown, and a low hall under three roof terraces. ONLY THE OUTLINES ARE MAPPED. Which roof is which is not known; the map keeps saying so.
// Forms after dated and undated photographs and the IGNCA record OR/CTC-44 (two blocks, tower square, hall rectangular with a terraced roof, 14.00 m high).
// All other sizes are chosen. Carving is left blank; no door, link, wall, path or flag is drawn. Nothing reaches beyond the outline. Collision is not made here.
import { rgb, mix } from './geo.js'; import { hash } from '../world.js';
export const ISLAND = { '7MG799CJ+G2HR': { form: 'tower', height: 14 }, '7MG799CJ+G3M9': { form: 'hall', height: 4.54 } };
export const islandOf = b => Object.hasOwn(ISLAND, b[0]) ? ISLAND[b[0]] : null;

const STONE = rgb(0x57473b), LIGHT = rgb(0x7b6653), SOOT = rgb(0x382e28), OCHRE = rgb(0x9b7545), SLAB = rgb(0x6d645a), CROWN = rgb(0x5f4a3b), LAYER = 'stone_khondalite';

/** Metres on the outline itself: side k runs s along (counter-clockwise) and q outwards from the middle; |s|, q <= half a side lies on or inside the outline. */
function frame(P) {
  const L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), hx = (L(P[0], P[1]) + L(P[3], P[2])) / 4, hy = (L(P[1], P[2]) + L(P[0], P[3])) / 4;
  const at = (x, y) => { const u = x / hx, v = y / hy, w = [(1 - u) * (1 - v) / 4, (1 + u) * (1 - v) / 4, (1 + u) * (1 + v) / 4, (1 - u) * (1 + v) / 4]; return [0, 1].map(i => w.reduce((t, k, j) => t + k * P[j][i], 0)); };
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], pt = (k, s, q) => { const [a, b] = DIR[k]; return at(a * s + b * q, b * s - a * q); };
  return { at, pt, along: k => k % 2 ? hy : hx, out: k => k % 2 ? hx : hy };
}
/** One triangle with its own texture metres and shade. */
function tri(G, a, b, c, ta, tb, tc, col, ka = 1, kb = ka, kc = kb) {
  const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, o = G.count;
  G.v(...a, n[0] / l, n[1] / l, n[2] / l, ...ta, col, ka); G.v(...b, n[0] / l, n[1] / l, n[2] / l, ...tb, col, kb); G.v(...c, n[0] / l, n[1] / l, n[2] / l, ...tc, col, kc); G.i.push(o, o + 1, o + 2);
}
/** A closed body from stacked outlines. spec: one side, corner first, then [share of the half side, set-back, name]; rows: [set-back, height, shade, set-back of the upright lines, zone]. */
function loft(g, F, spec, rows, paint) {
  const m = spec.length, n = 4 * m, ring = ([d, z, , D]) => { const R = []; for (let k = 0; k < 4; k++) spec.forEach(([f, o], i) => { const H = F.along(k), q = F.out(k) - d - o; R.push([...F.pt(k, i ? f * (H - D) : d + o - H, q), z]); }); return R; };
  const R = rows.map(ring), U = [0]; for (let i = 0; i < n; i++) U.push(U[i] + Math.hypot(R[0][(i + 1) % n][0] - R[0][i][0], R[0][(i + 1) % n][1] - R[0][i][1])); let V = 0;
  for (let r = 0; r + 1 < rows.length; r++) { const [d, z, k, , zone] = rows[r], [d1, z1, k1] = rows[r + 1], V1 = V + Math.hypot(d1 - d, z1 - z); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g(k < .7 ? .5 : .3).quad(R[r][i], R[r][j], R[r + 1][j], R[r + 1][i], paint(spec[i % m][2], zone, r), 1, [k, k, k1, k1], [[U[i], V], [U[i + 1], V], [U[i + 1], V1], [U[i], V1]]); } V = V1; }
  // ends: a fan from the middle; the two set-backs of a side that the middle cannot see are closed by a triangle of their own first
  const end = (A, up, zone) => { const c = [...F.at(0, 0), A[0][2]], G = g(.5), col = paint('cap', zone, 0), face = (a, b, e) => up ? tri(G, a, b, e, a.slice(0, 2), b.slice(0, 2), e.slice(0, 2), col, .85) : tri(G, a, e, b, a.slice(0, 2), e.slice(0, 2), b.slice(0, 2), col, .5), skip = new Set();
    if (m > 1) for (let k = 0; k < 4; k++) for (const i of [k * m + 1, k * m + m - 1]) { face(A[i - 1], A[i], A[(i + 1) % n]); skip.add(i); } const L = A.filter((_, i) => !skip.has(i)); L.forEach((a, i) => face(c, a, L[(i + 1) % L.length])); };
  end(R[0], false, rows[0][4]); end(R.at(-1), true, rows.at(-1)[4]);
}
/** A flat closed piece on side k: outline in (s, height), counter-clockwise seen from outside and convex, between two distances from the middle. */
function plaque(G, F, k, poly, q0, q1, col) {
  const A = poly.map(([s, z]) => [...F.pt(k, s, q0), z]), B = poly.map(([s, z]) => [...F.pt(k, s, q1), z]), n = poly.length;
  for (let i = 1; i + 1 < n; i++) { tri(G, B[0], B[i], B[i + 1], poly[0], poly[i], poly[i + 1], col); tri(G, A[0], A[i + 1], A[i], poly[0], poly[i + 1], poly[i], col, .5); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; G.quad(A[i], A[j], B[j], B[i], col, 1, [.6, .6, .95, .95]); }
}
const bar = (s0, s1, z0, z1) => [[s0, z0], [s1, z0], [s1, z1], [s0, z1]], arch = (w, z, h) => [[-w, 0], [w, 0], [w, .45], [.8 * w, .72], [.42 * w, .9], [0, 1], [-.42 * w, .9], [-.8 * w, .72], [-w, .45]].map(([s, v]) => [s, z + v * h]);
/** A closed turned body: rows [radius, height, rib, colour, shade], first and last on the axis. */
function turned(G, F, rows, n) {
  const c = F.at(0, 0), P = rows.map(([r, z, rib]) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, e = r * (1 + (i % 2 ? rib : -rib)); return [c[0] + e * Math.cos(t), c[1] + e * Math.sin(t), z]; })), w = 2 * Math.PI * Math.max(...rows.map(r => r[0])) / n; let L = 0;
  for (let j = 0; j + 1 < rows.length; j++) { const M = L + Math.hypot(rows[j + 1][0] - rows[j][0], rows[j + 1][1] - rows[j][1]), col = rows[j][3], k = rows[j][4], k1 = rows[j + 1][4];
    for (let i = 0; i < n; i++) { const e = (i + 1) % n, a = P[j][i], b = P[j][e], d = P[j + 1][i], f = P[j + 1][e], u = i * w, v = u + w; if (rows[j][0] > 0) tri(G, a, b, rows[j + 1][0] > 0 ? f : d, [u, L], [v, L], [rows[j + 1][0] > 0 ? v : u + w / 2, M], col, k, k, k1); if (rows[j + 1][0] > 0) tri(G, rows[j][0] > 0 ? a : P[j][0], f, d, [rows[j][0] > 0 ? u : u + w / 2, L], [v, M], [u, M], col, k, k1, k1); } L = M; }
}

function tower(F, fl, height, g) {
  const z = v => fl + v, D0 = .3, HB = F.out(0) - D0, foot = 5.35, step = .41, N = 16, rows = [], roll = (a, b, d, D, zone) => rows.push([d + .11, z(a), .5, D, zone], [d, z(a + .2 * (b - a)), .9, D, zone], [d + .012, z(b - .2 * (b - a)), 1, D, zone]);
  const spec = [[0, .42, 'corner'], [-.6, .42, 'slit'], [-.6, .7, 'slit'], [-.53, .7, 'slit'], [-.53, .24, 'inner'], [-.3, .24, 'edge'], [-.3, 0, 'centre'], [.3, 0, 'edge'], [.3, .24, 'inner'], [.53, .24, 'slit'], [.53, .7, 'slit'], [.6, .7, 'slit'], [.6, .42, 'corner']];
  for (const [a, b, d] of [[0, .55, .05], [.55, .95, .1], [.95, 1.32, .14], [1.32, 1.65, .18]]) roll(a, b, d, D0, 'base'); // four foot mouldings
  rows.push([.42, z(1.65), .5, D0, 'wall'], [D0, z(1.74), .9, D0, 'wall'], [D0, z(3.22), 1, D0, 'wall']); roll(3.3, 3.58, .2, D0, 'band'); for (let i = 0; i < 4; i++) roll(3.58 + i * .355, 3.58 + (i + 1) * .355, .27, D0, 'band'); roll(5, foot, .12, D0, 'band');
  for (let i = 0; i < N; i++) { const D = D0 + .3 * HB * ((i + .5) / N) ** 2.6; roll(foot + i * step, foot + (i + 1) * step, D, D, 'spire'); } // nearly upright, then rounding in to about .7 of the foot
  roll(11.91, 12.12, 1.44, 1.46, 'spire'); rows.push([1.62, z(12.12), .8, 1.48, 'spire']);
  loft(g, F, spec, rows, (part, zone, r) => { const t = hash(r, part.length, 362); if (part === 'slit') return SOOT; if (part === 'edge') return mix(SOOT, STONE, .6); if (part === 'centre') return mix(mix(STONE, LIGHT, .4 + .4 * t), OCHRE, zone === 'wall' ? .7 : zone === 'spire' ? .12 : .3); return mix(STONE, zone === 'base' ? SOOT : LIGHT, .15 + .5 * t); });
  const hallward = [0, 1, 2, 3].reduce((a, k) => F.pt(k, 0, 1)[0] > F.pt(a, 0, 1)[0] ? k : a, 0); // the side towards the hall is in no photograph: it stays plain
  for (let k = 0; k < 4; k++) { if (k === hallward) continue; const H = F.out(k), G = g(.3), jamb = mix(STONE, LIGHT, .7);
    for (const p of [bar(-.8, -.56, z(1.9), z(3)), bar(.56, .8, z(1.9), z(3)), bar(-.92, .92, z(3), z(3.18)), bar(-.88, .88, z(1.76), z(1.9))]) plaque(G, F, k, p, H - .45, H - .19, jamb); // frame of the blank middle niche
    for (const c of [-1, 1]) { const s = c * .415 * (F.along(k) - D0); for (const p of [bar(s - .34, s - .22, z(1.9), z(2.72)), bar(s + .22, s + .34, z(1.9), z(2.72)), bar(s - .38, s + .38, z(2.72), z(2.86))]) plaque(G, F, k, p, H - .69, H - .46, jamb); }
    for (const [w, a, h] of [[.98, 5.5, 1.22], [.86, 6.8, 1.12]]) { plaque(G, F, k, arch(w, z(a), h), H - 1, H - .22, mix(STONE, LIGHT, .8)); plaque(G, F, k, arch(w * .62, z(a + .12), h * .66), H - 1, H - .16, mix(STONE, OCHRE, .55)); } } // two pointed panels, left blank
  const top = height - 14; turned(g(.25), F, [[0, 11.95, 0, SOOT, .5], [1.55, 11.95, 0, OCHRE, .5], [1.5, 12.35, 0, OCHRE, .55], [1.95, 12.47, .045, OCHRE, .6], [2.2, 12.72, .045, CROWN, .85], [2.23, 12.98, .045, CROWN, 1], [2.12, 13.25, .045, CROWN, 1], [1.8, 13.44, .045, SLAB, .95], [1.7, 13.5, 0, SLAB, 1], [1.1, 13.66, 0, SLAB, 1], [.34, 13.72, 0, CROWN, .9], [.2, 13.79, 0, CROWN, .9], [.24, 13.87, 0, CROWN, 1], [0, 14, 0, CROWN, 1]].map(([r, h, ...o]) => [r, z(h + top), ...o]), 72);
}
function hall(F, fl, height, g) {
  const z = v => fl + v, D0 = .3, rows = [], roll = (a, b, d, zone) => rows.push([d + .09, z(a), .5, D0, zone], [d, z(a + .2 * (b - a)), .9, D0, zone], [d + .012, z(b - .2 * (b - a)), 1, D0, zone]);
  for (const [a, b, d] of [[0, .42, .1], [.42, .72, .15], [.72, .97, .2]]) roll(a, b, d, 'base'); rows.push([.39, z(.97), .5, D0, 'wall'], [D0, z(1.05), .9, D0, 'wall'], [D0, z(1.7), 1, D0, 'wall']); for (let i = 0; i < 4; i++) roll(1.77 + i * .29, 1.77 + (i + 1) * .29, .24, 'band'); rows.push([.35, z(2.97), .5, D0, 'band']);
  loft(g, F, [[0, 0, 'corner'], [-.66, 0, 'edge'], [-.66, .16, 'bay'], [-.22, .16, 'edge'], [-.22, .05, 'post'], [.22, .05, 'edge'], [.22, .16, 'bay'], [.66, .16, 'edge'], [.66, 0, 'corner']], rows, (part, zone, r) => { const t = hash(r, part.length, 363); return part === 'edge' ? mix(SOOT, STONE, .5) : part === 'bay' ? mix(STONE, OCHRE, zone === 'wall' ? .7 : .3) : mix(STONE, LIGHT, .15 + .5 * t); });
  // three broad sloping terraces, each with a thick edge and a dark step above it; the lowest edge stays just inside the outline
  const y = height - 4.54, roof = [[.4, 2.95, .5, 'under'], [.03, 2.92, .6, 'edge'], [.03, 3.14, 1, 'top'], [.72, 3.42, .7, 'step'], [.72, 3.62, .5, 'under'], [.58, 3.6, .7, 'edge'], [.58, 3.8, 1, 'top'], [1.22, 4.06, .7, 'step'], [1.22, 4.24, .5, 'under'], [1.08, 4.22, .7, 'edge'], [1.08, 4.42, 1, 'top'], [1.5, 4.54, 1, 'top']].map(([d, h, k, c]) => [d, z(h + y), k, d, c]), tone = { under: SOOT, step: SOOT, edge: STONE, top: SLAB };
  loft(g, F, [[0, 0, 'corner']], roof, (part, zone) => tone[zone]);
}
/** p: the plan of the house on this outline (src/house_plan.js); s: a row of ISLAND. */
export function buildIsland({ P, h0, fl }, s, by, Geo) {
  if (P.length !== 4) throw new Error('the island likeness needs an outline of four corners'); const F = frame(P), g = grime => (by.stone ||= new Geo()).on(LAYER, grime);
  g(.6).prism(P, h0, fl + .12, mix(STONE, SOOT, .35), 1, { bottom: true, base: .6 }); // the foot fills the mapped outline, as the ordinary house did
  (s.form === 'tower' ? tower : hall)(F, fl, s.height, g);
}
